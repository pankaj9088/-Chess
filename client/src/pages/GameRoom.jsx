import React, { useContext, useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { Chessboard } from 'react-chessboard';
import { useChessGame } from '../hooks/useChessGame';
import {
  Swords,
  Users,
  Send,
  Flag,
  Handshake,
  ArrowLeft,
  Crown,
  Wifi,
  WifiOff,
  UserCheck,
  Award,
  BarChart2
} from 'lucide-react';

const GameRoom = () => {
  const { roomCode } = useParams();
  const { user } = useContext(AuthContext);
  const { socket, connected } = useContext(SocketContext);

  const [room, setRoom] = useState(null);
  const [myColor, setMyColor] = useState(null); // 'white', 'black', or 'spectator'
  const [ready, setReady] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [boardTheme, setBoardTheme] = useState(() => localStorage.getItem('boardTheme') || 'green');
  const [selectedSquare, setSelectedSquare] = useState('');
  const [optionSquares, setOptionSquares] = useState({});
  
  const getThemeColors = () => {
    switch (boardTheme) {
      case 'wood':
        return { dark: '#b58863', light: '#f0d9b5' };
      case 'blue':
        return { dark: '#4b7399', light: '#eae9d2' };
      case 'dark':
        return { dark: '#334155', light: '#94a3b8' };
      case 'green':
      default:
        return { dark: '#769656', light: '#eeeed2' };
    }
  };

  const themeColors = getThemeColors();

  const handleThemeChange = (theme) => {
    setBoardTheme(theme);
    localStorage.setItem('boardTheme', theme);
  };
  
  // Timer States
  const [whiteTime, setWhiteTime] = useState(600);
  const [blackTime, setBlackTime] = useState(600);
  const clockInterval = useRef(null);

  // Draw Offer State
  const [drawOfferedBy, setDrawOfferedBy] = useState(null); // 'white', 'black', or null
  const [infoMessage, setInfoMessage] = useState('');

  const navigate = useNavigate();

  const {
    game,
    fen,
    history,
    isGameOver,
    gameOverReason,
    winner,
    makeMove,
    resetGame,
    loadPgn,
    setFenStateOnly
  } = useChessGame();

  // 1. Join Room on Mount
  useEffect(() => {
    if (socket && connected) {
      // Connect to the room
      socket.emit('joinRoom', {
        roomCode,
        userId: user?.id || user?._id || `guest_${Math.random().toString(36).substring(2, 6)}`,
        username: user?.username || 'Guest Player',
        elo: user?.elo || 1200
      });

      // Socket Listeners
      const handleRoomUpdated = (updatedRoom) => {
        setRoom(updatedRoom);
        setChatMessages(updatedRoom.chat || []);
        
        // Determine player color
        const myUserId = user?.id || user?._id;
        if (updatedRoom.whitePlayer.userId === myUserId) {
          setMyColor('white');
          setReady(updatedRoom.whitePlayer.isReady);
        } else if (updatedRoom.blackPlayer.userId === myUserId) {
          setMyColor('black');
          setReady(updatedRoom.blackPlayer.isReady);
        } else {
          setMyColor('spectator');
        }

        // Sync chessboard
        if (updatedRoom.moves.length > 0) {
          // Re-load board from PGN or latest state
          resetGame(updatedRoom.boardState);
        } else {
          resetGame(updatedRoom.boardState);
        }

        // Sync timers
        setWhiteTime(updatedRoom.whitePlayer.timeLeft);
        setBlackTime(updatedRoom.blackPlayer.timeLeft);
      };

      const handleGameStarted = (startedRoom) => {
        setInfoMessage('Game started! Good luck.');
        handleRoomUpdated(startedRoom);
      };

      const handleMoveMade = (data) => {
        const { room: updatedRoom, move } = data;
        
        // Optimistic check: if FEN matches, client already made the move. Otherwise, execute.
        if (game.fen() !== updatedRoom.boardState) {
          makeMove(move);
        }
        
        // Update room state & clocks
        setRoom(updatedRoom);
        setWhiteTime(updatedRoom.whitePlayer.timeLeft);
        setBlackTime(updatedRoom.blackPlayer.timeLeft);
      };

      const handleGameOver = (data) => {
        const { winner: winColor, termination, room: updatedRoom } = data;
        setRoom(updatedRoom);
        // Force sync FEN
        setFenStateOnly(updatedRoom.boardState);
        setInfoMessage(`Game Over! ${winColor === 'draw' ? 'Draw' : `${winColor} wins`} by ${termination}`);
      };

      const handleDrawOffered = (data) => {
        setDrawOfferedBy(data.offeredBy);
      };

      const handleDrawDeclined = () => {
        setInfoMessage('Draw offer declined.');
        setDrawOfferedBy(null);
        setTimeout(() => setInfoMessage(''), 3000);
      };

      const handleChatMessage = (msg) => {
        setChatMessages((prev) => [...prev, msg]);
      };

      socket.on('roomUpdated', handleRoomUpdated);
      socket.on('gameStarted', handleGameStarted);
      socket.on('moveMade', handleMoveMade);
      socket.on('gameOver', handleGameOver);
      socket.on('drawOffered', handleDrawOffered);
      socket.on('drawDeclined', handleDrawDeclined);
      socket.on('chatMessage', handleChatMessage);

      return () => {
        socket.off('roomUpdated', handleRoomUpdated);
        socket.off('gameStarted', handleGameStarted);
        socket.off('moveMade', handleMoveMade);
        socket.off('gameOver', handleGameOver);
        socket.off('drawOffered', handleDrawOffered);
        socket.off('drawDeclined', handleDrawDeclined);
        socket.off('chatMessage', handleChatMessage);
      };
    }
  }, [socket, connected, roomCode, user, makeMove, resetGame, setFenStateOnly]);

  // 2. Local Chess Clock ticking effect
  useEffect(() => {
    if (room && room.gameStatus === 'playing') {
      const activeTurn = room.currentTurn; // 'w' or 'b'
      const lastMoveTime = new Date(room.lastMoveTime);

      clockInterval.current = setInterval(() => {
        const now = new Date();
        const elapsed = (now - lastMoveTime) / 1000;

        if (activeTurn === 'w') {
          setWhiteTime(Math.max(0, room.whitePlayer.timeLeft - elapsed));
        } else {
          setBlackTime(Math.max(0, room.blackPlayer.timeLeft - elapsed));
        }
      }, 200);
    } else {
      if (clockInterval.current) {
        clearInterval(clockInterval.current);
      }
    }

    return () => {
      if (clockInterval.current) {
        clearInterval(clockInterval.current);
      }
    };
  }, [room]);

  // 3. User Actions
  const handleToggleReady = () => {
    if (!socket || myColor === 'spectator') return;
    socket.emit('playerReady');
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !socket) return;
    socket.emit('chatMessage', chatInput);
    setChatInput('');
  };

  const getMoveOptions = (square) => {
    const moves = game.moves({
      square: square,
      verbose: true
    });
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const newSquares = {};
    moves.forEach((move) => {
      const hasPiece = game.get(move.to);
      newSquares[move.to] = {
        background: hasPiece
          ? 'radial-gradient(circle, transparent 55%, rgba(16, 185, 129, 0.4) 55%)'
          : 'radial-gradient(circle, rgba(16, 185, 129, 0.45) 22%, transparent 22%)',
        borderRadius: '50%',
        cursor: 'pointer'
      };
    });
    newSquares[square] = {
      background: 'rgba(251, 191, 36, 0.3)',
    };
    setOptionSquares(newSquares);
    return true;
  };

  const onSquareClick = (square) => {
    if (room?.gameStatus !== 'playing' || myColor === 'spectator') return;

    const expectedTurn = room.currentTurn;
    const playerExpectedTurn = myColor === 'white' ? 'w' : 'b';
    if (expectedTurn !== playerExpectedTurn) return;

    const piece = game.get(square);
    const isMyPiece = piece && piece.color === playerExpectedTurn;

    if (!selectedSquare) {
      if (isMyPiece) {
        setSelectedSquare(square);
        getMoveOptions(square);
      }
    } else {
      const moves = game.moves({
        square: selectedSquare,
        verbose: true
      });
      const foundMove = moves.find((m) => m.to === square);

      if (foundMove) {
        const isPawn = game.get(selectedSquare)?.type === 'p';
        const isPromotionRow = (game.get(selectedSquare)?.color === 'w' && square[1] === '8') ||
                               (game.get(selectedSquare)?.color === 'b' && square[1] === '1');
        
        let promotion = undefined;
        if (isPawn && isPromotionRow) {
          promotion = 'q';
        }

        try {
          const move = game.move({ from: selectedSquare, to: square, promotion });
          if (move) {
            setFenStateOnly(game.fen());
            socket.emit('movePiece', {
              from: selectedSquare,
              to: square,
              promotion,
              fen: game.fen(),
              pgn: game.pgn(),
              san: move.san
            });
          }
        } catch (err) {
          console.warn(err);
        }
        
        setSelectedSquare('');
        setOptionSquares({});
      } else {
        if (isMyPiece) {
          setSelectedSquare(square);
          getMoveOptions(square);
        } else {
          setSelectedSquare('');
          setOptionSquares({});
        }
      }
    }
  };

  const handlePieceDrop = (sourceSquare, targetSquare) => {
    if (!socket || myColor === 'spectator' || room?.gameStatus !== 'playing') return false;
    
    // Check if it is my turn
    const expectedTurn = room.currentTurn; // 'w' or 'b'
    const playerExpectedTurn = myColor === 'white' ? 'w' : 'b';
    if (expectedTurn !== playerExpectedTurn) return false;

    // Check if pawn promotion
    const piece = game.get(sourceSquare);
    const isPawn = piece && piece.type === 'p';
    const isPromotionRow = (piece && piece.color === 'w' && targetSquare[1] === '8') ||
                           (piece && piece.color === 'b' && targetSquare[1] === '1');
    
    let promotion = undefined;
    if (isPawn && isPromotionRow) {
      promotion = 'q'; // Default auto-promote to queen
    }

    // Try verifying locally
    try {
      const move = game.move({ from: sourceSquare, to: targetSquare, promotion });
      if (move) {
        // Optimistic FEN update
        setFenStateOnly(game.fen());

        // Emit move to socket
        socket.emit('movePiece', {
          from: sourceSquare,
          to: targetSquare,
          promotion,
          fen: game.fen(),
          pgn: game.pgn(),
          san: move.san
        });
        
        setSelectedSquare('');
        setOptionSquares({});
        return true;
      }
    } catch (err) {
      setSelectedSquare('');
      setOptionSquares({});
      return false;
    }
    setSelectedSquare('');
    setOptionSquares({});
    return false;
  };

  const handleOfferDraw = () => {
    if (!socket || myColor === 'spectator') return;
    socket.emit('drawOffer');
    setInfoMessage('Draw offer sent to opponent.');
  };

  const handleDrawResponse = (accepted) => {
    if (!socket) return;
    socket.emit('drawResponse', { accepted });
    setDrawOfferedBy(null);
  };

  const handleResign = () => {
    if (!socket || myColor === 'spectator') return;
    if (window.confirm('Are you sure you want to resign?')) {
      socket.emit('resign');
    }
  };

  const handleLeaveRoom = () => {
    if (socket) {
      socket.emit('leaveRoom');
    }
    navigate('/dashboard');
  };

  // Helper format clock
  const formatTime = (timeInSeconds) => {
    const min = Math.floor(timeInSeconds / 60);
    const sec = Math.floor(timeInSeconds % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  if (!room) {
    return (
      <div className="flex items-center justify-center min-h-[500px] text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin glow-emerald" />
          <p className="text-xs font-semibold">Connecting to Game Room {roomCode}...</p>
        </div>
      </div>
    );
  }

  // Determine opponent and player structures based on color
  const isWhite = myColor === 'white';
  const myData = isWhite ? room.whitePlayer : room.blackPlayer;
  const oppData = isWhite ? room.blackPlayer : room.whitePlayer;

  // Active status color helper
  const opponentOnline = oppData && oppData.isOnline;
  const opponentReady = oppData && oppData.isReady;

  // Helper to find the checkmated/losing King square
  const getLosingKingSquare = () => {
    if (room.gameStatus === 'finished' && room.termination === 'checkmate') {
      const losingColor = room.winner === 'white' ? 'b' : 'w';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const sq = `${String.fromCharCode(97 + c)}${r + 1}`;
          const piece = game.get(sq);
          if (piece && piece.type === 'k' && piece.color === losingColor) {
            return sq;
          }
        }
      }
    }
    return null;
  };

  const losingKingSq = getLosingKingSquare();

  // Combine option highlights with checkmate highlights
  const customSquareHighlights = {
    ...optionSquares,
    ...(losingKingSq ? {
      [losingKingSq]: {
        background: 'radial-gradient(circle, rgba(239, 68, 68, 0.9) 45%, transparent 45%)',
        border: '3px solid rgb(239, 68, 68)',
        borderRadius: '50%',
        boxShadow: '0 0 20px rgb(239, 68, 68)'
      }
    } : {})
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={handleLeaveRoom} className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              Game Room: <span className="text-amber-400 font-mono tracking-wider">{roomCode}</span>
            </h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Mode: Private Challenge ({room.timeControl})
            </p>
          </div>
        </div>

        {infoMessage && (
          <div className="px-3.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 font-semibold animate-pulse">
            {infoMessage}
          </div>
        )}

        {/* Board Theme Selector */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 p-1.5 rounded-xl self-end">
          <span className="text-[10px] text-slate-400 font-bold uppercase px-2">Theme:</span>
          {['green', 'wood', 'blue', 'dark'].map((t) => (
            <button
              key={t}
              onClick={() => handleThemeChange(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                boardTheme === t
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* TWO COLUMN BOARD & CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* COLUMN 1: BOARD PLAYERS */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* OPPONENT PLAYER CARD */}
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={oppData.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${oppData.username}`}
                alt="avatar"
                className="h-9 w-9 rounded border border-slate-700 bg-slate-800"
              />
              <div>
                <h4 className="text-xs font-bold flex items-center gap-1.5">
                  {oppData.username}
                  {opponentOnline ? (
                    <Wifi className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <WifiOff className="h-3 w-3 text-red-400" />
                  )}
                </h4>
                <p className="text-[10px] text-slate-500">ELO {oppData.elo || 1200}</p>
              </div>
            </div>

            {/* Clocks & Ready Status */}
            <div className="flex items-center gap-3">
              {room.gameStatus === 'waiting' && (
                <span className={`text-[10px] px-2.5 py-1 rounded font-bold uppercase tracking-wider ${
                  opponentReady ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-slate-850 text-slate-500'
                }`}>
                  {opponentReady ? 'Ready' : 'Waiting...'}
                </span>
              )}
              {room.gameStatus === 'playing' && (
                <div className={`px-4 py-2 rounded-xl text-lg font-mono font-bold border transition-colors ${
                  room.currentTurn === (myColor === 'white' ? 'b' : 'w')
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse glow-gold'
                    : 'bg-slate-900 border-slate-850 text-slate-400'
                }`}>
                  {myColor === 'white' ? formatTime(blackTime) : formatTime(whiteTime)}
                </div>
              )}
            </div>
          </div>

          {/* CHESSBOARD */}
          <div className="flex justify-center items-center bg-slate-900/30 rounded-2xl border border-slate-850 p-4 md:p-8 aspect-square relative max-w-[500px] mx-auto">
            <Chessboard
              position={fen}
              onPieceDrop={handlePieceDrop}
              onSquareClick={onSquareClick}
              customSquareStyles={customSquareHighlights}
              boardOrientation={myColor === 'black' ? 'black' : 'white'}
              customBoardStyle={{
                borderRadius: '12px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
              }}
              customDarkSquareStyle={{ backgroundColor: themeColors.dark }}
              customLightSquareStyle={{ backgroundColor: themeColors.light }}
              arePiecesDraggable={room.gameStatus === 'playing'}
            />

            {/* DRAW OFFER POPUP MODAL */}
            {drawOfferedBy && drawOfferedBy !== myColor && (
              <div className="absolute inset-0 bg-black/85 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-4 z-40">
                <Handshake className="h-12 w-12 text-emerald-400 animate-bounce" />
                <div>
                  <h3 className="text-lg font-bold">Draw Offered</h3>
                  <p className="text-xs text-slate-400">Opponent is offering a draw. Do you accept?</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDrawResponse(true)}
                    className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDrawResponse(false)}
                    className="px-5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 font-bold text-xs hover:bg-slate-850"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {/* GAME OVER / VICTORY MODAL POPUP */}
            {room.gameStatus === 'finished' && (
              <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center z-40 overflow-hidden border border-slate-800">
                
                {/* Confetti Glow Background */}
                <div className="absolute w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl -z-10 animate-pulse" />

                {/* Animated Title */}
                <motion.div
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', damping: 10, stiffness: 100 }}
                  className="space-y-1"
                >
                  <Crown className="h-12 w-12 text-amber-400 mx-auto animate-bounce" />
                  <h3 className="text-2xl font-black tracking-tight text-white uppercase mt-2">
                    {room.winner === 'draw' ? 'Stalemate / Draw' : 'Checkmate!'}
                  </h3>
                </motion.div>

                {/* Winner display */}
                <div className="mt-4 p-4 rounded-xl bg-slate-900/60 border border-slate-850 w-full max-w-[280px] space-y-2">
                  <div className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Match Result</div>
                  <div className="text-sm font-bold text-slate-200">
                    {room.winner === 'draw' 
                      ? 'The game ended in a draw' 
                      : `${room.winner === 'white' ? room.whitePlayer.username : room.blackPlayer.username} Won!`
                    }
                  </div>
                  <div className="text-[11px] text-slate-400 leading-none">
                    Ended by {room.termination}
                  </div>

                  {/* ELO adjustment pills */}
                  <div className="flex justify-center gap-3 pt-2 text-xs font-mono font-bold">
                    {room.winner === 'white' && (
                      <>
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">White: +8 ELO</span>
                        <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">Black: −8 ELO</span>
                      </>
                    )}
                    {room.winner === 'black' && (
                      <>
                        <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">White: −8 ELO</span>
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Black: +8 ELO</span>
                      </>
                    )}
                    {room.winner === 'draw' && (
                      <span className="text-slate-400 bg-slate-500/10 px-3 py-0.5 rounded border border-slate-500/20">No ELO change (0)</span>
                    )}
                  </div>
                </div>

                {/* Victory buttons */}
                <div className="flex flex-col gap-2 w-full max-w-[220px] mt-6">
                  <button
                    onClick={() => navigate('/analysis', {
                      state: {
                        pgn: room.pgn || '',
                        moves: room.moves || [],
                        opening: room.opening || 'Standard Opening',
                        whitePlayer: room.whitePlayer,
                        blackPlayer: room.blackPlayer,
                        result: room.winner,
                        termination: room.termination,
                        timeControl: room.timeControl
                      }
                    })}
                    className="w-full py-2.5 bg-emerald-500 text-slate-950 font-black text-xs rounded-xl hover:bg-emerald-400 transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10"
                  >
                    <BarChart2 className="h-4 w-4" /> Review Game / Analysis
                  </button>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={handleToggleReady}
                      className="flex-1 py-2 bg-slate-900 border border-slate-800 text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-850 transition-colors"
                    >
                      Play Again
                    </button>
                    <button
                      onClick={handleLeaveRoom}
                      className="flex-1 py-2 bg-slate-900 border border-slate-800 text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-850 transition-colors"
                    >
                      New Match
                    </button>
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* MY PLAYER CARD */}
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={myData?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${myData?.username || 'Guest'}`}
                alt="avatar"
                className="h-9 w-9 rounded border border-slate-700 bg-slate-800"
              />
              <div>
                <h4 className="text-xs font-bold flex items-center gap-1">
                  {myData?.username || 'Guest Player'}
                  <span className="text-[10px] text-slate-500 bg-slate-850 px-1.5 py-0.5 rounded font-mono">YOU ({myColor})</span>
                </h4>
                <p className="text-[10px] text-slate-500">ELO {myData?.elo || 1200}</p>
              </div>
            </div>

            {/* Clock Countdown */}
            <div className="flex items-center gap-3">
              {room.gameStatus === 'waiting' && myColor !== 'spectator' && (
                <button
                  onClick={handleToggleReady}
                  className={`text-xs px-4 py-2 rounded-xl font-bold uppercase tracking-wider transition-all ${
                    ready
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {ready ? 'Unready' : 'Ready to Play'}
                </button>
              )}
              {room.gameStatus === 'playing' && (
                <div className={`px-4 py-2 rounded-xl text-lg font-mono font-bold border transition-colors ${
                  room.currentTurn === (myColor === 'white' ? 'w' : 'b')
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 animate-pulse glow-emerald'
                    : 'bg-slate-900 border-slate-850 text-slate-400'
                }`}>
                  {myColor === 'white' ? formatTime(whiteTime) : formatTime(blackTime)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUMN 2: REAL-TIME CHAT & SPECTATOR LIST */}
        <div className="space-y-6">
          
          {/* GAME CONTROLS (IF GAME IS PLAYING) */}
          {room.gameStatus === 'playing' && myColor !== 'spectator' && (
            <div className="glass p-5 rounded-xl border border-slate-800 flex gap-3">
              <button
                onClick={handleOfferDraw}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-slate-900 border border-slate-850 text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                <Handshake className="h-4 w-4" /> Offer Draw
              </button>
              <button
                onClick={handleResign}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <Flag className="h-4 w-4" /> Resign
              </button>
            </div>
          )}

          {/* LIVE CHAT BOX */}
          <div className="glass p-5 rounded-xl border border-slate-800 flex flex-col h-80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-850 pb-2 mb-3">
              Live Room Chat
            </h4>

            {/* Messages box */}
            <div className="flex-1 overflow-y-auto pr-1 text-xs space-y-2 mb-3">
              {chatMessages.length === 0 ? (
                <p className="text-slate-500 text-center py-12">No chat messages yet.</p>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg leading-relaxed ${
                      msg.sender === 'System'
                        ? 'bg-slate-900/60 text-amber-500 border border-slate-850'
                        : msg.sender === user?.username
                        ? 'bg-emerald-500/5 text-slate-100 border border-emerald-500/10'
                        : 'bg-slate-900/40 text-slate-300'
                    }`}
                  >
                    <span className="font-bold text-[10px] text-slate-400 block mb-0.5">{msg.sender}</span>
                    <p className="font-sans break-all">{msg.message}</p>
                  </div>
                ))
              )}
            </div>

            {/* Input box */}
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                placeholder="Type a message..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-850 rounded-lg py-2 px-3 text-xs focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="p-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          {/* SPECTATORS PANEL */}
          <div className="glass p-5 rounded-xl border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-850 pb-2">
              Spectators ({room.spectators?.length || 0})
            </h4>
            
            <div className="flex flex-wrap gap-2">
              {room.spectators?.length === 0 ? (
                <p className="text-xs text-slate-500">No active spectators.</p>
              ) : (
                room.spectators?.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-850 text-[10px] font-semibold text-slate-400"
                  >
                    {s.username}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameRoom;
