import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { Chessboard } from 'react-chessboard';
import { useChessGame } from '../hooks/useChessGame';
import { AuthContext } from '../context/AuthContext';
import API from '../services/api';
import { Bot, RefreshCw, Undo2, Copy, Play, ArrowLeft, ShieldAlert, BarChart2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const PlayAI = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState('Medium'); // Easy, Medium, Hard, Expert
  const [playerColor, setPlayerColor] = useState('w'); // 'w', 'b', 'random'
  const [gameColor, setGameColor] = useState('w'); // Actual play color ('w' or 'b')
  const [isPlaying, setIsPlaying] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [moveFeedback, setMoveFeedback] = useState('');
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
  
  const {
    game,
    fen,
    history,
    isGameOver,
    gameOverReason,
    winner,
    makeMove,
    undoMove,
    resetGame,
    setFenStateOnly
  } = useChessGame();

  const stockfishRef = useRef(null);

  // Initialize Stockfish worker
  const initStockfish = useCallback(() => {
    if (stockfishRef.current) {
      stockfishRef.current.terminate();
    }

    try {
      // Load Stockfish from CDN using Blob bypass to avoid CORS
      const blob = new Blob(
        [`importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');`],
        { type: 'application/javascript' }
      );
      const workerUrl = URL.createObjectURL(blob);
      stockfishRef.current = new Worker(workerUrl);
      
      stockfishRef.current.postMessage('uci');
      stockfishRef.current.postMessage('isready');
      console.log('Stockfish AI Worker Initialized');
    } catch (err) {
      console.error('Failed to initialize Stockfish Worker:', err);
      setMoveFeedback('Fallback AI active (worker loading failed).');
    }
  }, []);

  useEffect(() => {
    return () => {
      if (stockfishRef.current) {
        stockfishRef.current.terminate();
      }
    };
  }, []);

  // Make AI Move function
  const triggerAiMove = useCallback(() => {
    if (isGameOver || !stockfishRef.current) return;

    setAiThinking(true);
    setMoveFeedback('AI is thinking...');

    // Difficulty settings map to depth and limits
    let depth = 5;
    let movetime = 200;
    if (difficulty === 'Easy') {
      depth = 1;
      movetime = 50;
    } else if (difficulty === 'Medium') {
      depth = 5;
      movetime = 200;
    } else if (difficulty === 'Hard') {
      depth = 10;
      movetime = 500;
    } else if (difficulty === 'Expert') {
      depth = 15;
      movetime = 1200;
    }

    // Set position FEN and search params
    stockfishRef.current.postMessage(`position fen ${game.fen()}`);
    stockfishRef.current.postMessage(`go depth ${depth} movetime ${movetime}`);

    // Read worker response
    stockfishRef.current.onmessage = (event) => {
      const line = event.data;
      if (line.startsWith('bestmove')) {
        const parts = line.split(' ');
        const bestmove = parts[1]; // e.g. "e2e4" or "g8f6" or "e7e8q"
        
        if (bestmove && bestmove !== '(none)') {
          const from = bestmove.substring(0, 2);
          const to = bestmove.substring(2, 4);
          const promotion = bestmove.length > 4 ? bestmove.charAt(4) : undefined;
          
          // Make AI Move
          const moveRes = makeMove({ from, to, promotion });
          if (moveRes.success) {
            setMoveFeedback(`AI played ${moveRes.moveResult.san}`);
            
            // Check if game over
            if (moveRes.isOver) {
              saveGameRecord(moveRes.result, moveRes.termination);
            }
          }
        }
        setAiThinking(false);
      }
    };
  }, [game, difficulty, isGameOver, makeMove]);

  // If game color is Black ('b') and it's White's turn ('w'), make AI move
  useEffect(() => {
    if (isPlaying && !isGameOver && game.turn() !== gameColor && !aiThinking) {
      // Delay slightly for natural feel
      const timer = setTimeout(() => {
        triggerAiMove();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, gameColor, fen, isGameOver, aiThinking, triggerAiMove, game]);

  const saveGameRecord = async (resultVal, terminationVal) => {
    try {
      // Log game results to backend database for the history
      const opponent = `Stockfish AI (${difficulty})`;
      await API.post('/game/create', {
        whitePlayer: gameColor === 'w' ? (user?.id || user?._id || 'Guest') : opponent,
        blackPlayer: gameColor === 'b' ? (user?.id || user?._id || 'Guest') : opponent,
        PGN: game.pgn(),
        FEN: game.fen(),
        moves: history,
        result: resultVal === 'draw' ? 'draw' : (resultVal === gameColor ? (gameColor === 'w' ? 'white' : 'black') : (gameColor === 'w' ? 'black' : 'white')),
        termination: terminationVal,
        winner: resultVal === 'draw' ? 'draw' : (resultVal === gameColor ? (user?.id || user?._id) : null),
        opening: 'VS Stockfish Game',
        timeControl: 'Practice vs AI'
      });
      console.log('AI game successfully saved to database');
    } catch (err) {
      console.error('Failed to log AI game:', err);
    }
  };

  const handleStartGame = () => {
    let chosenColor = playerColor;
    if (playerColor === 'random') {
      chosenColor = Math.random() > 0.5 ? 'w' : 'b';
    }
    
    setGameColor(chosenColor);
    resetGame();
    initStockfish();
    setIsPlaying(true);
    setMoveFeedback(chosenColor === 'w' ? 'Your turn to move.' : 'AI thinking...');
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
    if (!isPlaying || isGameOver || aiThinking) return;
    if (game.turn() !== gameColor) return;

    const piece = game.get(square);
    const isMyPiece = piece && piece.color === gameColor;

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

        const moveRes = makeMove({ from: selectedSquare, to: square, promotion });
        if (moveRes.success) {
          setMoveFeedback(`You played ${moveRes.moveResult.san}`);
          if (moveRes.isOver) {
            saveGameRecord(moveRes.result, moveRes.termination);
          }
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
    if (!isPlaying || isGameOver || aiThinking) return false;
    if (game.turn() !== gameColor) return false;

    // Check if move is legal
    const piece = game.get(sourceSquare);
    const isPawn = piece && piece.type === 'p';
    const isPromotionRow = (piece && piece.color === 'w' && targetSquare[1] === '8') ||
                           (piece && piece.color === 'b' && targetSquare[1] === '1');
    
    let moveObj = { from: sourceSquare, to: targetSquare };
    if (isPawn && isPromotionRow) {
      moveObj.promotion = 'q'; // auto-promote to Queen for easy touch interface
    }

    const moveRes = makeMove(moveObj);
    if (moveRes.success) {
      setMoveFeedback(`You played ${moveRes.moveResult.san}`);
      if (moveRes.isOver) {
        saveGameRecord(moveRes.result, moveRes.termination);
      }
      setSelectedSquare('');
      setOptionSquares({});
      return true;
    }
    setSelectedSquare('');
    setOptionSquares({});
    return false;
  };

  const handleUndo = () => {
    if (!isPlaying || isGameOver) return;
    // Undo player move + AI move (so 2 undos total)
    if (game.turn() === gameColor) {
      undoMove();
      undoMove();
      setMoveFeedback('Undone moves. Your turn.');
    }
  };

  const handleReset = () => {
    resetGame();
    setMoveFeedback(gameColor === 'w' ? 'Board reset. Your turn.' : 'AI thinking...');
    if (gameColor === 'b') {
      triggerAiMove();
    }
  };

  const copyFen = () => {
    navigator.clipboard.writeText(game.fen());
    setMoveFeedback('FEN copied to clipboard!');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* HEADER ROW */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-850 transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold">Practice vs Stockfish AI</h2>
            <p className="text-xs text-slate-400">Play locally in your browser. Moves are validated instantly.</p>
          </div>
        </div>

        {/* Board Theme Selector */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 p-1.5 rounded-xl">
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

      {!isPlaying ? (
        /* SETUP PAGE */
        <div className="max-w-md mx-auto glass p-8 rounded-2xl border border-slate-800 space-y-6 shadow-2xl">
          <div className="text-center space-y-1">
            <h3 className="text-lg font-bold">Configure Match</h3>
            <p className="text-xs text-slate-400 font-sans">Set difficulty and select your color to start.</p>
          </div>

          <div className="space-y-4">
            
            {/* Difficulty selectors */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Difficulty</label>
              <div className="grid grid-cols-2 gap-2">
                {['Easy', 'Medium', 'Hard', 'Expert'].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all ${
                      difficulty === lvl
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                        : 'bg-slate-900/60 border-slate-850 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Color selectors */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Play As</label>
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

            <button
              onClick={handleStartGame}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm transition-all duration-200 shadow-lg hover:shadow-emerald-500/10 flex items-center justify-center gap-2"
            >
              <Play className="h-4 w-4 fill-slate-950" /> Start Game
            </button>
          </div>
        </div>
      ) : (
        /* GAME BOARD INTERFACE */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* COLUMN 1: BOARD */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* AI Opponent header bar */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${aiThinking ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400 animate-pulse' : 'bg-slate-800 border border-slate-700 text-slate-300'}`}>
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold">Stockfish AI ({difficulty})</h4>
                  <p className="text-[10px] text-slate-500">{aiThinking ? 'Thinking...' : 'Idle'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] bg-slate-850 border border-slate-800 text-slate-400 font-bold uppercase">
                  AI Level
                </span>
              </div>
            </div>

            {/* Chess Board Container */}
            <div className="flex justify-center items-center bg-slate-900/30 rounded-2xl border border-slate-850 p-4 md:p-8 aspect-square relative max-w-[500px] mx-auto">
              <Chessboard
                position={fen}
                onPieceDrop={handlePieceDrop}
                onSquareClick={onSquareClick}
                customSquareStyles={optionSquares}
                boardOrientation={gameColor === 'w' ? 'white' : 'black'}
                customBoardStyle={{
                  borderRadius: '12px',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
                }}
                customDarkSquareStyle={{ backgroundColor: themeColors.dark }}
                customLightSquareStyle={{ backgroundColor: themeColors.light }}
              />

              {/* Game Over Overlay */}
              {isGameOver && (
                <div className="absolute inset-0 bg-black/75 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-6 text-center space-y-4 z-40">
                  <div className="p-3 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 glow-emerald">
                    <Bot className="h-10 w-10" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold">Game Over</h3>
                    <p className="text-xs text-slate-400 uppercase tracking-widest font-bold">
                      Result: {winner === 'draw' ? 'Draw' : `${winner} wins`}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Ended by {gameOverReason}</p>
                  </div>
                  <div className="flex flex-col gap-2 w-full">
                    <button
                      onClick={() => navigate('/analysis', {
                        state: {
                          pgn: game.pgn(),
                          moves: history,
                          opening: 'VS Stockfish AI',
                          whitePlayer: { username: gameColor === 'w' ? (user?.username || 'Guest') : `Stockfish (${difficulty})`, elo: gameColor === 'w' ? (user?.elo || 400) : 3000, avatar: '' },
                          blackPlayer: { username: gameColor === 'b' ? (user?.username || 'Guest') : `Stockfish (${difficulty})`, elo: gameColor === 'b' ? (user?.elo || 400) : 3000, avatar: '' },
                          result: winner,
                          termination: gameOverReason,
                          timeControl: 'Practice vs AI'
                        }
                      })}
                      className="w-full px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold rounded-xl text-xs hover:bg-emerald-500/20 transition-colors flex items-center justify-center gap-2"
                    >
                      <BarChart2 className="h-4 w-4" /> Analyze Game
                    </button>
                    <div className="flex gap-2">
                      <button
                        onClick={handleReset}
                        className="flex-1 px-5 py-2.5 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-emerald-400 transition-colors"
                      >
                        Rematch
                      </button>
                      <button
                        onClick={() => setIsPlaying(false)}
                        className="flex-1 px-5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs hover:bg-slate-800 transition-colors"
                      >
                        Configure
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Player footer bar */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.username || 'Guest'}`}
                  alt="avatar"
                  className="h-8 w-8 rounded bg-slate-800 border border-slate-700"
                />
                <div>
                  <h4 className="text-xs font-bold">{user?.username || 'Guest Player'}</h4>
                  <p className="text-[10px] text-slate-500">ELO {user?.elo || 1200}</p>
                </div>
              </div>
            </div>
          </div>

          {/* COLUMN 2: PANELS & LOGS */}
          <div className="space-y-6">
            
            {/* GAME CONTROL ACTIONS */}
            <div className="glass p-5 rounded-xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-850 pb-2">
                Practice Tools
              </h4>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleUndo}
                  disabled={history.length < 2 || aiThinking}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-slate-900 border border-slate-850 text-xs font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  <Undo2 className="h-4 w-4" /> Undo Move
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-slate-900 border border-slate-850 text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  <RefreshCw className="h-4 w-4" /> Restart
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={copyFen}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-slate-900 border border-slate-850 text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
                >
                  <Copy className="h-4 w-4" /> Copy FEN
                </button>
                <button
                  onClick={() => setIsPlaying(false)}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  Change Mode
                </button>
              </div>

              {moveFeedback && (
                <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-lg text-center text-xs font-semibold text-emerald-400 animate-pulse">
                  {moveFeedback}
                </div>
              )}
            </div>

            {/* MOVE HISTORY BOX */}
            <div className="glass p-5 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-850 pb-2">
                Move Log
              </h4>

              <div className="h-48 overflow-y-auto pr-1 text-xs space-y-1.5 font-mono">
                {history.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No moves played yet.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                    {history.reduce((acc, move, index) => {
                      if (index % 2 === 0) {
                        acc.push({ white: move.san, black: '' });
                      } else {
                        acc[acc.length - 1].black = move.san;
                      }
                      return acc;
                    }, []).map((row, idx) => (
                      <React.Fragment key={idx}>
                        <div className="flex gap-2 text-slate-400">
                          <span className="text-slate-600 w-6 text-right">{idx + 1}.</span>
                          <span className="text-slate-200">{row.white}</span>
                        </div>
                        <div className="text-slate-350 pl-2">
                          {row.black || <span className="text-slate-600 font-sans">Thinking...</span>}
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayAI;
