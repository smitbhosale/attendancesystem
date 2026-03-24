from flask import Flask, jsonify, request, send_from_directory, g
import sqlite3
import hashlib
import os

app = Flask(__name__, static_folder='static')
DB_PATH = 'attendance.db'

# --- Database helpers ---
def get_db():
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DB_PATH)
        db.row_factory = sqlite3.Row
    return db

@app.teardown_appcontext
def close_connection(exception):
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def query_db(query, args=(), one=False):
    cur = get_db().execute(query, args)
    rv = cur.fetchall()
    cur.close()
    get_db().commit()
    return (rv[0] if rv else None) if one else rv

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

# --- Serve static frontend ---
@app.route('/')
def serve_index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory('static', path)
    return send_from_directory('static', 'index.html') # fallback to SPA layout if necessary, but we are using pure HTML structure

# --- Authentication API ---
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'error': 'Missing credentials'}), 400
        
    pwd_hash = hash_password(password)
    user = query_db("SELECT * FROM users WHERE username = ? AND password_hash = ?", (username, pwd_hash), one=True)
    
    if user:
        return jsonify({
            'message': 'Login successful', 
            'user': {'id': user['id'], 'username': user['username'], 'role': user['role']}
        }), 200
    else:
        return jsonify({'error': 'Invalid credentials'}), 401

# --- Student Management API ---
@app.route('/api/students', methods=['GET', 'POST'])
def students():
    if request.method == 'GET':
        stds = query_db("SELECT * FROM students")
        return jsonify([dict(s) for s in stds]), 200
    
    elif request.method == 'POST':
        data = request.json
        try:
            get_db().execute("INSERT INTO students (name, roll_no, branch, year, section, email) VALUES (?, ?, ?, ?, ?, ?)",
                             (data['name'], data['roll_no'], data['branch'], data['year'], data['section'], data.get('email', '')))
            get_db().commit()
            return jsonify({'message': 'Student added successfully'}), 201
        except sqlite3.IntegrityError:
            return jsonify({'error': 'Student with this roll no already exists'}), 400

@app.route('/api/students/<int:student_id>', methods=['PUT', 'DELETE'])
def student_detail(student_id):
    if request.method == 'PUT':
        data = request.json
        get_db().execute("UPDATE students SET name=?, roll_no=?, branch=?, year=?, section=?, email=? WHERE id=?",
                         (data['name'], data['roll_no'], data['branch'], data['year'], data['section'], data.get('email', ''), student_id))
        get_db().commit()
        return jsonify({'message': 'Student updated successfully'}), 200
    elif request.method == 'DELETE':
        get_db().execute("DELETE FROM students WHERE id=?", (student_id,))
        get_db().execute("DELETE FROM attendance WHERE student_id=?", (student_id,))
        get_db().commit()
        return jsonify({'message': 'Student deleted successfully'}), 200

@app.route('/api/students/<int:student_id>/fees', methods=['PUT'])
def update_fees(student_id):
    data = request.json
    fees = data.get('fees_paid', 0)
    try:
        get_db().execute("UPDATE students SET fees_paid=? WHERE id=?", (fees, student_id))
        get_db().commit()
        return jsonify({'message': 'Fees updated successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# --- Attendance API ---
@app.route('/api/attendance', methods=['POST'])
def mark_attendance():
    data = request.json
    date = data.get('date')
    subject = data.get('subject')
    records = data.get('records') # list of {student_id, status}
    
    db = get_db()
    for record in records:
        try:
            db.execute("INSERT OR REPLACE INTO attendance (student_id, date, subject, status) VALUES (?, ?, ?, ?)",
                       (record['student_id'], date, subject, record['status']))
        except Exception as e:
            return jsonify({'error': str(e)}), 400
    db.commit()
    return jsonify({'message': 'Attendance marked successfully'}), 200

@app.route('/api/attendance/<date>/<subject>', methods=['GET'])
def get_attendance(date, subject):
    records = query_db("SELECT * FROM attendance WHERE date=? AND subject=?", (date, subject))
    return jsonify([dict(r) for r in records]), 200

@app.route('/api/attendance/subjects', methods=['GET'])
def get_subjects():
    records = query_db("SELECT DISTINCT subject FROM attendance")
    return jsonify([r['subject'] for r in records]), 200

# --- Defaulters & Analytics API ---
@app.route('/api/defaulters', methods=['GET'])
def get_defaulters():
    threshold_str = request.args.get('threshold', '75')
    try:
        threshold = float(threshold_str)
    except ValueError:
        threshold = 75.0

    query = """
    SELECT s.id, s.name, s.roll_no, s.branch, s.year, s.section,
           COUNT(a.id) as total_classes,
           SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as attended_classes
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id
    GROUP BY s.id
    """
    results = query_db(query)
    
    defaulters = []
    all_stats = []
    
    for row in results:
        total = row['total_classes']
        attended = row['attended_classes'] or 0
        percentage = (attended / total * 100) if total > 0 else 100
        
        student_data = dict(row)
        student_data['percentage'] = round(percentage, 2)
        all_stats.append(student_data)
        
        if total > 0 and percentage < threshold:
            defaulters.append(student_data)
            
    return jsonify({'defaulters': defaulters, 'all_stats': all_stats, 'threshold': threshold}), 200

# --- Assignments API ---
@app.route('/api/assignments/<title>', methods=['GET'])
def get_assignments(title):
    subject = request.args.get('subject', 'General')
    records = query_db("SELECT * FROM assignments WHERE title=? AND subject=?", (title, subject))
    return jsonify([dict(r) for r in records]), 200

@app.route('/api/assignments', methods=['POST'])
def save_assignments():
    data = request.json
    title = data.get('title')
    subject = data.get('subject')
    records = data.get('records')
    db = get_db()
    for rec in records:
        try:
            db.execute("INSERT OR REPLACE INTO assignments (student_id, title, subject, status) VALUES (?, ?, ?, ?)",
                       (rec['student_id'], title, subject, rec['status']))
        except Exception as e:
            pass
    db.commit()
    return jsonify({'message': 'Assignments saved'})

import smtplib
from email.message import EmailMessage

# ⚠️ Configure these before testing actual emails! Right now it just simulates it unless changed.
SMTP_EMAIL = 'attendance390@gmail.com'  
SMTP_PASSWORD = 'hwhk izfq cjqj lxgj'

@app.route('/api/assignments/alert', methods=['POST'])
def send_assignment_alert():
    data = request.json
    student_id = data.get('student_id')
    subject = data.get('subject')
    title = data.get('title')
    
    student = query_db("SELECT * FROM students WHERE id=?", (student_id,), one=True)
    if not student or not student['email']:
        return jsonify({'error': 'Student email not found. Please edit the student and add their email.'}), 400
        
    msg = EmailMessage()
    msg.set_content(f"Hello {student['name']},\n\nYour current submission of {title} assignment for {subject} is pending. Please complete it and submit it before its deadline.")
    msg['Subject'] = f"Pending Assignment Alert: {title}"
    msg['From'] = SMTP_EMAIL
    msg['To'] = student['email']
    
    try:
        # If credentials are default, bypass but return success msg simulating action
        if SMTP_EMAIL == 'your_email@gmail.com':
            return jsonify({'message': f'SIMULATED: Email sent to {student["email"]}. Configure SMTP_EMAIL in app.py to send real emails!'}), 200
            
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(SMTP_EMAIL, SMTP_PASSWORD)
            smtp.send_message(msg)
        return jsonify({'message': f'Email successfully sent to {student["email"]}'}), 200
    except Exception as e:
        return jsonify({'error': f'SMTP Error: {str(e)}'}), 500

@app.route('/api/defaulters/alert', methods=['POST'])
def send_defaulters_alert():
    data = request.json
    try:
        threshold = float(data.get('threshold', 75.0))
    except (ValueError, TypeError):
        threshold = 75.0

    query = """
    SELECT s.id, s.name, s.email,
           COUNT(a.id) as total_classes,
           SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as attended_classes
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id
    GROUP BY s.id
    """
    results = query_db(query)
    
    sent_count = 0
    errors = []
    
    try:
        if SMTP_EMAIL == 'your_email@gmail.com':
            return jsonify({'error': 'Default SMTP email found. Please configure SMTP_EMAIL.'}), 400

        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(SMTP_EMAIL, SMTP_PASSWORD)
            for row in results:
                total = row['total_classes']
                attended = row['attended_classes'] or 0
                percentage = (attended / total * 100) if total > 0 else 100
                
                if total > 0 and percentage < threshold:
                    if not row['email']:
                        errors.append(f"{row['name']} (No Email)")
                        continue
                        
                    msg = EmailMessage()
                    msg.set_content(f"hello {row['name']},\n\nyou're attendance is below {threshold}% , come tommorow with your parents")
                    msg['Subject'] = "Action Required: Attendance Shortfall"
                    msg['From'] = SMTP_EMAIL
                    msg['To'] = row['email']
                    
                    try:
                        smtp.send_message(msg)
                        sent_count += 1
                    except Exception as e:
                        errors.append(f"{row['name']} (Failed)")
                        
        if errors:
            return jsonify({'message': f'Sent {sent_count} emails. Missing/Faied for: {", ".join(errors)}'}), 207
        return jsonify({'message': f'Alerts successfully sent to {sent_count} defaulters via Email!'}), 200
    except Exception as e:
        return jsonify({'error': f'SMTP Error: {str(e)}'}), 500

@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    total_students = query_db("SELECT COUNT(*) as count FROM students", one=True)['count']
    threshold = 75.0
    
    query = """
    SELECT s.id,
           COUNT(a.id) as total_classes,
           SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as attended_classes
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id
    GROUP BY s.id
    """
    results = query_db(query)
    defaulters_count = 0
    total_classes = 0
    total_attended = 0
    for row in results:
        total = row['total_classes']
        attended = row['attended_classes'] or 0
        total_classes += total
        total_attended += attended
        percentage = (attended / total * 100) if total > 0 else 100
        if total > 0 and percentage < threshold:
            defaulters_count += 1
            
    avg_attendance = (total_attended / total_classes * 100) if total_classes > 0 else 100
            
    return jsonify({
        'total_students': total_students,
        'defaulters_count': defaulters_count,
        'avg_attendance': round(avg_attendance, 2),
        'threshold': threshold
    }), 200

def upgrade_db():
    db = sqlite3.connect(DB_PATH)
    try:
        db.execute("ALTER TABLE students ADD COLUMN fees_paid INTEGER DEFAULT 0")
        db.commit()
    except sqlite3.OperationalError:
        pass # column exists
    try:
        db.execute("ALTER TABLE students ADD COLUMN email TEXT DEFAULT ''")
        db.commit()
    except sqlite3.OperationalError:
        pass # column exists
        
    db.executescript('''
        CREATE TABLE IF NOT EXISTS assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            status TEXT NOT NULL,
            FOREIGN KEY (student_id) REFERENCES students (id),
            UNIQUE(student_id, title, subject)
        );
    ''')
    db.commit()
    db.close()

if __name__ == '__main__':
    if not os.path.exists(DB_PATH):
        import database
        database.init_db()
    upgrade_db()
    app.run(debug=True, port=5000)
