import React, { useEffect, useState } from 'react';
import API from '../services/api';
import { Trophy, Search, Award, Globe, User, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Leaderboard = () => {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeframe, setTimeframe] = useState('global'); // global, weekly, monthly
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchLeaderboard();
  }, [searchTerm]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/users/leaderboard?search=${searchTerm}`);
      if (res.data.success) {
        setPlayers(res.data.players);
      }
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-400" />
            Global Leaderboard
          </h2>
          <p className="text-xs text-slate-400">Compete with chess enthusiasts globally and climb the ELO rating ladder.</p>
        </div>

        {/* Search bar */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search players..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full bg-slate-900 border border-slate-850 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
          />
        </div>
      </div>

      {/* TIMEFRAME SELECTORS */}
      <div className="flex gap-2">
        {[
          { id: 'global', label: 'All-Time' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTimeframe(tab.id)}
            className={`py-1.5 px-4 rounded-full text-xs font-bold transition-all ${
              timeframe === tab.id
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                : 'bg-slate-900 border border-slate-850 text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TABLE LIST */}
      <div className="glass rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        {loading && players.length === 0 ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <div className="h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin glow-emerald" />
          </div>
        ) : players.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-500 space-y-2">
            <Trophy className="h-10 w-10 text-slate-700" />
            <p className="text-xs">No ranked players found matching your criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/60 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  <th className="py-4 px-6 text-center w-16">Rank</th>
                  <th className="py-4 px-6">Player</th>
                  <th className="py-4 px-6 text-center">Country</th>
                  <th className="py-4 px-6 text-center">ELO Rating</th>
                  <th className="py-4 px-6 text-center">W / L / D</th>
                  <th className="py-4 px-6 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-xs">
                {players.map((p, idx) => (
                  <tr
                    key={p._id}
                    className="hover:bg-slate-900/35 transition-colors group"
                  >
                    {/* Rank */}
                    <td className="py-4 px-6 text-center font-bold">
                      {idx < 3 ? (
                        <div className="flex items-center justify-center">
                          <Award className={`h-5 w-5 ${
                            idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-300' : 'text-amber-600'
                          }`} />
                        </div>
                      ) : (
                        <span className="text-slate-500">#{idx + 1}</span>
                      )}
                    </td>

                    {/* Player Info */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${p.username}`}
                          alt="avatar"
                          className="h-8 w-8 rounded border border-slate-700 bg-slate-950"
                        />
                        <span className="font-bold text-slate-200 truncate max-w-[150px]">
                          {p.username}
                        </span>
                      </div>
                    </td>

                    {/* Country */}
                    <td className="py-4 px-6 text-center text-slate-400 font-bold">
                      {p.country || 'US'}
                    </td>

                    {/* ELO */}
                    <td className="py-4 px-6 text-center font-mono font-bold text-amber-400">
                      {p.elo}
                    </td>

                    {/* Record */}
                    <td className="py-4 px-6 text-center font-mono text-slate-400">
                      <span className="text-emerald-400">{p.wins || 0}</span>
                      <span className="text-slate-600"> / </span>
                      <span className="text-red-400">{p.losses || 0}</span>
                      <span className="text-slate-600"> / </span>
                      <span>{p.draws || 0}</span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => navigate(`/profile?username=${p.username}`)}
                        className="p-1.5 rounded bg-slate-850 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors inline-flex items-center gap-1 group-hover:border-emerald-500/20"
                      >
                        <User className="h-3.5 w-3.5" /> <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
