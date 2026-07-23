import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { Swords, Users, ShieldAlert, Key, Globe, Search, RefreshCw } from 'lucide-react';

const PlayOnline = () => {
  const { user } = useContext(AuthContext);
  const { socket, connected } = useContext(SocketContext);
  
  const [timeControl, setTimeControl] = useState('10+0');
  const [searching, setSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  const navigate = useNavigate();

  // Socket event listeners for matchmaking
  useEffect(() => {
    if (socket) {
      const onSearching = (data) => {
        setSearching(true);
        setSearchStatus('Finding an opponent with similar rating...');
      };

      const onMatchFound = (data) => {
        setSearching(false);
        navigate(`/game/${data.roomCode}`);
      };

      const onRoomCreated = (data) => {
        navigate(`/game/${data.roomCode}`);
      };

      const onError = (msg) => {
        setSearching(false);
        setJoinError(msg);
      };

      socket.on('matchSearching', onSearching);
      socket.on('matchFound', onMatchFound);
      socket.on('roomCreated', onRoomCreated);
      socket.on('errorMsg', onError);

      return () => {
        socket.off('matchSearching', onSearching);
        socket.off('matchFound', onMatchFound);
        socket.off('roomCreated', onRoomCreated);
        socket.off('errorMsg', onError);
      };
    }
  }, [socket, navigate]);

  const handleStartMatchmaking = () => {
    if (!connected) {
      setJoinError('Could not establish connection to the server.');
      return;
    }
    setSearching(true);
    setSearchStatus('Connecting to matchmaking queue...');
    setJoinError('');

    socket.emit('findMatch', {
      userId: user?.id || user?._id,
      username: user?.username || 'Guest Player',
      elo: user?.elo || 1200,
      timeControl
    });
  };

  const handleCancelMatchmaking = () => {
    setSearching(false);
    // Disconnect/reconnect client socket to clear lobby subscriptions or simply emit leave Room if in queue
    socket.emit('leaveRoom');
  };

  const handleCreatePrivateRoom = () => {
    if (!connected) return;
    socket.emit('createRoom', {
      userId: user?.id || user?._id,
      username: user?.username || 'Guest Creator',
      elo: user?.elo || 1200,
      timeControl,
      isPrivate: true
    });
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    if (!roomCodeInput.trim()) return;

    if (roomCodeInput.length !== 6) {
      setJoinError('Room code must be exactly 6 characters.');
      return;
    }
    navigate(`/game/${roomCodeInput.toUpperCase()}`);
  };

  const timeControlsList = [
    { label: '1+0 Bullet', value: '1+0', sub: 'Fast & chaotic' },
    { label: '3+0 Blitz', value: '3+0', sub: 'Tactical & swift' },
    { label: '5+3 Blitz', value: '5+3', sub: 'Standard Blitz' },
    { label: '10+0 Rapid', value: '10+0', sub: 'Deep strategic thinking' },
    { label: '30+0 Classical', value: '30+0', sub: 'Perfect for tournaments' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* HEADER SECTION */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-extrabold tracking-tight">Multiplayer Lobby</h2>
        <p className="text-slate-400 text-xs max-w-md mx-auto">
          Challenge players from around the world or create a private arena to play with friends.
        </p>
      </div>

      {searching ? (
        /* SEARCHING QUEUE SCREEN */
        <div className="glass p-12 rounded-2xl border border-slate-800 text-center space-y-6 flex flex-col items-center justify-center min-h-[300px]">
          <div className="relative flex items-center justify-center">
            <div className="absolute h-20 w-20 border-4 border-emerald-500/20 rounded-full animate-ping" />
            <div className="relative h-16 w-16 bg-slate-900 border border-emerald-500/30 rounded-full flex items-center justify-center glow-emerald">
              <RefreshCw className="h-6 w-6 text-emerald-400 animate-spin" />
            </div>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold">Searching for Opponent</h3>
            <p className="text-xs text-slate-400">{searchStatus}</p>
            <span className="inline-block px-3 py-1 rounded bg-slate-900 border border-slate-800 text-xs font-bold text-amber-400 mt-2">
              Time Control: {timeControl}
            </span>
          </div>

          <button
            onClick={handleCancelMatchmaking}
            className="px-6 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold hover:bg-red-500/20 transition-colors"
          >
            Cancel Match
          </button>
        </div>
      ) : (
        /* STANDARD OPTIONS SCREEN */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* COLUMN 1: MATCH RULES / TIME SELECTION (SPANS 2 COLUMNS) */}
          <div className="md:col-span-2 space-y-6">
            <div className="glass p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5 border-b border-slate-850 pb-2 mb-2">
                <Globe className="h-4.5 w-4.5 text-emerald-400" /> Choose Time Control
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {timeControlsList.map((tc) => (
                  <button
                    key={tc.value}
                    onClick={() => setTimeControl(tc.value)}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all duration-200 ${
                      timeControl === tc.value
                        ? 'bg-emerald-500/10 border-emerald-500/50 hover:border-emerald-500'
                        : 'bg-slate-900/60 border-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xs font-bold">{tc.label}</span>
                    <span className="text-[10px] text-slate-500 mt-1">{tc.sub}</span>
                  </button>
                ))}
              </div>

              <div className="pt-4 flex gap-4">
                <button
                  onClick={handleStartMatchmaking}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all duration-200 shadow-lg hover:shadow-emerald-500/10 hover:scale-[1.02]"
                >
                  <Swords className="h-4.5 w-4.5" /> Find Random Match
                </button>

                <button
                  onClick={handleCreatePrivateRoom}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-200 font-bold text-sm transition-all duration-200 hover:scale-[1.02]"
                >
                  <Users className="h-4.5 w-4.5 text-emerald-400" /> Challenge Friend
                </button>
              </div>
            </div>
          </div>

          {/* COLUMN 2: JOIN PRIVATE ROOM */}
          <div className="space-y-6">
            <div className="glass p-6 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5 border-b border-slate-850 pb-2 mb-2">
                <Key className="h-4.5 w-4.5 text-emerald-400" /> Join Game Room
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                If a friend sent you a 6-character room code, enter it below to join the match.
              </p>

              <form onSubmit={handleJoinByCode} className="space-y-3 pt-2">
                <input
                  type="text"
                  placeholder="ROOM CODE"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="w-full bg-slate-900 border border-slate-850 rounded-xl py-3 px-4 text-center text-sm font-bold tracking-widest text-amber-400 placeholder-slate-700 focus:outline-none focus:border-emerald-500/50 transition-colors"
                />

                {joinError && <p className="text-xs font-semibold text-red-400 text-center">{joinError}</p>}

                <button
                  type="submit"
                  className="w-full py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="h-4 w-4" /> Join Room
                </button>
              </form>
            </div>
            
            {/* MATCHING WARNING */}
            {!connected && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-[10px] text-red-400 leading-relaxed">
                  <strong>Connection Error:</strong> Socket client is currently offline. Please refresh or check your internet to enable matchmaking features.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayOnline;
