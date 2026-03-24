// App State
const state = {
    user: null,
    currentView: 'dashboard',
    threshold: 75.0,
    students: [],
    attendanceRecords: []
};

// --- Utilities ---
const showToast = (message, type = 'success') => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Check local storage for session
    const storedUser = localStorage.getItem('adas_user');
    if (storedUser) {
        state.user = JSON.parse(storedUser);
        activateApp();
    } else {
        document.getElementById('login-section').classList.remove('hidden');
    }
    
    // Set current date
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('attendance-date').valueAsDate = new Date();

    // Event Listeners setup
    setupEventListeners();
});

function setupEventListeners() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('login-error');
        
        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                state.user = data.user;
                localStorage.setItem('adas_user', JSON.stringify(data.user));
                document.getElementById('username').value = '';
                document.getElementById('password').value = '';
                errorDiv.textContent = '';
                activateApp();
            } else {
                errorDiv.textContent = data.error;
            }
        } catch (err) {
            errorDiv.textContent = "Server error. Is the backend running?";
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('adas_user');
        state.user = null;
        document.getElementById('main-section').classList.add('hidden');
        document.getElementById('login-section').classList.remove('hidden');
    });

    // Navigation
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const target = e.currentTarget.getAttribute('data-target');
            app.navigate(target);
        });
    });

    // Student Management
    const studentModal = document.getElementById('student-modal');
    document.getElementById('btn-add-student').addEventListener('click', () => {
        document.getElementById('student-form').reset();
        document.getElementById('student-id').value = '';
        document.getElementById('modal-title').textContent = 'Add Student';
        studentModal.classList.remove('hidden');
    });
    
    document.querySelector('.close-modal').addEventListener('click', () => {
        studentModal.classList.add('hidden');
    });
    
    document.getElementById('student-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('student-id').value;
        const payload = {
            name: document.getElementById('student-name').value,
            roll_no: document.getElementById('student-roll').value,
            branch: document.getElementById('student-branch').value,
            year: document.getElementById('student-year').value,
            section: document.getElementById('student-section').value,
            email: document.getElementById('student-email').value,
        };
        
        const method = id ? 'PUT' : 'POST';
        const url = id ? `/api/students/${id}` : '/api/students';
        
        try {
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (res.ok) {
                showToast(data.message, 'success');
                studentModal.classList.add('hidden');
                loadStudents(); // reload
            } else {
                showToast(data.error || 'Failed to save', 'error');
            }
        } catch (err) {
            showToast('Server error', 'error');
        }
    });

    // Attendance entry
    document.getElementById('btn-fetch-attendance').addEventListener('click', loadAttendanceEditor);
    
    document.getElementById('btn-mark-all-present').addEventListener('click', () => {
        document.querySelectorAll('.attendance-toggle').forEach(checkbox => {
            checkbox.checked = true;
            updateStatusBadge(checkbox);
        });
    });

    document.getElementById('btn-save-attendance').addEventListener('click', async () => {
        const date = document.getElementById('attendance-date').value;
        const subject = document.getElementById('attendance-subject').value;
        
        if (!date || !subject) {
            showToast('Date and Subject are required', 'error');
            return;
        }

        const records = [];
        document.querySelectorAll('.attendance-toggle').forEach(checkbox => {
            records.push({
                student_id: parseInt(checkbox.dataset.id),
                status: checkbox.checked ? 'Present' : 'Absent'
            });
        });

        try {
            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date, subject, records })
            });
            const data = await res.json();
            if (res.ok) {
                showToast('Attendance saved successfully!');
            } else {
                showToast(data.error, 'error');
            }
        } catch (err) {
            showToast('Error saving attendance', 'error');
        }
    });

    // Defaulters Alert
    document.getElementById('btn-check-defaulters').addEventListener('click', () => {
        const t = document.getElementById('defaulter-threshold').value;
        state.threshold = parseFloat(t);
        loadDefaulters();
    });

    document.getElementById('btn-send-alerts').addEventListener('click', async () => {
        showToast('Processing email alerts... This may take a moment.');
        const t = document.getElementById('defaulter-threshold').value;
        const threshold = parseFloat(t);
        
        try {
            const res = await fetch('/api/defaulters/alert', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ threshold })
            });
            const data = await res.json();
            if (res.ok || res.status === 207) {
                showToast(data.message, res.status === 207 ? 'error' : 'success');
            } else {
                showToast(data.error || 'Failed to send alerts', 'error');
            }
        } catch (e) {
            showToast('Server error while sending alerts', 'error');
        }
    });

    // Assignments
    document.getElementById('btn-fetch-assignments').addEventListener('click', loadAssignmentEditor);
    
    document.getElementById('btn-mark-all-submitted').addEventListener('click', () => {
        document.querySelectorAll('.assignment-toggle').forEach(checkbox => {
            checkbox.checked = true;
            updateAsgBadge(checkbox);
        });
    });

    document.getElementById('btn-save-assignments').addEventListener('click', async () => {
        const title = document.getElementById('assignment-title').value;
        const subject = document.getElementById('assignment-subject').value;
        if(!title || !subject) return showToast('Title and subject required', 'error');
        
        const records = [];
        document.querySelectorAll('.assignment-toggle').forEach(cb => {
            records.push({ student_id: parseInt(cb.dataset.id), status: cb.checked ? 'Submitted' : 'Pending' });
        });
        
        try {
            const res = await fetch('/api/assignments', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({title, subject, records})
            });
            if(res.ok) showToast('Assignments saved');
            else showToast('Error saving assignments', 'error');
        } catch(e) { showToast('Server Error', 'error'); }
    });
}

// Global UI manager
const app = {
    navigate: (viewId) => {
        document.querySelectorAll('.sub-view').forEach(v => {
            v.classList.remove('active-view');
            v.classList.add('hidden');
        });
        document.getElementById(`view-${viewId}`).classList.remove('hidden');
        document.getElementById(`view-${viewId}`).classList.add('active-view');
        
        // Update sidebar active link
        document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active'));
        document.querySelector(`.nav-links a[data-target="${viewId}"]`)?.classList.add('active');
        
        state.currentView = viewId;
        
        // Load data based on view
        if (viewId === 'dashboard') loadDashboard();
        else if (viewId === 'students') loadStudents();
        else if (viewId === 'defaulters') loadDefaulters();
        else if (viewId === 'fees') loadFees();
        else if (viewId === 'assignments') {} // Will load upon inputting title and subject
    }
};

function activateApp() {
    document.getElementById('login-section').classList.add('hidden');
    document.getElementById('login-section').classList.remove('active');
    
    document.getElementById('main-section').classList.remove('hidden');
    
    // UI Updates based on user
    document.getElementById('display-username').textContent = state.user.username;
    document.getElementById('user-role-badge').textContent = state.user.role;
    
    // Faculty restriction mock
    if (state.user.role === 'Faculty') {
        document.getElementById('btn-add-student').classList.add('hidden');
    } else {
        document.getElementById('btn-add-student').classList.remove('hidden');
    }
    
    app.navigate('dashboard');
}

// --- Data Fetchers ---

async function loadDashboard() {
    try {
        const res = await fetch('/api/dashboard/stats');
        const data = await res.json();
        if (res.ok) {
            document.getElementById('stat-total-students').textContent = data.total_students;
            document.getElementById('stat-total-defaulters').textContent = data.defaulters_count;
            document.getElementById('stat-avg-attendance').textContent = data.avg_attendance + '%';
            document.getElementById('stat-threshold').textContent = data.threshold;
        }
    } catch (e) { console.error("Could not fetch dashboard stats", e); }
}

async function loadStudents() {
    try {
        const res = await fetch('/api/students');
        const data = await res.json();
        
        const tbody = document.querySelector('#students-table tbody');
        tbody.innerHTML = '';
        
        data.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${s.roll_no}</strong></td>
                <td>${s.name}</td>
                <td>${s.branch}</td>
                <td>${s.year}</td>
                <td>${s.section}</td>
                <td class="action-links">
                    ${state.user.role === 'Admin' ? `
                    <button onclick="editStudent(${s.id}, '${s.name}', '${s.roll_no}', '${s.branch}', '${s.year}', '${s.section}', '${s.email || ''}')">✏️</button>
                    <button onclick="deleteStudent(${s.id})" class="text-danger">🗑️</button>
                    ` : '<span style="color:var(--text-secondary)">View Only</span>'}
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) { showToast('Error fetching students', 'error'); }
}

window.editStudent = (id, name, roll, branch, year, section, email) => {
    document.getElementById('student-id').value = id;
    document.getElementById('student-name').value = name;
    document.getElementById('student-roll').value = roll;
    document.getElementById('student-branch').value = branch;
    document.getElementById('student-year').value = year;
    document.getElementById('student-section').value = section;
    document.getElementById('student-email').value = email;
    document.getElementById('modal-title').textContent = 'Edit Student';
    document.getElementById('student-modal').classList.remove('hidden');
};

window.deleteStudent = async (id) => {
    if(!confirm("Are you sure you want to delete this student and their attendance records?")) return;
    
    try {
        const res = await fetch(`/api/students/${id}`, { method: 'DELETE' });
        if(res.ok) {
            showToast("Student deleted");
            loadStudents();
        }
    } catch(e) { showToast("Error deleting", "error"); }
};

async function loadAttendanceEditor() {
    const date = document.getElementById('attendance-date').value;
    const subject = document.getElementById('attendance-subject').value;
    
    if(!date || !subject) {
        showToast("Please enter a valid date and subject", "error");
        return;
    }
    
    try {
        const stuRes = await fetch('/api/students');
        const students = await stuRes.json();
        
        const attRes = await fetch(`/api/attendance/${date}/${subject}`);
        const existingAtt = await attRes.json();
        const attMap = {};
        existingAtt.forEach(a => attMap[a.student_id] = a.status);
        
        document.getElementById('attendance-editor').classList.remove('hidden');
        const tbody = document.querySelector('#attendance-table tbody');
        tbody.innerHTML = '';
        
        students.forEach(s => {
            const existingStatus = attMap[s.id] || 'Present';
            const checked = existingStatus === 'Present' ? 'checked' : '';
            
            const feesPaid = s.fees_paid || 0;
            const feeWarning = feesPaid < 24000 
                ? `<span style="display:block; font-size: 0.75rem; color: #fca5a5; margin-top: 4px;">Fees not paid yet</span>` 
                : '';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.roll_no}</td>
                <td>
                    <strong>${s.name}</strong>
                    ${feeWarning}
                </td>
                <td><span class="status-badge status-${existingStatus.toLowerCase()}" id="badge-${s.id}">${existingStatus}</span></td>
                <td>
                    <label class="toggle-switch">
                        <input type="checkbox" class="attendance-toggle" data-id="${s.id}" ${checked} onchange="updateStatusBadge(this)">
                        <span class="slider"></span>
                    </label>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch(e) {
        showToast("Error loading attendance editor", "error");
    }
}

window.updateStatusBadge = (el) => {
    const id = el.dataset.id;
    const badge = document.getElementById(`badge-${id}`);
    if(el.checked) {
        badge.textContent = 'Present';
        badge.className = 'status-badge status-present';
    } else {
        badge.textContent = 'Absent';
        badge.className = 'status-badge status-absent';
    }
};

async function loadDefaulters() {
    try {
        const res = await fetch(`/api/defaulters?threshold=${state.threshold}`);
        const data = await res.json();
        
        const tbody = document.querySelector('#defaulters-table tbody');
        tbody.innerHTML = '';
        
        if (data.defaulters.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 2rem; color: var(--text-secondary)">No defaulters found below the threshold!</td></tr>';
            return;
        }
        
        data.defaulters.forEach(d => {
            const statusLabel = d.percentage < Math.max(state.threshold - 20, 50) ? 'Critical' : 'Warning';
            const badgeColor = statusLabel === 'Critical' ? 'background: rgba(239, 68, 68, 0.2); color: #fca5a5' : 'background: rgba(249, 115, 22, 0.2); color: #fdba74';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${d.roll_no}</strong></td>
                <td>${d.name}</td>
                <td><span style="color: var(--danger-color); font-weight: bold; font-size: 1.1rem">${d.percentage}%</span> <small>(${d.attended_classes}/${d.total_classes})</small></td>
                <td>${d.branch} - Sec ${d.section}</td>
                <td><span class="status-badge" style="${badgeColor}; border:none">${statusLabel}</span></td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        showToast('Error loading defaulters', 'error');
    }
}

async function loadFees() {
    try {
        const res = await fetch('/api/students');
        const data = await res.json();
        
        const tbody = document.querySelector('#fees-table tbody');
        tbody.innerHTML = '';
        
        data.forEach(s => {
            const feesPaid = s.fees_paid || 0;
            const statusLabel = feesPaid < 24000 ? 'Pending (<30%)' : 'Paid (>30%)';
            const badgeClass = feesPaid < 24000 ? 'status-absent' : 'status-present';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${s.roll_no}</strong></td>
                <td>${s.name}</td>
                <td>
                    <input type="number" id="fees-input-${s.id}" class="input-control" value="${feesPaid}" style="width: 120px; padding: 0.4rem;">
                </td>
                <td><span class="status-badge ${badgeClass}">${statusLabel}</span></td>
                <td>
                    <button class="btn-primary" style="padding: 0.4rem 0.8rem;" onclick="saveFees(${s.id})">Update</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) { showToast('Error fetching fees', 'error'); }
}

window.saveFees = async (id) => {
    const fees = document.getElementById(`fees-input-${id}`).value;
    try {
        const res = await fetch(`/api/students/${id}/fees`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fees_paid: parseInt(fees) })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('Fees updated successfully');
            loadFees(); // refresh table
        } else {
            showToast(data.error || 'Failed to update', 'error');
        }
    } catch (e) { showToast('Error saving fees', 'error'); }
};

// --- Assignments Functions ---
async function loadAssignmentEditor() {
    const title = document.getElementById('assignment-title').value;
    const subject = document.getElementById('assignment-subject').value;
    
    if(!title || !subject) {
        showToast("Please enter a valid title and subject", "error");
        return;
    }
    
    try {
        const stuRes = await fetch('/api/students');
        const students = await stuRes.json();
        
        const asgRes = await fetch(`/api/assignments/${title}?subject=${subject}`);
        const existingAsg = await asgRes.json();
        const asgMap = {};
        existingAsg.forEach(a => asgMap[a.student_id] = a.status);
        
        document.getElementById('assignment-editor').classList.remove('hidden');
        const tbody = document.querySelector('#assignments-table tbody');
        tbody.innerHTML = '';
        
        students.forEach(s => {
            const status = asgMap[s.id] || 'Pending';
            const checked = status === 'Submitted' ? 'checked' : '';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.roll_no}</td>
                <td>
                    <strong>${s.name}</strong>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;">
                        ${s.email || '⚠️ No email specified'}
                    </div>
                </td>
                <td><span class="status-badge status-${status === 'Submitted' ? 'present' : 'absent'}" id="asg-badge-${s.id}">${status}</span></td>
                <td>
                    <label class="toggle-switch">
                        <input type="checkbox" class="assignment-toggle" data-id="${s.id}" ${checked} onchange="updateAsgBadge(this)">
                        <span class="slider"></span>
                    </label>
                </td>
                <td>
                    ${s.email ? `<button class="btn-outline text-danger" style="padding: 0.3rem 0.6rem; font-size:0.8rem;" onclick="sendAsgAlert(${s.id}, '${title}', '${subject}')">Send Missing Alert</button>` : `<span style="font-size:0.8rem; color:gray">Email Missing</span>`}
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch(e) {
        showToast("Error loading assignments editor", "error");
    }
}

window.updateAsgBadge = (el) => {
    const badge = document.getElementById(`asg-badge-${el.dataset.id}`);
    if(el.checked) {
        badge.textContent = 'Submitted';
        badge.className = 'status-badge status-present';
    } else {
        badge.textContent = 'Pending';
        badge.className = 'status-badge status-absent';
    }
};

window.sendAsgAlert = async (id, title, subject) => {
    showToast('Sending email alert via SMTP...');
    try {
        const res = await fetch('/api/assignments/alert', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({student_id: id, title, subject})
        });
        const data = await res.json();
        if(res.ok) {
            showToast(data.message, 'success');
        } else {
            showToast(data.error || 'Failed to send alert', 'error');
        }
    } catch(e) { 
        showToast('System Error reaching backend', 'error'); 
    }
};
