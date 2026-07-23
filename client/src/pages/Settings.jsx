import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Volume2, VolumeX, Eye, Bell, Check } from 'lucide-react';

const Settings = () => {
  const [boardTheme, setBoardTheme] = useState('emerald'); // emerald, slate, classic
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifInvites, setNotifInvites] = useState(true);
  const [notifFriends, setNotifFriends] = useState(true);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    // Load local settings if any
    const localTheme = localStorage.getItem('chess_board_theme');
    if (localTheme) setBoardTheme(localTheme);

    const localSound = localStorage.getItem('chess_sound_enabled');
    if (localSound) setSoundEnabled(localSound === 'true');
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem('chess_board_theme', boardTheme);
    localStorage.setItem('chess_sound_enabled', soundEnabled.toString());
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* HEADER ROW */}
      <div className="border-b border-slate-900 pb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-emerald-400" />
          Application Settings
        </h2>
        <p className="text-xs text-slate-400">Personalize your chessboard visual styles, clock sounds, and alerts.</p>
      </div>

      {savedMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-center rounded-xl text-xs font-semibold animate-pulse">
          ✓ Settings saved successfully!
        </div>
      )}

      {/* SETTINGS CARD */}
      <div className="glass p-6 rounded-2xl border border-slate-800 space-y-6 shadow-2xl">
        
        {/* BOARD THEME SELECTION */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Eye className="h-4.5 w-4.5 text-emerald-400" /> Board Theme
          </h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Select the color design for dark squares. Light squares remain a warm slate cream.
          </p>
          
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'emerald', label: 'Emerald Green', bg: 'bg-emerald-700' },
              { id: 'slate', label: 'Slate Gray', bg: 'bg-slate-700' },
              { id: 'classic', label: 'Classic Wood', bg: 'bg-amber-800' }
            ].map((theme) => (
              <button
                key={theme.id}
                onClick={() => setBoardTheme(theme.id)}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2.5 transition-all ${
                  boardTheme === theme.id
                    ? 'bg-emerald-500/5 border-emerald-500/50 text-emerald-400'
                    : 'bg-slate-900/60 border-slate-850 hover:border-slate-750 text-slate-400'
                }`}
              >
                <div className={`h-8 w-8 rounded ${theme.bg} shadow-md`} />
                <span className="text-[10px] font-bold">{theme.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* SOUND EFFECTS */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            {soundEnabled ? <Volume2 className="h-4.5 w-4.5 text-emerald-400" /> : <VolumeX className="h-4.5 w-4.5 text-red-400" />}
            Sound Options
          </h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Enable or disable match-clocks, move ticks, and checkmate bells.
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setSoundEnabled(true)}
              className={`flex-1 py-3 px-4 rounded-xl border text-xs font-bold transition-all ${
                soundEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                  : 'bg-slate-900/60 border-slate-850 text-slate-450 hover:border-slate-700'
              }`}
            >
              Sound Enabled
            </button>
            <button
              onClick={() => setSoundEnabled(false)}
              className={`flex-1 py-3 px-4 rounded-xl border text-xs font-bold transition-all ${
                !soundEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                  : 'bg-slate-900/60 border-slate-850 text-slate-455 hover:border-slate-700'
              }`}
            >
              Muted
            </button>
          </div>
        </div>

        {/* NOTIFICATION PREFERENCES */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Bell className="h-4.5 w-4.5 text-emerald-400" /> Notification Preferences
          </h3>
          
          <div className="space-y-2.5">
            <label className="flex items-center gap-3 cursor-pointer py-1.5">
              <input
                type="checkbox"
                checked={notifInvites}
                onChange={() => setNotifInvites(!notifInvites)}
                className="h-4 w-4 rounded border-slate-800 bg-slate-900 accent-emerald-500"
              />
              <span className="text-xs text-slate-350 select-none">Receive game invitations from friends</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer py-1.5">
              <input
                type="checkbox"
                checked={notifFriends}
                onChange={() => setNotifFriends(!notifFriends)}
                className="h-4 w-4 rounded border-slate-800 bg-slate-900 accent-emerald-500"
              />
              <span className="text-xs text-slate-350 select-none">Receive alerts when friends come online</span>
            </label>
          </div>
        </div>

        {/* SAVE TRIGGER */}
        <button
          onClick={handleSaveSettings}
          className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-lg hover:shadow-emerald-500/10 flex items-center justify-center gap-2"
        >
          <Check className="h-4 w-4" /> Save Configuration
        </button>
      </div>
    </div>
  );
};

export default Settings;
