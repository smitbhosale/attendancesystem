import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, UserCheck, CalendarDays, BookOpen, AlertCircle } from 'lucide-react';

export default function Attendance() {
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [sessionActive, setSessionActive] = useState(false);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({}); // { student_id: 'Present' | 'Absent' }
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Only fetch default students list to show structure if desired, but we wait for Start Session
  }, []);

  const handleStartSession = async () => {
    if (!date || !subject) {
      alert("Please provide both Date and Subject.");
      return;
    }
    setLoading(true);
    try {
      const stuRes = await fetch('/api/students');
      const stus = await stuRes.json();
      
      const attRes = await fetch(`/api/attendance/${date}/${encodeURIComponent(subject)}`);
      const existing = await attRes.json();
      
      const attMap = {};
      existing.forEach(a => attMap[a.student_id] = a.status);
      
      const initialAtt = {};
      stus.forEach(s => {
        initialAtt[s.id] = attMap[s.id] || 'Present';
      });
      
      setStudents(stus);
      setAttendance(initialAtt);
      setSessionActive(true);
    } catch (e) {
      console.error(e);
      alert('Error starting session');
    } finally {
      setLoading(false);
    }
  };

  const toggleAttendance = (id) => {
    setAttendance(prev => ({
      ...prev,
      [id]: prev[id] === 'Present' ? 'Absent' : 'Present'
    }));
  };

  const markAll = (status) => {
    const newAtt = {};
    students.forEach(s => newAtt[s.id] = status);
    setAttendance(newAtt);
  };

  const handleSave = async () => {
    setSaving(true);
    const records = students.map(s => ({
      student_id: s.id,
      status: attendance[s.id]
    }));

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, subject, records })
      });
      if (res.ok) {
        alert('Attendance saved successfully!');
      } else {
        alert('Error saving logic');
      }
    } catch(e) { console.error(e); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Mark Attendance</h2>
        <p className="text-slate-400">Select a date and subject to begin a session.</p>
      </div>

      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <CalendarDays className="w-4 h-4" /> Date
            </label>
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)} 
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="space-y-2">
             <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Subject
            </label>
            <input 
              type="text" 
              placeholder="e.g. Data Structures" 
              value={subject} 
              onChange={e => setSubject(e.target.value)} 
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="flex items-end">
            <motion.button 
              whileHover={{ scale: 1.02, boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)' }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStartSession}
              disabled={loading}
              className="w-full h-[50px] bg-gradient-to-r from-primary to-blue-600 text-white font-bold rounded-xl shadow-lg hover:from-blue-500 hover:to-blue-700 transition-all disabled:opacity-50"
            >
              {loading ? 'Fetching...' : 'Start Session'}
            </motion.button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {sessionActive && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-3xl overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-400" /> Class Roster
                </h3>
                <p className="text-xs text-slate-400 mt-1">Found {students.length} students.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => markAll('Present')} className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors">Mark All Present</button>
                <button onClick={() => markAll('Absent')} className="px-4 py-2 rounded-lg bg-danger/10 text-danger text-sm font-medium hover:bg-danger/20 border border-danger/20 transition-colors">Mark All Absent</button>
              </div>
            </div>

            <div className="overflow-x-auto p-0">
              <table className="w-full text-left border-collapse">
                <tbody>
                  {students.map((s, idx) => {
                    const isPresent = attendance[s.id] === 'Present';
                    const hasFeeWarning = s.fees_paid < 24000;
                    
                    return (
                      <motion.tr 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        key={s.id} 
                        className={`border-b border-white/5 transition-colors ${isPresent ? 'hover:bg-emerald-500/5' : 'hover:bg-danger/5'}`}
                      >
                        <td className="py-4 px-6 w-24">
                          <span className="font-mono text-sm text-slate-400">{s.roll_no}</span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-bold text-white tracking-wide">{s.name}</div>
                          {hasFeeWarning && (
                            <div className="flex items-center gap-1 mt-1">
                              <AlertCircle className="w-3 h-3 text-red-400" />
                              <span className="text-xs font-semibold text-red-400">Fees not paid yet</span>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 w-32">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isPresent ? 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]' : 'bg-danger/20 text-danger shadow-[0_0_10px_rgba(239,68,68,0.3)]'}`}>
                            {attendance[s.id]}
                          </span>
                        </td>
                        <td className="py-4 px-6 w-32 text-right">
                          {/* Toggle Switch */}
                          <button 
                            onClick={() => toggleAttendance(s.id)}
                            className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors duration-300 focus:outline-none ${isPresent ? 'bg-emerald-500' : 'bg-slate-700'}`}
                          >
                            <span 
                              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-300 ${isPresent ? 'translate-x-8' : 'translate-x-1'}`}
                            />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-black/20 border-t border-white/10">
              <motion.button 
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50 text-lg tracking-wide"
              >
                <Save className="w-6 h-6" /> {saving ? 'Saving Records...' : 'Save Attendance Records'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
