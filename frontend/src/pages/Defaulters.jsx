import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, FileWarning, Search, SendHorizontal } from 'lucide-react';

export default function Defaulters() {
  const [defaulters, setDefaulters] = useState([]);
  const [threshold, setThreshold] = useState(75);
  const [loading, setLoading] = useState(false);
  const [alerting, setAlerting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDefaulters = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/defaulters?threshold=${threshold}`);
      const data = await res.json();
      setDefaulters(data.defaulters || []);
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchDefaulters();
  }, []);

  const handleAlert = async () => {
    setAlerting(true);
    try {
      const res = await fetch('/api/defaulters/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threshold })
      });
      const data = await res.json();
      alert(data.message || 'Alert sent');
    } catch(e) { console.error(e); } finally { setAlerting(false); }
  };

  const filtered = defaulters.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.roll_no.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Defaulters List</h2>
          <p className="text-slate-400">Students with attendance below the set threshold.</p>
        </div>
        <div className="flex items-end gap-3 glass-panel p-2 rounded-2xl">
          <div className="space-y-1 px-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Threshold (%)</label>
            <input 
              type="number" 
              value={threshold} 
              onChange={e => setThreshold(e.target.value)} 
              className="w-20 bg-transparent text-white font-bold text-lg focus:outline-none text-center"
            />
          </div>
          <button 
            onClick={fetchDefaulters} 
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl transition-colors font-medium text-sm"
          >
            Analyze
          </button>
        </div>
      </div>

      <div className="glass-panel border-orange-500/20 rounded-3xl overflow-hidden shadow-[0_0_30px_rgba(249,115,22,0.05)]">
        <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search specific defaulter..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all"
            />
          </div>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAlert}
            disabled={alerting || filtered.length === 0}
            className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-orange-500/20 font-medium transition-all disabled:opacity-50"
          >
            <SendHorizontal className="w-5 h-5" /> {alerting ? 'Sending Alerts...' : 'Send Email Warnings'}
          </motion.button>
        </div>

        <div className="w-full overflow-x-auto pb-4">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 text-sm tracking-widest uppercase">
                <th className="pb-4 pt-2 px-6 font-semibold w-24">Roll No</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Student Name</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Percentage</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Classes</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Status Focus</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center py-12 text-slate-400">Loading defaulters...</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-16">
                    <div className="flex flex-col items-center gap-4 text-emerald-400/50">
                      <FileWarning className="w-16 h-16" />
                      <p className="font-medium text-lg text-slate-300">No defaulters below {threshold}%!</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((d, index) => {
                  const critical = d.percentage < Math.max(threshold - 20, 50);
                  return (
                    <motion.tr 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      key={d.id} 
                      className="border-b border-white/5 hover:bg-white/5 transition-colors group"
                    >
                      <td className="py-5 px-6 font-mono text-sm text-slate-400">{d.roll_no}</td>
                      <td className="py-5 px-6 font-bold text-white tracking-wide">{d.name}</td>
                      <td className="py-5 px-6">
                        <span className="text-2xl font-bold text-red-400 tracking-tighter">{d.percentage}%</span>
                      </td>
                      <td className="py-5 px-6 text-slate-400">{d.attended_classes} / {d.total_classes}</td>
                      <td className="py-5 px-6">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-1 w-max ${critical ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'bg-orange-500/20 text-orange-400 border border-orange-500/20'}`}>
                          <AlertCircle className="w-3 h-3" /> {critical ? 'Critical' : 'Warning'}
                        </span>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
