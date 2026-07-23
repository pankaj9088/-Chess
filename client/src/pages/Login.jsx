import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Swords, Eye, EyeOff, Mail, Lock } from 'lucide-react';

const Login = () => {
  const { login, forgotPassword } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errMessage, setErrMessage] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [forgotActive, setForgotActive] = useState(false);

  const navigate = useNavigate();

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrMessage('Please fill all fields');
      return;
    }
    setLoading(true);
    setErrMessage('');
    
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setErrMessage(result.message);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setErrMessage('Please enter your email address');
      return;
    }
    setLoading(true);
    setErrMessage('');
    const result = await forgotPassword(email);
    setLoading(false);
    if (result.success) {
      setResetSent(true);
      setErrMessage('');
    } else {
      setErrMessage(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Glow Backdrops */}
      <div className="absolute w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl -z-10 top-1/4 left-1/4 animate-pulse" />
      <div className="absolute w-80 h-80 bg-amber-500/5 rounded-full blur-3xl -z-10 bottom-1/4 right-1/4" />

      <div className="w-full max-w-md">
        
        {/* LOGO */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <svg width="48" height="48" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="50" cy="88" rx="28" ry="8" fill="#1d4ed8"/>
            <rect x="34" y="72" width="32" height="18" rx="6" fill="#1d4ed8"/>
            <ellipse cx="50" cy="60" rx="18" ry="8" fill="#1d4ed8"/>
            <rect x="42" y="38" width="16" height="26" rx="4" fill="#1d4ed8"/>
            <circle cx="50" cy="30" r="14" fill="#1d4ed8"/>
          </svg>
          <h2 className="text-3xl font-extrabold tracking-wider text-white">
            CHESS<span className="text-blue-500 font-normal text-2xl">.com</span>
          </h2>
        </div>

        {/* GLASS CARD */}
        <div className="glass p-8 rounded-2xl border border-slate-800 shadow-2xl space-y-6">
          
          {/* FORGOT PASSWORD FORM */}
          {forgotActive ? (
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold">Reset Password</h3>
                <p className="text-xs text-slate-400">
                  Enter your email. A mock password reset link will be generated in the console.
                </p>
              </div>

              {resetSent ? (
                <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 leading-relaxed text-center">
                  Mock reset link generated successfully! <br />
                  <span className="font-semibold text-slate-100">Check server console logs</span> to retrieve the reset URL.
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                      />
                    </div>
                  </div>

                  {errMessage && <p className="text-xs font-semibold text-red-400 text-center">{errMessage}</p>}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-emerald-500 text-slate-950 font-bold py-3 rounded-xl hover:bg-emerald-400 transition-colors text-sm"
                  >
                    {loading ? 'Generating...' : 'Send Reset Link'}
                  </button>
                </form>
              )}

              <button
                onClick={() => {
                  setForgotActive(false);
                  setResetSent(false);
                  setErrMessage('');
                }}
                className="text-xs text-slate-400 hover:text-slate-200 block text-center w-full mt-2 hover:underline"
              >
                Back to Login
              </button>
            </div>
          ) : (
            // STANDARD LOGIN FORM
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-bold">Welcome Back</h3>
                <p className="text-xs text-slate-400">Login to start playing online and tracking your progress.</p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Email field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    />
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-400">Password</label>
                    <button
                      type="button"
                      onClick={() => setForgotActive(true)}
                      className="text-xs text-emerald-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {errMessage && <p className="text-xs font-semibold text-red-400 text-center">{errMessage}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-500 text-slate-950 font-bold py-3 rounded-xl hover:bg-emerald-400 transition-colors text-sm shadow-lg hover:shadow-emerald-500/10"
                >
                  {loading ? 'Authenticating...' : 'Sign In'}
                </button>
              </form>

              <div className="text-xs text-slate-500 text-center pt-2">
                Don't have an account?{' '}
                <Link to="/register" className="text-emerald-400 font-semibold hover:underline">
                  Create one here
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
