import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Swords, Eye, EyeOff, Mail, Lock, User } from 'lucide-react';

const Register = () => {
  const { register, verifyEmail } = useContext(AuthContext);
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [errMessage, setErrMessage] = useState('');
  
  // Verification Step states
  const [verifying, setVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifSuccess, setVerifSuccess] = useState(false);

  const navigate = useNavigate();

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password || !confirmPassword) {
      setErrMessage('Please fill all fields');
      return;
    }
    if (username.length < 3) {
      setErrMessage('Username must be at least 3 characters');
      return;
    }
    if (password.length < 6) {
      setErrMessage('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setErrMessage('Passwords do not match');
      return;
    }

    setLoading(true);
    setErrMessage('');
    
    const result = await register(username, email, password);
    setLoading(false);
    
    if (result.success) {
      // Go to verification step
      setVerifying(true);
    } else {
      setErrMessage(result.message);
    }
  };

  const handleVerificationSubmit = async (e) => {
    e.preventDefault();
    if (!verificationCode) {
      setErrMessage('Please enter the 6-digit verification code');
      return;
    }
    setLoading(true);
    setErrMessage('');

    const result = await verifyEmail(email, verificationCode);
    setLoading(false);

    if (result.success) {
      setVerifSuccess(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } else {
      setErrMessage(result.message || 'Invalid or expired verification code');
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
          
          {/* EMAIL VERIFICATION STEP */}
          {verifying ? (
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold">Verify Your Email</h3>
                <p className="text-xs text-slate-400">
                  We've simulated sending a 6-digit code to <span className="font-semibold text-slate-200">{email}</span>.
                </p>
              </div>

              {verifSuccess ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 leading-relaxed text-center font-bold">
                  Email verified! Redirecting to Dashboard...
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-400 leading-relaxed text-center">
                    Check the <span className="font-bold text-slate-100">server node console logs</span> or files to get the code!
                  </div>

                  <form onSubmit={handleVerificationSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400">Verification Code</label>
                      <input
                        type="text"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="e.g. 123456"
                        maxLength={6}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 text-center tracking-widest font-bold text-lg text-emerald-400 placeholder-slate-700 focus:outline-none focus:border-emerald-500/50 transition-colors"
                      />
                    </div>

                    {errMessage && <p className="text-xs font-semibold text-red-400 text-center">{errMessage}</p>}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-emerald-500 text-slate-950 font-bold py-3 rounded-xl hover:bg-emerald-400 transition-colors text-sm shadow-lg hover:shadow-emerald-500/10"
                    >
                      {loading ? 'Verifying...' : 'Verify Code'}
                    </button>
                  </form>

                  <button
                    onClick={() => navigate('/dashboard')}
                    className="text-xs text-slate-400 hover:text-slate-200 block text-center w-full mt-2 hover:underline"
                  >
                    Skip & Go to Dashboard (Verify Later)
                  </button>
                </div>
              )}
            </div>
          ) : (
            // STANDARD REGISTRATION FORM
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-bold">Create Account</h3>
                <p className="text-xs text-slate-400">Create an account to start playing and climbing the global leaderboard.</p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                {/* Username field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Username</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="magnuscarlsen"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    />
                  </div>
                </div>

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
                  <label className="text-xs font-semibold text-slate-400">Password</label>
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

                {/* Confirm Password field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    />
                  </div>
                </div>

                {errMessage && <p className="text-xs font-semibold text-red-400 text-center">{errMessage}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-emerald-500 text-slate-950 font-bold py-3 rounded-xl hover:bg-emerald-400 transition-colors text-sm shadow-lg hover:shadow-emerald-500/10"
                >
                  {loading ? 'Creating Account...' : 'Sign Up'}
                </button>
              </form>

              <div className="text-xs text-slate-500 text-center pt-2">
                Already have an account?{' '}
                <Link to="/login" className="text-emerald-400 font-semibold hover:underline">
                  Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
