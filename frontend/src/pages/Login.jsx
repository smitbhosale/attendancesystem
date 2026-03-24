import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { Activity, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';

// Floating Label Input Component
const FloatingInput = ({ label, type, value, onChange, icon: Icon, required, placeholder, errorState }) => {
  const [isFocused, setIsFocused] = useState(false);
  const isActive = isFocused || value.length > 0;

  return (
    <div className="relative w-full group">
      <div 
        className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors duration-300 ${
          isActive ? 'text-indigo-400' : 'text-slate-500'
        } ${errorState ? 'text-rose-400' : ''}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      
      <motion.label
        initial={false}
        animate={{
          y: isActive ? -28 : 0,
          x: isActive ? -12 : 0,
          scale: isActive ? 0.85 : 1,
          color: errorState ? '#fb7185' : isActive ? '#818cf8' : '#64748b'
        }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className="absolute left-11 top-3.5 origin-top-left pointer-events-none font-medium"
      >
        {label}
      </motion.label>
      
      <input
        type={type}
        required={required}
        value={value}
        onChange={onChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className={`w-full bg-slate-900/40 border-2 rounded-2xl pl-11 pr-4 py-3 text-slate-100 placeholder-transparent focus:outline-none transition-all duration-300 ${
          errorState 
          ? 'border-rose-500/50 focus:border-rose-400 focus:bg-rose-500/5' 
          : 'border-slate-700/50 hover:border-slate-600 focus:border-indigo-500/50 focus:bg-indigo-500/5'
        }`}
        placeholder={placeholder}
      />
      
      {/* Subtle bottom glow on focus */}
      <div className={`absolute -bottom-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent transition-opacity duration-500 ${isFocused && !errorState ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
};

export default function Login({ setUser }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const cardRef = useRef(null);

  // 3D Tilt Effect Hook with Spring for ultra-smoothness
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 150, damping: 15, mass: 0.5 });
  const mouseYSpring = useSpring(y, { stiffness: 150, damping: 15, mass: 0.5 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["7deg", "-7deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-7deg", "7deg"]);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Calculate mouse position relative to center of element (-0.5 to 0.5)
    const mouseX = (e.clientX - rect.left) / width - 0.5;
    const mouseY = (e.clientY - rect.top) / height - 0.5;
    
    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Imitate network delay for smooth UX demonstration
    await new Promise(resolve => setTimeout(resolve, 800));

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('adas_user', JSON.stringify(data.user));
        setUser(data.user);
        navigate('/');
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setError('System offline. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#050511] perspective-1000">
      
      {/* Subtly Animated Background Gradients */}
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
          x: [0, 50, 0],
          y: [0, -50, 0]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/20 rounded-full blur-[140px] mix-blend-screen pointer-events-none" 
      />
      <motion.div 
        animate={{ 
          scale: [1, 1.5, 1],
          opacity: [0.2, 0.4, 0.2],
          x: [0, -80, 0],
          y: [0, 80, 0]
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/20 rounded-full blur-[140px] mix-blend-screen pointer-events-none" 
      />

      {/* Main Login Card - Glassmorphism + 3D */}
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* Layered shadows for 3D depth */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-3xl blur-xl transform translate-y-4 translate-x-4 -z-10" />
        
        <div className="bg-[#0b0c1b]/80 backdrop-blur-2xl border border-white/5 p-10 rounded-3xl shadow-2xl relative overflow-hidden">
          
          {/* Subtle interior glare */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />

          {/* Header */}
          <div className="flex flex-col items-center mb-10 transform-gpu" style={{ transform: "translateZ(30px)" }}>
            <motion.div 
              whileHover={{ rotate: 180, scale: 1.1 }}
              transition={{ duration: 0.6, ease: "circOut" }}
              className="w-14 h-14 bg-gradient-to-tr from-indigo-500 to-purple-400 rounded-2xl flex items-center justify-center p-[1px] mb-6 shadow-[0_0_30px_rgba(99,102,241,0.3)]"
            >
              <div className="w-full h-full bg-[#0b0c1b] rounded-2xl flex items-center justify-center">
                <Activity className="w-6 h-6 text-indigo-300" />
              </div>
            </motion.div>
            <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-100 to-slate-400">
              Welcome Back
            </h1>
            <p className="text-slate-400 mt-2 text-sm text-center font-medium">
              Log in to manage attendance alerts.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-8 transform-gpu" style={{ transform: "translateZ(40px)" }}>
            
            <div className="space-y-6">
              {/* Form Fields with floating labels */}
              <FloatingInput 
                label="Username or Email"
                type="text"
                icon={Mail}
                required={true}
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(''); }}
                placeholder=" "
                errorState={!!error}
              />

              <FloatingInput 
                label="Password"
                type="password"
                icon={Lock}
                required={true}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder=" "
                errorState={!!error}
              />
            </div>

            {/* Forgot Password Link */}
            <div className="flex justify-end -mt-3">
              <a href="#" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Error Message with Shake Animation */}
            <AnimatePresence mode="popLayout">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ 
                    opacity: 1, 
                    height: 'auto',
                    x: [-10, 10, -10, 10, -5, 5, 0] 
                  }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ 
                    x: { duration: 0.4 },
                    opacity: { duration: 0.2 },
                    height: { duration: 0.2 }
                  }}
                  className="flex items-center gap-2 text-rose-400 text-sm bg-rose-500/10 border border-rose-500/20 px-4 py-3 rounded-xl overflow-hidden"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span className="font-medium">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={loading}
              type="submit"
              className="relative w-full group overflow-hidden bg-indigo-600 text-white font-semibold py-3.5 rounded-2xl shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {/* Button Hover Glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out" />
              
              {loading ? (
                <div className="flex items-center gap-2">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                  />
                  <span>Authenticating...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              )}
            </motion.button>
          </form>

          {/* Footer Hint */}
          <div className="mt-8 text-center transform-gpu" style={{ transform: "translateZ(20px)" }}>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
              Demo access: <span className="text-slate-300">admin/admin</span>
            </p>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
