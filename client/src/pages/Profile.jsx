import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import API from '../services/api';
import { User, Award, Shield, History, Edit3, Globe, Check, X, RefreshCw } from 'lucide-react';

const Profile = () => {
  const { user, updateProfile } = useContext(AuthContext);
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Editing State
  const [editing, setEditing] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editCountry, setEditCountry] = useState('US');
  const [editAvatarSeed, setEditAvatarSeed] = useState('');
  const [editErr, setEditErr] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await API.get('/users/profile');
      if (res.data.success) {
        setProfileData(res.data);
        setEditUsername(res.data.user.username);
        setEditCountry(res.data.user.country || 'US');
        // Extract seed from dicebear URL if possible
        const seedMatch = res.data.user.avatar?.match(/seed=([^&]+)/);
        setEditAvatarSeed(seedMatch ? decodeURIComponent(seedMatch[1]) : res.data.user.username);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editUsername.trim()) return;

    setEditErr('');
    setSaveSuccess(false);

    const generatedAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(editAvatarSeed || editUsername)}`;

    const res = await updateProfile({
      username: editUsername,
      country: editCountry,
      avatar: generatedAvatar
    });

    if (res.success) {
      setSaveSuccess(true);
      setEditing(false);
      fetchProfile();
      setTimeout(() => setSaveSuccess(false), 2000);
    } else {
      setEditErr(res.message);
    }
  };

  const generateRandomSeed = () => {
    const randomSeed = Math.random().toString(36).substring(2, 8);
    setEditAvatarSeed(randomSeed);
  };

  if (loading && !profileData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin glow-emerald" />
      </div>
    );
  }

  const { user: profileUser, games } = profileData || {};
  const totalGames = (profileUser?.wins || 0) + (profileUser?.losses || 0) + (profileUser?.draws || 0);
  const winPercent = totalGames > 0 ? Math.round((profileUser.wins / totalGames) * 100) : 0;

  // Static list of achievements to show based on ELO or game completions
  const achievementBadges = [
    { title: 'Registered Member', desc: 'Successfully created an account.', active: true },
    { title: 'First Victory', desc: 'Won your first multiplayer match.', active: profileUser?.wins > 0 },
    { title: 'Strategist', desc: 'Achieved an ELO rating of 1300+.', active: profileUser?.elo >= 1300 },
    { title: 'Grandmaster', desc: 'Achieved an ELO rating of 1500+.', active: profileUser?.elo >= 1500 },
    { title: 'Chess Veteran', desc: 'Completed at least 10 chess games.', active: totalGames >= 10 }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* HEADER HERO CARD */}
      <div className="glass p-6 md:p-8 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl" />

        <div className="flex flex-col md:flex-row items-center gap-5 text-center md:text-left">
          <img
            src={profileUser?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${profileUser?.username}`}
            alt="avatar"
            className="h-20 w-20 rounded-2xl border border-slate-700 bg-slate-900"
          />
          <div className="space-y-1">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <h2 className="text-xl font-bold">{profileUser?.username}</h2>
              <span className="text-[10px] bg-slate-850 border border-slate-800 px-2 py-0.5 rounded font-bold text-slate-400">
                {profileUser?.country || 'US'}
              </span>
            </div>
            <p className="text-xs text-slate-500">Member since {new Date(profileUser?.createdAt).toLocaleDateString()}</p>
            <div className="flex items-center justify-center md:justify-start gap-1 text-sm font-bold text-amber-400 pt-1">
              <Award className="h-4.5 w-4.5 text-amber-400" />
              <span>ELO RATING: {profileUser?.elo || 1200}</span>
            </div>
          </div>
        </div>

        <div>
          {editing ? (
            <button
              onClick={() => {
                setEditing(false);
                setEditErr('');
              }}
              className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition-colors flex items-center gap-1.5 shadow-md hover:shadow-emerald-500/10"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
            </button>
          )}
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-center rounded-xl text-xs font-semibold animate-pulse">
          ✓ Profile updated successfully!
        </div>
      )}

      {editing ? (
        /* EDIT PROFILE WINDOW */
        <form onSubmit={handleSaveProfile} className="glass p-6 rounded-2xl border border-slate-800 max-w-lg mx-auto space-y-4">
          <h3 className="font-bold text-sm border-b border-slate-850 pb-2 mb-2">Edit Credentials</h3>

          <div className="space-y-3.5">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Username</label>
              <input
                type="text"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Country Code (2 Letters)</label>
              <input
                type="text"
                value={editCountry}
                onChange={(e) => setEditCountry(e.target.value.toUpperCase().slice(0, 2))}
                maxLength={2}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Avatar Seed */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Avatar Seed (Dicebear Robohash)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editAvatarSeed}
                  onChange={(e) => setEditAvatarSeed(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={generateRandomSeed}
                  className="px-3 bg-slate-900 border border-slate-850 hover:bg-slate-800 rounded-xl transition-colors text-xs flex items-center justify-center text-slate-400"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              
              {/* Preview Avatar */}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[10px] text-slate-500">Preview:</span>
                <img
                  src={`https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(editAvatarSeed || editUsername)}`}
                  alt="preview"
                  className="h-9 w-9 bg-slate-900 border border-slate-850 rounded"
                />
              </div>
            </div>
          </div>

          {editErr && <p className="text-xs font-semibold text-red-400 text-center">{editErr}</p>}

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md"
          >
            Save Profile
          </button>
        </form>
      ) : (
        /* STANDARD PROFILE PANELS */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* STATS & SUMMARY */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass p-5 rounded-xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5 border-b border-slate-850 pb-2">
                <Shield className="h-4 w-4 text-emerald-400" /> Stats Summary
              </h3>
              
              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b border-slate-900 text-xs">
                  <span className="text-slate-400">Wins</span>
                  <span className="font-semibold text-emerald-400">{profileUser?.wins || 0}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900 text-xs">
                  <span className="text-slate-400">Losses</span>
                  <span className="font-semibold text-red-400">{profileUser?.losses || 0}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900 text-xs">
                  <span className="text-slate-400">Draws</span>
                  <span className="font-semibold text-slate-400">{profileUser?.draws || 0}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900 text-xs">
                  <span className="text-slate-400">Total Games</span>
                  <span className="font-semibold">{totalGames}</span>
                </div>
                <div className="flex justify-between py-1 text-xs">
                  <span className="text-slate-400">Accuracy Win %</span>
                  <span className="font-semibold text-sky-400">{winPercent}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* ACHIEVEMENTS AND MATCH REPLAY */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* ACHIEVEMENTS GRID */}
            <div className="glass p-5 rounded-xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5 border-b border-slate-850 pb-2">
                <Award className="h-4.5 w-4.5 text-emerald-400" /> Achievements
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {achievementBadges.map((badge, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border flex items-start gap-3 transition-colors ${
                      badge.active
                        ? 'bg-slate-900/60 border-slate-850'
                        : 'opacity-40 bg-slate-950/20 border-slate-950'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg border shrink-0 ${
                      badge.active ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-slate-800 border-slate-700 text-slate-500'
                    }`}>
                      <Award className="h-4.5 w-4.5" />
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="text-xs font-bold truncate">{badge.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{badge.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RECENT MATCHES */}
            <div className="glass p-5 rounded-xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5 border-b border-slate-850 pb-2">
                <History className="h-4 w-4 text-emerald-400" /> Recent Game History
              </h3>

              <div className="space-y-3">
                {games?.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No games played yet.</p>
                ) : (
                  games?.slice(0, 5).map((game) => {
                    const isWhitePlayer = game.whitePlayer === profileUser._id;
                    const opponentText = isWhitePlayer ? (game.blackPlayer || 'Guest') : (game.whitePlayer || 'Guest');
                    const didIWin = game.result === 'draw' ? 'draw' : (isWhitePlayer ? (game.result === 'white') : (game.result === 'black'));

                    return (
                      <div
                        key={game._id}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-850 text-xs"
                      >
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase font-bold text-slate-500">
                            {game.timeControl} • {new Date(game.createdAt).toLocaleDateString()}
                          </span>
                          <h4 className="font-semibold text-slate-200">
                            VS {opponentText.length === 24 ? 'Registered Player' : opponentText}
                          </h4>
                          <p className="text-[10px] text-slate-500">{game.opening}</p>
                        </div>
                        
                        <span className={`px-2.5 py-1 rounded font-bold uppercase tracking-wider text-[10px] ${
                          didIWin === 'draw'
                            ? 'bg-slate-850 text-slate-400'
                            : didIWin
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/10 border border-red-500/20 text-red-400'
                        }`}>
                          {didIWin === 'draw' ? 'Draw' : didIWin ? 'Win' : 'Loss'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
