import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import {
  Swords,
  Bot,
  Trophy,
  User as UserIcon,
  History,
  Settings as SettingsIcon,
  LogOut,
  Bell,
  Menu,
  X,
  Users,
  Award,
  Crown,
  Target
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const { socket, connected } = useContext(SocketContext);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Welcome to Chess.com!', message: 'Start by playing vs AI or creating a room.', read: false, type: 'info' },
    { id: 2, title: 'Achievement Unlocked', message: 'Signed up for Chess.com!', read: false, type: 'award' },
    { id: 3, title: 'Daily Puzzle Available', message: 'A new tactics puzzle is ready. Can you solve it?', read: false, type: 'puzzle' }
  ]);

  const navigate = useNavigate();
  const location = useLocation();

  // Socket notification listeners
  useEffect(() => {
    if (socket) {
      const handleFriendOnline = (data) => {
        addNotification({
          id: Date.now(),
          title: 'Friend Online',
          message: `${data.username} is now online.`,
          read: false,
          type: 'friend'
        });
      };

      const handleMatchInvite = (data) => {
        addNotification({
          id: Date.now(),
          title: 'Match Invite',
          message: `${data.senderName} invited you to play a game.`,
          read: false,
          type: 'invite',
          roomCode: data.roomCode
        });
      };

      socket.on('friendOnline', handleFriendOnline);
      socket.on('matchInvite', handleMatchInvite);

      return () => {
        socket.off('friendOnline', handleFriendOnline);
        socket.off('matchInvite', handleMatchInvite);
      };
    }
  }, [socket]);

  const addNotification = (notif) => {
    setNotifications((prev) => [notif, ...prev]);
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearNotifs = () => {
    setNotifications([]);
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Crown },
    { name: 'Play Online', path: '/play-online', icon: Swords },
    { name: 'Play vs AI', path: '/play-ai', icon: Bot },
    { name: 'Tactics Puzzles', path: '/puzzle', icon: Target },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Match History', path: '/history', icon: History },
    { name: 'Profile', path: '/profile', icon: UserIcon },
    { name: 'Settings', path: '/settings', icon: SettingsIcon }
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-black text-slate-100">
      
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 border-r border-zinc-800 shrink-0" style={{ background: '#1a1a1a' }}>
        {/* Brand Header - Chess.com style */}
        <div className="h-16 flex items-center px-5 gap-2 border-b border-zinc-800">
          {/* Dark blue chess pawn SVG */}
          <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="50" cy="88" rx="28" ry="8" fill="#1d4ed8"/>
            <rect x="34" y="72" width="32" height="18" rx="6" fill="#1d4ed8"/>
            <ellipse cx="50" cy="60" rx="18" ry="8" fill="#1d4ed8"/>
            <rect x="42" y="38" width="16" height="26" rx="4" fill="#1d4ed8"/>
            <circle cx="50" cy="30" r="14" fill="#1d4ed8"/>
          </svg>
          <span style={{ fontFamily: 'Georgia, serif', fontSize: '22px', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.3px' }}>
            Chess
            <span style={{ color: '#3b82f6', fontWeight: 400, fontSize: '18px' }}>.com</span>
          </span>
        </div>

        {/* User Mini Profile */}
        {user && (
          <div className="p-4 mx-3 my-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
            <img
              src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
              alt="avatar"
              className="h-10 w-10 rounded-lg border border-slate-700 bg-slate-800"
            />
            <div className="overflow-hidden">
              <h4 className="font-semibold text-sm truncate">{user.username}</h4>
              <div className="flex items-center gap-1.5 text-xs text-amber-400 font-medium">
                <Award className="h-3 w-3" />
                <span>ELO {user.elo || 1200}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'bg-emerald-500/10 text-emerald-400 border-l-4 border-emerald-500 pl-3 font-semibold'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER / COLLAPSED SIDEBAR */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="h-16 flex items-center justify-between px-4 border-b border-zinc-800 lg:px-8 z-30" style={{ background: '#1a1a1a' }}>
          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-900 hover:text-slate-100"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Logo - Chess.com style */}
          <div className="flex lg:hidden items-center gap-1.5">
            <svg width="26" height="26" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="50" cy="88" rx="28" ry="8" fill="#1d4ed8"/>
              <rect x="34" y="72" width="32" height="18" rx="6" fill="#1d4ed8"/>
              <ellipse cx="50" cy="60" rx="18" ry="8" fill="#1d4ed8"/>
              <rect x="42" y="38" width="16" height="26" rx="4" fill="#1d4ed8"/>
              <circle cx="50" cy="30" r="14" fill="#1d4ed8"/>
            </svg>
            <span style={{ fontFamily: 'Georgia, serif', fontSize: '18px', fontWeight: 700, color: '#ffffff' }}>
              Chess<span style={{ color: '#3b82f6', fontWeight: 400, fontSize: '15px' }}>.com</span>
            </span>
          </div>

          <div className="flex items-center gap-4 ml-auto">
            {/* Server Connection Status */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-900 border border-slate-800">
              <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              <span className="text-slate-400 hidden sm:inline">{connected ? 'Server Live' : 'Offline'}</span>
            </div>

            {/* Notification Trigger */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-900 hover:text-slate-100 relative"
              >
                <Bell className="h-5 w-5" />
                {notifications.filter((n) => !n.read).length > 0 && (
                  <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-amber-500 glow-gold" />
                )}
              </button>

              {/* NOTIFICATION DROPDOWN */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 glass border border-slate-800 rounded-xl shadow-2xl p-4 z-50">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                    <h5 className="font-bold text-sm">Notifications</h5>
                    <div className="flex gap-2">
                      <button
                        onClick={markAllRead}
                        className="text-xs text-emerald-400 hover:underline"
                      >
                        Read All
                      </button>
                      <button
                        onClick={clearNotifs}
                        className="text-xs text-slate-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">No notifications.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-lg border text-xs leading-relaxed transition-colors ${
                            n.read
                              ? 'bg-slate-900/30 border-slate-900 text-slate-400'
                              : 'bg-emerald-500/5 border-emerald-500/20 text-slate-200'
                          }`}
                        >
                          <div className="font-semibold text-slate-100 flex items-center justify-between gap-1 mb-0.5">
                            <span className="truncate">{n.title}</span>
                            {n.type === 'invite' && (
                              <button
                                onClick={() => {
                                  setNotifOpen(false);
                                  navigate(`/game/${n.roomCode}`);
                                }}
                                className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition-colors"
                              >
                                Join
                              </button>
                            )}
                            {n.type === 'puzzle' && (
                              <button
                                onClick={() => {
                                  setNotifOpen(false);
                                  navigate('/puzzle');
                                }}
                                className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors"
                              >
                                Solve
                              </button>
                            )}
                          </div>
                          <p>{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Avatar header preview */}
            {user && (
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/profile')}>
                <img
                  src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`}
                  alt="profile"
                  className="h-8 w-8 rounded-lg bg-slate-800 border border-slate-700"
                />
                <span className="text-sm font-semibold hidden md:inline text-slate-300">{user.username}</span>
              </div>
            )}
          </div>
        </header>

        {/* MAIN BODY SCROLL */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-950">
          {children}
        </main>
      </div>

      {/* MOBILE NAV DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative flex flex-col w-64 max-w-xs h-full bg-slate-950 border-r border-slate-800 p-6 z-50">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:bg-slate-900"
            >
              <X className="h-6 w-6" />
            </button>

            {/* Brand */}
            <div className="flex items-center gap-2 mb-6">
              <svg width="28" height="28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="50" cy="88" rx="28" ry="8" fill="#1d4ed8"/>
                <rect x="34" y="72" width="32" height="18" rx="6" fill="#1d4ed8"/>
                <ellipse cx="50" cy="60" rx="18" ry="8" fill="#1d4ed8"/>
                <rect x="42" y="38" width="16" height="26" rx="4" fill="#1d4ed8"/>
                <circle cx="50" cy="30" r="14" fill="#1d4ed8"/>
              </svg>
              <span style={{ fontFamily: 'Georgia, serif', fontSize: '20px', fontWeight: 700, color: '#ffffff' }}>
                Chess<span style={{ color: '#3b82f6', fontWeight: 400, fontSize: '16px' }}>.com</span>
              </span>
            </div>

            {/* Nav Menu */}
            <nav className="flex-1 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-emerald-500/10 text-emerald-400 font-semibold'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Logout Footer */}
            <div className="mt-auto border-t border-slate-800 pt-4">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="h-5 w-5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
