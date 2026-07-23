import React, { useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Swords, Bot, Users, Award, ShieldAlert, Play, Crown } from 'lucide-react';

const Landing = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden">
      
      {/* HEADER NAVBAR */}
      <header className="h-20 flex items-center justify-between px-6 lg:px-16 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="50" cy="88" rx="28" ry="8" fill="#1d4ed8"/>
            <rect x="34" y="72" width="32" height="18" rx="6" fill="#1d4ed8"/>
            <ellipse cx="50" cy="60" rx="18" ry="8" fill="#1d4ed8"/>
            <rect x="42" y="38" width="16" height="26" rx="4" fill="#1d4ed8"/>
            <circle cx="50" cy="30" r="14" fill="#1d4ed8"/>
          </svg>
          <span style={{ fontFamily: 'Georgia, serif', fontSize: '22px', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.3px' }}>
            Chess<span style={{ color: '#3b82f6', fontWeight: 400, fontSize: '18px' }}>.com</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <Link
              to="/dashboard"
              className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20 transition-all duration-200"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">
                Login
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20 transition-all duration-200"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="flex-1 flex flex-col lg:flex-row items-center justify-center px-6 lg:px-20 py-12 gap-12 max-w-7xl mx-auto">
        <div className="flex-1 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <Crown className="h-3.5 w-3.5" />
            Empowered by Stockfish WebAssembly Engine
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Play Chess with{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
              No Boundaries
            </span>
          </h1>

          <p className="text-slate-400 text-base md:text-lg max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Experience chess redefined. Engage in fast online matchmaking, invite friends to custom private battles, or push your tactical limits against our client-side Stockfish AI.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <button
              onClick={handleGetStarted}
              className="flex items-center gap-2 px-8 py-4 rounded-xl bg-emerald-500 text-slate-950 font-bold text-base hover:bg-emerald-400 hover:scale-105 transition-all duration-200 glow-emerald"
            >
              Play Now <Play className="h-5 w-5 fill-slate-950" />
            </button>
            <Link
              to="/play-ai"
              className="flex items-center gap-2 px-8 py-4 rounded-xl bg-slate-900 border border-slate-800 font-bold text-base text-slate-200 hover:bg-slate-800 hover:border-slate-700 hover:scale-105 transition-all duration-200"
            >
              <Bot className="h-5 w-5 text-emerald-400" /> Play Stockfish
            </Link>
          </div>
        </div>

        {/* Visual Preview / Chessboard Rendering */}
        <div className="flex-1 relative flex justify-center items-center">
          <div className="absolute w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl -z-10 animate-pulse" />
          <div className="absolute w-60 h-60 bg-amber-500/10 rounded-full blur-3xl -z-10 right-10 top-10" />
          
          {/* Mock Chessboard Illustration */}
          <div className="w-80 h-80 md:w-[400px] md:h-[400px] rounded-2xl glass p-4 border border-slate-850 shadow-2xl relative">
            <div className="grid grid-cols-8 grid-rows-8 h-full w-full rounded-lg overflow-hidden border border-slate-800">
              {[...Array(64)].map((_, i) => {
                const row = Math.floor(i / 8);
                const col = i % 8;
                const isDark = (row + col) % 2 === 1;
                return (
                  <div
                    key={i}
                    className={`relative ${
                      isDark ? 'bg-slate-850' : 'bg-slate-750'
                    } flex items-center justify-center`}
                  >
                    {/* Add few mock pieces for aesthetic look */}
                    {i === 27 && <span className="text-3xl md:text-4xl text-emerald-400 drop-shadow-md">♞</span>}
                    {i === 36 && <span className="text-3xl md:text-4xl text-amber-400 drop-shadow-md">♕</span>}
                    {i === 44 && <span className="text-3xl md:text-4xl text-emerald-400 drop-shadow-md">♟</span>}
                    {i === 19 && <span className="text-3xl md:text-4xl text-amber-400 drop-shadow-md">♗</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES GRID */}
      <section className="bg-slate-900/40 border-t border-slate-900 py-16 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <h2 className="text-3xl font-extrabold text-center">Engineered For Competitors</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl glass border border-slate-800 space-y-4 hover:border-emerald-500/30 transition-colors">
              <div className="p-3 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Swords className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-100">Live Matchmaking</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Connect with players globally in seconds. Enjoy real-time synchronization, custom rating-based ELO calculations, and automatic reconnect windows.
              </p>
            </div>

            <div className="p-6 rounded-2xl glass border border-slate-800 space-y-4 hover:border-emerald-500/30 transition-colors">
              <div className="p-3 w-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Bot className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-100">Stockfish Wasm AI</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Choose from Easy, Medium, Hard, and Expert engines. Local execution via WebAssembly avoids server lags and performs instant positional assessments.
              </p>
            </div>

            <div className="p-6 rounded-2xl glass border border-slate-800 space-y-4 hover:border-emerald-500/30 transition-colors">
              <div className="p-3 w-12 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-100">Play with Friends</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Generate instant room codes to invite friends for private blitz, rapid, or practice controls. Includes live in-game chats and draw/resign controls.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 text-center text-xs text-slate-500 border-t border-slate-900 bg-slate-950">
        <p>© {new Date().getFullYear()} Chess.com. Engineered with React, Node, Socket.IO, and Mongoose.</p>
      </footer>
    </div>
  );
};

export default Landing;
