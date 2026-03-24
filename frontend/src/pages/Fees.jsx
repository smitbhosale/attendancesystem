import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, IndianRupee, Save } from 'lucide-react';

export default function Fees() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [feesInputs, setFeesInputs] = useState({});

  const fetchFees = async () => {
    try {
      const res = await fetch('/api/students');
      const data = await res.json();
      setStudents(data);
      const inputs = {};
      data.forEach(s => inputs[s.id] = s.fees_paid || 0);
      setFeesInputs(inputs);
    } catch(e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handleUpdate = async (id) => {
    const fees = feesInputs[id];
    try {
      const res = await fetch(`/api/students/${id}/fees`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fees_paid: parseInt(fees) || 0 })
      });
      if (res.ok) {
        alert('Fees updated!');
        fetchFees();
      }
    } catch(e) { console.error(e); }
  };

  const filtered = students.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.roll_no.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Fees Panel</h2>
          <p className="text-slate-400">Total fees: ₹80,000 | Minimum required: ₹24,000 (30%)</p>
        </div>
      </div>

      <div className="glass-panel border-blue-500/20 rounded-3xl overflow-hidden shadow-[0_0_30px_rgba(59,130,246,0.05)]">
        <div className="p-6 border-b border-white/10 flex justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search specific student..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto pb-6">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 text-sm tracking-widest uppercase">
                <th className="pb-4 pt-2 px-6 font-semibold w-24">Roll No</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Student Name</th>
                <th className="pb-4 pt-2 px-6 font-semibold w-48">Fees Paid (₹)</th>
                <th className="pb-4 pt-2 px-6 font-semibold">Status</th>
                <th className="pb-4 pt-2 px-6 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center py-12 text-slate-400">Loading fees info...</td></tr>
              ) : (
                filtered.map((s, index) => {
                  const paid = s.fees_paid || 0;
                  const valid = paid >= 24000;
                  return (
                    <motion.tr 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02 }}
                      key={s.id} 
                      className="border-b border-white/5 hover:bg-white/5 transition-colors group"
                    >
                      <td className="py-4 px-6 font-mono text-sm text-slate-400">{s.roll_no}</td>
                      <td className="py-4 px-6 font-bold text-white">{s.name}</td>
                      <td className="py-4 px-6">
                        <div className="relative">
                          <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                            type="number" 
                            value={feesInputs[s.id] !== undefined ? feesInputs[s.id] : paid}
                            onChange={(e) => setFeesInputs({...feesInputs, [s.id]: e.target.value})}
                            className="bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2 w-full text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all" 
                          />
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest w-max ${valid ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                          {valid ? 'Paid (>30%)' : 'Pending (<30%)'}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => handleUpdate(s.id)}
                          className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/20 flex items-center gap-2 ml-auto text-xs font-semibold"
                        >
                          <Save className="w-4 h-4" /> Save
                        </button>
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
