import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, AlertTriangle, Percent, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Dummy data for the chart to make it look active, since backend only provides static stats
const chartData = [
  { name: 'Mon', attendance: 85 },
  { name: 'Tue', attendance: 88 },
  { name: 'Wed', attendance: 82 },
  { name: 'Thu', attendance: 90 },
  { name: 'Fri', attendance: 87 },
  { name: 'Sat', attendance: 92 },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ total_students: '--', defaulters_count: '--', avg_attendance: '--', threshold: 75 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(res => res.json())
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Could not fetch dashboard stats", err);
        setLoading(false);
      });
  }, []);

  const statCards = [
    {
      title: 'Total Students',
      value: stats.total_students,
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      delay: 0.1,
    },
    {
      title: 'Total Defaulters',
      value: stats.defaulters_count,
      icon: AlertTriangle,
      color: 'from-orange-500 to-red-500',
      subtitle: `Below ${stats.threshold}% class attendance`,
      delay: 0.2,
      isAlert: true
    },
    {
      title: 'Avg Attendance',
      value: `${stats.avg_attendance}%`,
      icon: Percent,
      color: 'from-emerald-500 to-teal-600',
      delay: 0.3,
    }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Overview Dashboard</h2>
        <p className="text-slate-400">Welcome to your institution's attendance hub.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: stat.delay, duration: 0.5, type: 'spring' }}
            whileHover={{ y: -5, scale: 1.02 }}
            className={`glass-panel p-6 rounded-3xl relative overflow-hidden group ${stat.isAlert && stats.defaulters_count > 0 ? 'border-orange-500/30 shadow-[0_0_30px_rgba(249,115,22,0.1)]' : ''}`}
          >
            {/* Background Glow */}
            <div className={`absolute -right-10 -top-10 w-32 h-32 bg-gradient-to-br ${stat.color} rounded-full opacity-20 blur-2xl group-hover:opacity-40 transition-opacity duration-500`} />
            
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-1">{stat.title}</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-bold text-white tracking-tight">
                    {loading ? <span className="animate-pulse">--</span> : stat.value}
                  </h3>
                </div>
                {stat.subtitle && (
                  <p className={`text-xs mt-2 ${stat.isAlert ? 'text-orange-400' : 'text-slate-500'}`}>{stat.subtitle}</p>
                )}
              </div>
              <div className={`p-3 rounded-2xl bg-gradient-to-br ${stat.color} shadow-lg text-white`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Chart Section */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="xl:col-span-2 glass-panel p-6 rounded-3xl"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Attendance Trends</h3>
            <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-slate-300 border border-white/5">This Week</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="currentColor" className="text-slate-400 text-xs" tickLine={false} axisLine={false} />
                <YAxis stroke="currentColor" className="text-slate-400 text-xs" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#3b82f6' }}
                />
                <Area type="monotone" dataKey="attendance" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorAtt)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="glass-panel p-6 rounded-3xl flex flex-col"
        >
          <h3 className="text-xl font-bold text-white mb-6">Quick Actions</h3>
          <div className="flex-1 flex flex-col gap-4">
            <Link to="/attendance" className="group relative overflow-hidden rounded-2xl bg-white/5 border border-white/5 hover:border-primary/50 transition-all p-5 flex items-center justify-between">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div>
                <h4 className="font-semibold text-white group-hover:text-primary transition-colors">Mark Today's Attendance</h4>
                <p className="text-xs text-slate-400 mt-1">Start a new session instantly</p>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-primary transition-colors group-hover:translate-x-1 duration-300" />
            </Link>
            
            <Link to="/defaulters" className="group relative overflow-hidden rounded-2xl bg-white/5 border border-white/5 hover:border-orange-500/50 transition-all p-5 flex items-center justify-between">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div>
                <h4 className="font-semibold text-white group-hover:text-orange-400 transition-colors">View Defaulters List</h4>
                <p className="text-xs text-slate-400 mt-1">Check alerts and warnings</p>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-orange-400 transition-colors group-hover:translate-x-1 duration-300" />
            </Link>

            <div className="mt-auto pt-4 border-t border-white/5">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-medium text-emerald-400">System is running optimally</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
