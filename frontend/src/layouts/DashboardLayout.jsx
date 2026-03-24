import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, CreditCard, CheckSquare, ClipboardList, AlertTriangle, LogOut, Loader2 } from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/students', label: 'Students', icon: Users },
  { path: '/fees', label: 'Fees Panel', icon: CreditCard },
  { path: '/attendance', label: 'Attendance', icon: CheckSquare },
  { path: '/assignments', label: 'Assignments', icon: ClipboardList },
  { path: '/defaulters', label: 'Defaulters Alerts', icon: AlertTriangle },
];

export default function DashboardLayout({ user, setUser }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('adas_user');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-emerald-900/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar */}
      <motion.aside 
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        className="w-72 flex-shrink-0 glass-panel border-r border-white/5 flex flex-col z-20"
      >
        <div className="p-6 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-emerald-400 p-[1px]">
               <div className="w-full h-full bg-background rounded-xl flex items-center justify-center">
                 <span className="font-bold text-white tracking-widest text-sm">ADAS</span>
               </div>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight leading-tight">Attendance</h2>
              <p className="text-xs text-emerald-400 font-medium tracking-wider">SYSTEM</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20 uppercase tracking-widest">
            {user?.role || 'Guest'}
          </span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto hide-scrollbar">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden
                ${isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}
              `}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div 
                      layoutId="sidebar-active" 
                      className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent border-l-2 border-primary" 
                      initial={false}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                  <item.icon className={`w-5 h-5 z-10 transition-transform duration-300 ${isActive ? 'scale-110 text-primary' : 'group-hover:scale-110'}`} />
                  <span className="font-medium z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white">{user?.username || 'User'}</span>
              <span className="text-xs text-slate-400">Settings</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-danger hover:bg-danger/10 transition-colors"
              title="Log Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative z-10 h-full overflow-hidden">
        {/* Top Header */}
        <header className="h-20 glass-panel border-b border-white/5 flex items-center justify-between px-8 flex-shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-white tracking-wide">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-slate-700 to-slate-600 flex items-center justify-center shadow-inner border border-white/10">
              <span className="text-white font-bold">{user?.username?.[0]?.toUpperCase()}</span>
            </div>
          </div>
        </header>

        {/* Page Content with scroll */}
        <div className="flex-1 overflow-auto p-8 hide-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
