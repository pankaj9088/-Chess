import React, { useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import API from '../services/api';
import { motion } from 'framer-motion';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import {
  Swords,
  Bot,
  TrendingUp,
  Award,
  Users,
  Trophy,
  UserPlus,
  ChevronRight,
  CheckCircle,
  XCircle,
  RotateCcw,
  Lightbulb,
  Crown
} from 'lucide-react';

// ─── Daily Puzzles ───────────────────────────────────────────────────────────
// Each puzzle: fen (position to display), solution (correct first move in UCI),
// turn: whose turn it is ('w' or 'b'), title, description, hint
const PUZZLES = [
  {
    id: 1,
    title: 'Back Rank Mate',
    description: 'White to move. The black king is trapped on the back rank. Deliver checkmate!',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: 'd1d8',  // Rd8#
    sanSolution: 'Rd8#',
    hint: 'Your rook has a clear line to the back rank.',
    turn: 'white',
  },
  {
    id: 2,
    title: 'Fork Attack',
    description: 'White to move. A knight can fork the king and queen in one move!',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: 'f3g5',  // Ng5 - attacks e6 and f7
    sanSolution: 'Ng5',
    hint: 'Move your knight to attack the f7 square twice.',
    turn: 'white',
  },
  {
    id: 3,
    title: 'Queen Sacrifice',
    description: 'White to move. A queen sacrifice leads to forced checkmate in 2!',
    fen: '5rk1/pp4pp/4p3/3pP3/2pP4/2P3qP/PP1Q2P1/5RK1 w - - 0 1',
    solution: 'd2g5',  // Qxg5 — simplest queen move toward mate
    sanSolution: 'Qxg5',
    hint: 'Your queen can take the enemy queen, then your rook mates.',
    turn: 'white',
  },
  {
    id: 4,
    title: 'Pin and Win',
    description: 'White to move. Pin the knight to the king and win material.',
    fen: 'r2qkb1r/ppp2ppp/2n1bn2/3pp3/2B1P3/3P1N2/PPP2PPP/RNBQR1K1 w kq - 2 8',
    solution: 'c4f7', // Bxf7+ — bishop forks king
    sanSolution: 'Bxf7+',
    hint: 'Your light-squared bishop can strike on f7.',
    turn: 'white',
  },
  {
    id: 5,
    title: 'Smothered Mate',
    description: 'White to move. The classic smothered mate — a knight delivers checkmate to a trapped king!',
    fen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - - 0 1',
    solution: 'h6f7', // Nf7#
    sanSolution: 'Nf7#',
    hint: 'Your knight on h6 can jump to a killer square.',
    turn: 'white',
  }
];

// Pick today's puzzle deterministically by day-of-year
const getTodaysPuzzle = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  return PUZZLES[dayOfYear % PUZZLES.length];
};

// ─── Interactive Daily Puzzle Component ──────────────────────────────────────
const DailyPuzzle = () => {
  const navigate = useNavigate();
  const puzzle = getTodaysPuzzle();

  return (
    <div
      onClick={() => navigate('/puzzle')}
      className="p-5 rounded-xl glass border border-slate-800 hover:border-emerald-500/40 cursor-pointer transition-all duration-200 group relative overflow-hidden space-y-4"
    >
      <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-colors" />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-semibold text-[10px] uppercase tracking-wider">
            Daily Puzzle Available
          </span>
          <span className="text-xs text-slate-400 font-medium">{puzzle.title}</span>
        </div>
        <div className="text-xs text-emerald-400 font-bold group-hover:underline flex items-center gap-1">
          Solve Now <ChevronRight className="h-3 w-3" />
        </div>
      </div>

      <div className="flex gap-4 items-center">
        <div className="flex-1 space-y-2">
          <h4 className="font-bold text-sm text-slate-200 group-hover:text-emerald-400 transition-colors">
            {puzzle.title}
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            {puzzle.description}
          </p>
          <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
            Category: {puzzle.category || 'Tactic'}
          </div>
        </div>

        {/* Small Board Preview */}
        <div className="shrink-0 w-20 h-20 rounded-lg overflow-hidden border border-slate-850 bg-slate-900 flex items-center justify-center relative">
          <div className="grid grid-cols-4 grid-rows-4 h-full w-full bg-slate-850">
            {[...Array(16)].map((_, i) => {
              const isDark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
              return (
                <div
                  key={i}
                  className={`relative flex items-center justify-center text-xs ${
                    isDark ? 'bg-[#2d4a3e]' : 'bg-[#7ea882]'
                  }`}
                />
              );
            })}
          </div>
          <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-transparent transition-colors flex items-center justify-center text-xs font-bold text-emerald-400">
            ▶ Play
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Dashboard = () => {
  const { user, setUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const [profileData, setProfileData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [friends, setFriends] = useState([]);
  const [newFriendName, setNewFriendName] = useState('');
  const [friendMsg, setFriendMsg] = useState({ text: '', isErr: false });

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileRes = await API.get('/users/profile');
        if (profileRes.data.success) {
          setProfileData(profileRes.data);
          setFriends(profileRes.data.user.friends || []);
          // Keep auth context user in sync with fresh DB data
          if (setUser) setUser(profileRes.data.user);
        }

        const leaderboardRes = await API.get('/users/leaderboard?limit=5');
        if (leaderboardRes.data.success) {
          setLeaderboard(leaderboardRes.data.players);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      }
    };
    fetchData();
  }, []);

  const handleAddFriend = async (e) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    try {
      const res = await API.post('/friends/add', { username: newFriendName });
      if (res.data.success) {
        setFriendMsg({ text: `${newFriendName} added!`, isErr: false });
        setFriends((prev) => [...prev, res.data.friend]);
        setNewFriendName('');
      }
    } catch (err) {
      setFriendMsg({
        text: err.response?.data?.message || 'Could not add friend.',
        isErr: true
      });
    }
  };

  // Always read fresh stats from profileData (DB source of truth)
  const stats = {
    elo:    profileData?.user?.elo    ?? user?.elo    ?? 400,
    wins:   profileData?.user?.wins   ?? user?.wins   ?? 0,
    losses: profileData?.user?.losses ?? user?.losses ?? 0,
    draws:  profileData?.user?.draws  ?? user?.draws  ?? 0,
  };
  const totalGames = stats.wins + stats.losses + stats.draws;
  const winPct = totalGames > 0 ? Math.round((stats.wins / totalGames) * 100) : 0;

  // Build rating graph from actual ELO
  const eloNow = stats.elo;
  const ratingPoints = [
    eloNow - 24, eloNow - 16, eloNow - 8, eloNow, eloNow + 8, eloNow
  ];
  const svgWidth = 300;
  const svgHeight = 100;
  const minVal = Math.min(...ratingPoints) - 20;
  const maxVal = Math.max(...ratingPoints) + 20;
  const pointsString = ratingPoints
    .map((val, idx) => {
      const x = (idx / (ratingPoints.length - 1)) * svgWidth;
      const y = svgHeight - ((val - minVal) / (maxVal - minVal)) * svgHeight;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* WELCOME BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl glass border border-slate-800">
        <div>
          <h2 className="text-2xl font-bold">Hello, {user?.username}!</h2>
          <p className="text-slate-400 text-xs mt-1">Ready to test your grandmaster moves today?</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/play-online"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm hover:bg-emerald-400 transition-all duration-200"
          >
            <Swords className="h-4 w-4" /> Matchmaker
          </Link>
          <Link
            to="/play-ai"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-bold text-sm hover:bg-slate-800 transition-colors"
          >
            <Bot className="h-4 w-4 text-emerald-400" /> Play AI
          </Link>
        </div>
      </div>

      {/* THREE-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* COLUMN 1 (span 2): STATS + GRAPH + PUZZLE */}
        <div className="space-y-6 lg:col-span-2">

          {/* STATS ROW — always from fresh DB profileData */}
          <div className="grid grid-cols-3 gap-4">

            {/* ELO */}
            <div className="p-4 rounded-xl glass border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-slate-400 text-xs">ELO Rating</span>
                <h3 className="text-xl font-bold mt-1 text-amber-400">{stats.elo}</h3>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Trophy className="h-5 w-5" />
              </div>
            </div>

            {/* Wins */}
            <div className="p-4 rounded-xl glass border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-slate-400 text-xs">Wins</span>
                <h3 className="text-xl font-bold mt-1 text-emerald-400">{stats.wins}</h3>
                <span className="text-[10px] text-slate-500">{stats.losses}L · {stats.draws}D</span>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Award className="h-5 w-5" />
              </div>
            </div>

            {/* Win % */}
            <div className="p-4 rounded-xl glass border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-slate-400 text-xs">Win Rate</span>
                <h3 className="text-xl font-bold mt-1 text-sky-400">{winPct}%</h3>
                <span className="text-[10px] text-slate-500">{totalGames} games</span>
              </div>
              <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* ELO CHANGE LEGEND */}
          <div className="flex items-center gap-4 px-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-semibold">
            <Crown className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-slate-400 mr-1">Online match:</span>
            <span className="text-emerald-400">+8 Win</span>
            <span className="text-slate-500">·</span>
            <span className="text-red-400">−8 Loss</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">0 Draw</span>
          </div>

          {/* RATING GRAPH */}
          <div className="p-5 rounded-xl glass border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Rating Progress
              </h3>
              <span className="text-xs text-slate-400">Recent trend</span>
            </div>
            <div className="w-full h-32 flex items-center justify-center bg-slate-900/40 rounded-lg p-2 relative overflow-hidden">
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full">
                <line x1="0" y1="25" x2={svgWidth} y2="25" stroke="#1e293b" strokeWidth="1" strokeDasharray="3" />
                <line x1="0" y1="50" x2={svgWidth} y2="50" stroke="#1e293b" strokeWidth="1" strokeDasharray="3" />
                <line x1="0" y1="75" x2={svgWidth} y2="75" stroke="#1e293b" strokeWidth="1" strokeDasharray="3" />
                <motion.polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  points={pointsString}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                />
                {ratingPoints.map((val, idx) => {
                  const x = (idx / (ratingPoints.length - 1)) * svgWidth;
                  const y = svgHeight - ((val - minVal) / (maxVal - minVal)) * svgHeight;
                  return <circle key={idx} cx={x} cy={y} r="4" fill="#34d399" stroke="#0f172a" strokeWidth="2" />;
                })}
              </svg>
            </div>
          </div>

          {/* INTERACTIVE DAILY PUZZLE */}
          <DailyPuzzle />
        </div>

        {/* COLUMN 2: FRIENDS + LEADERBOARD */}
        <div className="space-y-6">

          {/* FRIENDS */}
          <div className="p-5 rounded-xl glass border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Users className="h-4 w-4 text-emerald-400" />
              Friends ({friends.length})
            </h3>
            <form onSubmit={handleAddFriend} className="flex gap-2">
              <input
                type="text"
                placeholder="Username..."
                value={newFriendName}
                onChange={(e) => setNewFriendName(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-emerald-500"
              />
              <button type="submit" className="p-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors">
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            </form>
            {friendMsg.text && (
              <p className={`text-[10px] font-semibold ${friendMsg.isErr ? 'text-red-400' : 'text-emerald-400'}`}>
                {friendMsg.text}
              </p>
            )}
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {friends.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No friends added yet.</p>
              ) : (
                friends.map((f) => (
                  <div key={f.id || f._id} className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-850">
                    <div className="flex items-center gap-2">
                      <img
                        src={f.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${f.username}`}
                        alt="avatar"
                        className="h-7 w-7 rounded border border-slate-700 bg-slate-800"
                      />
                      <div>
                        <p className="text-xs font-semibold truncate">{f.username}</p>
                        <p className="text-[10px] text-slate-500">ELO {f.elo || 400}</p>
                      </div>
                    </div>
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* LEADERBOARD */}
          <div className="p-5 rounded-xl glass border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-emerald-400" />
                Top Players
              </h3>
              <Link to="/leaderboard" className="text-xs text-emerald-400 flex items-center gap-0.5 hover:underline">
                View All <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No players ranked.</p>
              ) : (
                leaderboard.slice(0, 5).map((p, idx) => (
                  <div key={p._id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/40 border border-slate-850">
                    <div className="flex items-center gap-2.5">
                      <span className={`text-xs font-extrabold w-5 text-center ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-400' : idx === 2 ? 'text-amber-600' : 'text-slate-500'}`}>
                        #{idx + 1}
                      </span>
                      <img
                        src={p.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${p.username}`}
                        alt="avatar"
                        className="h-7 w-7 rounded border border-slate-700 bg-slate-850"
                      />
                      <span className="text-xs font-semibold text-slate-200 truncate max-w-[90px]">{p.username}</span>
                    </div>
                    <span className="text-xs font-bold text-amber-400">ELO {p.elo}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
