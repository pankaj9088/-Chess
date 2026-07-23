import React, { useContext, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { Users, Copy, Check, Play, ArrowLeft, Swords } from 'lucide-react';

const PlayFriend = () => {
  const { user } = useContext(AuthContext);
  const { socket, connected } = useContext(SocketContext);
  
  const [timeControl, setTimeControl] = useState('10+0');
  const [playerColor, setPlayerColor] = useState('w'); // w, b, random
  
  const [createdRoomCode, setCreatedRoomCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [errMessage, setErrMessage] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    if (socket) {
      const onRoomCreated = (data) => {
        setCreatedRoomCode(data.roomCode);
      };

      const onError = (msg) => {
        setErrMessage(msg);
      };

      socket.on('roomCreated', onRoomCreated);
      socket.on('errorMsg', onError);

      return () => {
        socket.off('roomCreated', onRoomCreated);
        socket.off('errorMsg', onError);
      };
    }
  }, [socket]);

  const handleGenerateCode = () => {
    if (!connected) {
      setErrMessage('Server connection is down. Try again later.');
      return;
    }
    setErrMessage('');
    
    // Choose actual side color if random
    let finalColor = playerColor;
    if (playerColor === 'random') {
      finalColor = Math.random() > 0.5 ? 'w' : 'b';
    }

    // Emit createRoom event
    socket.emit('createRoom', {
      userId: user?.id || user?._id,
      username: user?.username || 'Guest Creator',
      elo: user?.elo || 1200,
      timeControl,
      isPrivate: true,
      creatorColor: finalColor
    });
  };

  const handleCopyLink = () => {
    const inviteLink = `${window.location.origin}/game/${createdRoomCode}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const timeControlsList = [
    { label: '3 mins Blitz', value: '3+0' },
    { label: '5+3 Blitz', value: '5+3' },
    { label: '10 mins Rapid', value: '10+0' },
    { label: '30 mins Classical', value: '30+0' }
  ];

  return (
    <div className="max-w-xl mx-auto space-y-6">
      
      {/* HEADER */}
      <div className="flex items-center gap-4">
        <Link to="/dashboard" className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h2 className="text-xl font-bold">Invite a Friend</h2>
          <p className="text-xs text-slate-400">Create a private game and share the code/link with your friend.</p>
        </div>
      </div>

      <div className="glass p-8 rounded-2xl border border-slate-800 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl" />
        
        {createdRoomCode ? (
          /* CODE IS GENERATED */
          <div className="space-y-6 text-center">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full inline-block">
                Room Created
              </span>
              <h3 className="text-lg font-bold">Share Invitation</h3>
              <p className="text-xs text-slate-400">Send this code or link to your friend. Once they connect, the match will begin.</p>
            </div>

            {/* Room Code Showcase */}
            <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl flex flex-col items-center justify-center gap-2">
              <span className="text-[10px] text-slate-500 font-semibold tracking-wider">ROOM CODE</span>
              <span className="text-4xl font-extrabold tracking-widest text-amber-400 select-all">{createdRoomCode}</span>
            </div>

            {/* Share Link Actions */}
            <div className="space-y-3.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/game/${createdRoomCode}`}
                  className="flex-1 bg-slate-900/60 border border-slate-850 rounded-xl py-3 px-4 text-xs font-mono text-slate-400 overflow-hidden select-all"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-xl transition-colors flex items-center justify-center gap-1.5 font-bold text-xs shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy Link
                    </>
                  )}
                </button>
              </div>

              <Link
                to={`/game/${createdRoomCode}`}
                className="w-full py-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold rounded-xl text-sm transition-colors hover:bg-emerald-500/20 flex items-center justify-center gap-2"
              >
                <Play className="h-4 w-4 fill-emerald-400 stroke-none" /> Enter Game Room (Wait inside)
              </Link>
            </div>
          </div>
        ) : (
          /* OPTION SELECTOR FORM */
          <div className="space-y-5">
            {/* Color select */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Choose Your Color</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'White', value: 'w' },
                  { label: 'Black', value: 'b' },
                  { label: 'Random', value: 'random' }
                ].map((col) => (
                  <button
                    key={col.value}
                    onClick={() => setPlayerColor(col.value)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-bold transition-all ${
                      playerColor === col.value
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                        : 'bg-slate-900/60 border-slate-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {col.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time select */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Time Control</label>
              <div className="grid grid-cols-2 gap-2">
                {timeControlsList.map((tc) => (
                  <button
                    key={tc.value}
                    onClick={() => setTimeControl(tc.value)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-bold transition-all ${
                      timeControl === tc.value
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                        : 'bg-slate-900/60 border-slate-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>
            </div>

            {errMessage && <p className="text-xs font-semibold text-red-400 text-center">{errMessage}</p>}

            <button
              onClick={handleGenerateCode}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-colors shadow-lg hover:shadow-emerald-500/10 flex items-center justify-center gap-2"
            >
              <Users className="h-4.5 w-4.5" /> Generate Room Code
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayFriend;
