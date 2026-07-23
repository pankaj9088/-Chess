import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Swords, Lock, Check, AlertCircle } from 'lucide-react';

const ResetPassword = () => {
  const { resetPassword } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', isErr: false });

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      setMsg({ text: 'Please fill all fields', isErr: true });
      return;
    }
    if (password.length < 6) {
      setMsg({ text: 'Password must be at least 6 characters', isErr: true });
      return;
    }
    if (password !== confirmPassword) {
      setMsg({ text: 'Passwords do not match', isErr: true });
      return;
    }

    setLoading(true);
    setMsg({ text: '', isErr: false });

    const result = await resetPassword(token, password);
    setLoading(false);

    if (result.success) {
      setMsg({ text: '✓ Password reset successful! Redirecting to login...', isErr: false });
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } else {
      setMsg({ text: result.message, isErr: true });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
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

        {/* Form Container */}
        <div className="glass p-8 rounded-2xl border border-slate-800 shadow-2xl space-y-6">
          <div className="text-center space-y-1">
            <h3 className="text-xl font-bold">Set New Password</h3>
            <p className="text-xs text-slate-400">Type a new password to restore access to your account.</p>
          </div>

          {!token ? (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <div>
                <strong>Missing token:</strong> This link is invalid or has expired. Please request a new link from the Login screen.
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-200 focus:outline-none focus:border-emerald-500/50"
                  />
                </div>
              </div>

              {msg.text && (
                <p className={`text-xs font-semibold text-center ${msg.isErr ? 'text-red-400' : 'text-emerald-400'}`}>
                  {msg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-colors shadow-lg"
              >
                {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="text-xs text-slate-500 text-center pt-2">
            Back to{' '}
            <Link to="/login" className="text-emerald-400 font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
