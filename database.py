import sqlite3
import hashlib
import os
import datetime

DB_PATH = 'attendance.db'

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    # Drop existing tables to start fresh
    c.executescript('''
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS students;
    DROP TABLE IF EXISTS attendance;
    ''')

    # Create tables
    c.executescript('''
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL
        );

        CREATE TABLE students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            roll_no TEXT UNIQUE NOT NULL,
            branch TEXT NOT NULL,
            year TEXT NOT NULL,
            section TEXT NOT NULL,
            fees_paid INTEGER DEFAULT 0,
            email TEXT DEFAULT ''
        );

        CREATE TABLE attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            subject TEXT NOT NULL,
            status TEXT NOT NULL,
            FOREIGN KEY (student_id) REFERENCES students (id),
            UNIQUE(student_id, date, subject)
        );
    ''')
    
    # Insert users (Admin & Faculty)
    users = [
        ('admin', hash_password('admin'), 'Admin'),
        ('faculty', hash_password('faculty'), 'Faculty')
    ]
    c.executemany("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)", users)
    
    # Insert dummy students
    students = [
        ('Alice Smith', 'CS01', 'Computer Science', '3', 'A'),
        ('Bob Jones', 'CS02', 'Computer Science', '3', 'A'),
        ('Charlie Brown', 'CS03', 'Computer Science', '3', 'A'),
        ('Diana Prince', 'CS04', 'Computer Science', '3', 'A'),
        ('Evan Wright', 'CS05', 'Computer Science', '3', 'B'),
        ('Fiona Gallagher', 'CS06', 'Computer Science', '3', 'B'),
        ('George Martin', 'CS07', 'Computer Science', '3', 'B'),
        ('Hannah Abbott', 'CS08', 'Computer Science', '3', 'B')
    ]
    c.executemany("INSERT INTO students (name, roll_no, branch, year, section) VALUES (?, ?, ?, ?, ?)", students)

    # Insert dummy attendance with some defaulters
    today = datetime.date.today().isoformat()
    yesterday = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
    day_before = (datetime.date.today() - datetime.timedelta(days=2)).isoformat()
    
    attendances = []
    # Alice is present 100%
    attendances.extend([(1, d, 'DB Mgmt', 'Present') for d in [today, yesterday, day_before]])
    # Bob is 66% (Defaulter if threshold 75%)
    attendances.extend([(2, today, 'DB Mgmt', 'Absent'), (2, yesterday, 'DB Mgmt', 'Present'), (2, day_before, 'DB Mgmt', 'Present')])
    # Charlie is 33% (Defaulter)
    attendances.extend([(3, today, 'DB Mgmt', 'Absent'), (3, yesterday, 'DB Mgmt', 'Absent'), (3, day_before, 'DB Mgmt', 'Present')])
    # Diana 100%
    attendances.extend([(4, d, 'DB Mgmt', 'Present') for d in [today, yesterday, day_before]])
    
    # For section B students
    attendances.extend([
        (5, today, 'Networks', 'Present'), (5, yesterday, 'Networks', 'Absent'), (5, day_before, 'Networks', 'Present'),
        (6, today, 'Networks', 'Absent'), (6, yesterday, 'Networks', 'Absent'), (6, day_before, 'Networks', 'Present'),
        (7, today, 'Networks', 'Present'), (7, yesterday, 'Networks', 'Present'), (7, day_before, 'Networks', 'Present'),
        (8, today, 'Networks', 'Present'), (8, yesterday, 'Networks', 'Absent'), (8, day_before, 'Networks', 'Absent')
    ])

    c.executemany("INSERT INTO attendance (student_id, date, subject, status) VALUES (?, ?, ?, ?)", attendances)
    
    conn.commit()
    conn.close()
    print("Database initialized successfully.")

if __name__ == '__main__':
    init_db()
