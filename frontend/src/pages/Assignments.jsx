import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, ClipboardList, CheckSquare, Square, Mail } from 'lucide-react';

export default function Assignments() {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [sessionActive, setSessionActive] = useState(false);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState({}); // { student_id: 'Submitted' | 'Pending' }
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFetch = async () => {
    if (!title || !subject) return alert("Please provide Title and Subject.");
    setLoading(true);
    try {
      const stuRes = await fetch('/api/students');
      const stus = await stuRes.json();
      
      const asgRes = await fetch(`/api/assignments/${encodeURIComponent(title)}?subject=${encodeURIComponent(subject)}`);
      const existing = await asgRes.json();
      
      const asgMap = {};
      existing.forEach(a => asgMap[a.student_id] = a.status);
      
      const initialAsg = {};
      stus.forEach(s => {
        initialAsg[s.id] = asgMap[s.id] || 'Pending';
      });
      
      setStudents(stus);
      setAssignments(initialAsg);
      setSessionActive(true);
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  const toggleStatus = (id) => {
    setAssignments(prev => ({
      ...prev,
      [id]: prev[id] === 'Submitted' ? 'Pending' : 'Submitted'
    }));
  };

  const markAll = (status) => {
    const newAsg = {};
    students.forEach(s => newAsg[s.id] = status);
    setAssignments(newAsg);
  };

  const handleSave = async () => {
    setSaving(true);
    const records = students.map(s => ({
      student_id: s.id,
      status: assignments[s.id]
    }));
    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, subject, records })
      });
      if(res.ok) alert('Assignments saved!');
    } catch(e) { console.error(e); } finally { setSaving(false); }
  };

  const sendAlert = async (id) => {
    alert('Sending email alert...');
    try {
      const res = await fetch('/api/assignments/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: id, title, subject })
      });
      const data = await res.json();
      alert(data.message || data.error);
    } catch(e) { console.error(e); }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Assignment Tracking</h2>
        <p className="text-slate-400">Track homework and lab submissions.</p>
      </div>

      <div className="glass-panel rounded-3xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Title</label>
            <input 
              type="text" 
              placeholder="e.g. Unit 1 Lab" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="space-y-2">
             <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Subject</label>
            <input 
              type="text" 
              placeholder="Subject Name" 
              value={subject} 
              onChange={e => setSubject(e.target.value)} 
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>
          <div className="flex items-end">
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleFetch}
              disabled={loading}
              className="w-full h-[50px] bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-all disabled:opacity-50 border border-white/10 flex items-center justify-center gap-2"
            >
              <ClipboardList className="w-5 h-5" /> {loading ? 'Fetching...' : 'Fetch Roster'}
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
            <div className="p-6 border-b border-white/10 flex justify-between bg-white/[0.02]">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-purple-400" /> Submission List
              </h3>
              <div className="flex gap-2">
                <button onClick={() => markAll('Submitted')} className="px-4 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 text-sm font-medium hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors">Mark All Submitted</button>
              </div>
            </div>

            <div className="overflow-x-auto p-0">
              <table className="w-full text-left">
                <tbody>
                  {students.map((s, idx) => {
                    const isSubmitted = assignments[s.id] === 'Submitted';
                    return (
                      <motion.tr 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        key={s.id} 
                        className={`border-b border-white/5 transition-colors group ${isSubmitted ? 'hover:bg-emerald-500/5' : 'hover:bg-blue-500/5'}`}
                      >
                        <td className="py-4 px-6 w-24">
                          <span className="font-mono text-sm text-slate-400">{s.roll_no}</span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-bold text-white tracking-wide">{s.name}</div>
                          <div className="text-xs text-slate-500 mt-1">{s.email || 'Email missing'}</div>
                        </td>
                        <td className="py-4 px-6 w-32">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${isSubmitted ? 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.3)]' : 'bg-slate-500/20 text-slate-400'}`}>
                            {assignments[s.id]}
                          </span>
                        </td>
                        <td className="py-4 px-6 w-32 border-l border-white/5">
                          <button 
                            onClick={() => toggleStatus(s.id)}
                            className={`p-2 rounded-xl transition-colors ${isSubmitted ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-emerald-400 shadow-inner hover:bg-emerald-500/30' : 'bg-white/5 text-slate-400 hover:text-white border border-white/10 hover:bg-white/10'}`}
                          >
                           {isSubmitted ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                          </button>
                        </td>
                        <td className="py-4 px-6 text-right">
                          {s.email ? (
                            <button onClick={() => sendAlert(s.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-lg bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 border border-orange-500/20">
                              <Mail className="w-4 h-4" />
                            </button>
                          ) : <span className="text-xs text-slate-500">No Email</span>}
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
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg hover:from-purple-400 hover:to-indigo-400 transition-all disabled:opacity-50 text-lg tracking-wide"
              >
                <Save className="w-6 h-6" /> {saving ? 'Saving...' : 'Save Assignments'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
