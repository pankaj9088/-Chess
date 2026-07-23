import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { motion, AnimatePresence } from 'framer-motion';
import { playSound } from '../services/sound';
import {
  Trophy,
  Lightbulb,
  RotateCcw,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Crown,
  ChevronRight,
  Target
} from 'lucide-react';

const PUZZLES = [
  {
    id: 1,
    title: 'Back Rank Mate',
    description: 'White to move. The black king is trapped on the back rank. Deliver checkmate!',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: 'd1d8',  // Rd8#
    sanSolution: 'Rd8#',
    hint: 'Your rook has a clear line to the back rank.',
    category: 'Checkmate',
    difficulty: 'Easy'
  },
  {
    id: 2,
    title: 'Fork Attack',
    description: 'White to move. A knight can fork the king and queen in one move!',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: 'f3g5',  // Ng5 - attacks e6 and f7
    sanSolution: 'Ng5',
    hint: 'Move your knight to f7 to attack the king and fork pieces.',
    category: 'Fork',
    difficulty: 'Medium'
  },
  {
    id: 3,
    title: 'Queen Sacrifice',
    description: 'White to move. A queen sacrifice leads to forced checkmate in 2!',
    fen: '5rk1/pp4pp/4p3/3pP3/2pP4/2P3qP/PP1Q2P1/5RK1 w - - 0 1',
    solution: 'd2g5',  // Qxg5
    sanSolution: 'Qxg5',
    hint: 'Your queen can move to g5 to sacrifice and capture the opponent\'s queen.',
    category: 'Sacrifice',
    difficulty: 'Hard'
  },
  {
    id: 4,
    title: 'Pin and Win',
    description: 'White to move. Pin the knight to the king and win material.',
    fen: 'r2qkb1r/ppp2ppp/2n1bn2/3pp3/2B1P3/3P1N2/PPP2PPP/RNBQR1K1 w kq - 2 8',
    solution: 'c4f7', // Bxf7+
    sanSolution: 'Bxf7+',
    hint: 'Your light-squared bishop can strike on f7.',
    category: 'Pin',
    difficulty: 'Medium'
  },
  {
    id: 5,
    title: 'Smothered Mate',
    description: 'White to move. The classic smothered mate — knight delivers mate to a trapped king!',
    fen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - - 0 1',
    solution: 'h6f7', // Nf7#
    sanSolution: 'Nf7#',
    hint: 'Your knight on h6 can jump to f7.',
    category: 'Checkmate',
    difficulty: 'Hard'
  },
  {
    id: 6,
    title: 'Skewer Attack',
    description: 'White to move. Skewer the king to win the queen behind it!',
    fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1',
    solution: 'a1a8', // Ra8+
    sanSolution: 'Ra8+',
    hint: 'Attack the king along the file so the queen becomes exposed.',
    category: 'Skewer',
    difficulty: 'Easy'
  }
];

const PuzzlePage = () => {
  const [selectedPuzzleIdx, setSelectedPuzzleIdx] = useState(0);
  const [solvedState, setSolvedState] = useState(() => {
    const saved = localStorage.getItem('solvedPuzzles');
    return saved ? JSON.parse(saved) : {};
  });

  const puzzle = useMemo(() => PUZZLES[selectedPuzzleIdx], [selectedPuzzleIdx]);

  const [game, setGame] = useState(new Chess(puzzle.fen));
  const [status, setStatus] = useState('idle'); // idle | correct | wrong | solved
  const [wrongSquares, setWrongSquares] = useState({});
  const [showHint, setShowHint] = useState(false);
  const [lastMove, setLastMove] = useState(null);
  const [boardTheme, setBoardTheme] = useState(() => localStorage.getItem('boardTheme') || 'green');
  const [selectedSquare, setSelectedSquare] = useState('');
  const [optionSquares, setOptionSquares] = useState({});

  const navigate = useNavigate();

  // Reset puzzle when selecting a different one
  useEffect(() => {
    setGame(new Chess(puzzle.fen));
    setStatus(solvedState[puzzle.id] ? 'solved' : 'idle');
    setWrongSquares({});
    setShowHint(false);
    setLastMove(null);
    setSelectedSquare('');
    setOptionSquares({});
  }, [puzzle, solvedState]);

  const resetPuzzle = () => {
    setGame(new Chess(puzzle.fen));
    setStatus(solvedState[puzzle.id] ? 'solved' : 'idle');
    setWrongSquares({});
    setShowHint(false);
    setLastMove(null);
    setSelectedSquare('');
    setOptionSquares({});
    playSound('move');
  };

  const getMoveOptions = (square) => {
    // Only allow selecting White pieces in puzzles
    const piece = game.get(square);
    if (!piece || piece.color !== 'w') return false;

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
    if (status === 'solved' || status === 'correct') return;

    const piece = game.get(square);
    const isMyPiece = piece && piece.color === 'w';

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
        const isPromotionRow = (game.get(selectedSquare)?.color === 'w' && square[1] === '8');
        
        let promotion = undefined;
        if (isPawn && isPromotionRow) {
          promotion = 'q';
        }

        const playedUCI = selectedSquare + square;
        const correctUCI = puzzle.solution;

        const gameCopy = new Chess(game.fen());
        try {
          const move = gameCopy.move({ from: selectedSquare, to: square, promotion });
          if (move) {
            setGame(gameCopy);
            setLastMove({ from: selectedSquare, to: square });

            if (playedUCI === correctUCI) {
              setStatus('solved');
              setWrongSquares({});
              playSound('checkmate');

              const updated = { ...solvedState, [puzzle.id]: true };
              setSolvedState(updated);
              localStorage.setItem('solvedPuzzles', JSON.stringify(updated));
            } else {
              setWrongSquares({
                [selectedSquare]: { background: 'rgba(239, 68, 68, 0.5)' },
                [square]: { background: 'rgba(239, 68, 68, 0.5)' }
              });
              setStatus('wrong');
              playSound('capture');

              setTimeout(() => {
                setGame(new Chess(puzzle.fen));
                setStatus('idle');
                setWrongSquares({});
                setLastMove(null);
              }, 850);
            }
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

  const onDrop = useCallback((sourceSquare, targetSquare) => {
    if (status === 'solved' || status === 'correct') return false;

    const gameCopy = new Chess(game.fen());
    let move;
    try {
      move = gameCopy.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: 'q'
      });
    } catch {
      return false;
    }
    if (!move) return false;

    const playedUCI = sourceSquare + targetSquare;
    const correctUCI = puzzle.solution;

    setGame(gameCopy);
    setLastMove({ from: sourceSquare, to: targetSquare });

    if (playedUCI === correctUCI) {
      setStatus('solved');
      setWrongSquares({});
      playSound('checkmate');
      
      // Update solved state in localStorage
      const updated = { ...solvedState, [puzzle.id]: true };
      setSolvedState(updated);
      localStorage.setItem('solvedPuzzles', JSON.stringify(updated));
    } else {
      // Highlight wrong move red
      setWrongSquares({
        [sourceSquare]: { background: 'rgba(239,68,68,0.5)' },
        [targetSquare]: { background: 'rgba(239,68,68,0.5)' }
      });
      setStatus('wrong');
      playSound('capture');

      setTimeout(() => {
        setGame(new Chess(puzzle.fen));
        setStatus('idle');
        setWrongSquares({});
        setLastMove(null);
      }, 850);
    }

    setSelectedSquare('');
    setOptionSquares({});
    return true;
  }, [game, puzzle, status, solvedState]);

  // Sync theme change with other pages
  const handleThemeChange = (theme) => {
    setBoardTheme(theme);
    localStorage.setItem('boardTheme', theme);
  };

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

  // Highlight squares for feedback
  const customSquareStyles = {
    ...(lastMove && status === 'solved'
      ? {
          [lastMove.from]: { background: 'rgba(16,185,129,0.4)' },
          [lastMove.to]: { background: 'rgba(16,185,129,0.6)' }
        }
      : {}),
    ...wrongSquares,
    ...optionSquares
  };

  const totalSolved = Object.keys(solvedState).length;
  const progressPercent = (totalSolved / PUZZLES.length) * 100;

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-850 transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Target className="h-5 w-5 text-emerald-400" />
              Daily Tactics Training
            </h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Solve tactical setups to improve your analytical chess vision
            </p>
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

      {/* STATS BANNER */}
      <div className="glass p-5 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
        <div className="space-y-1.5 flex-1">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-slate-300">Progress Tracker</span>
            <span className="text-emerald-400 font-mono">{totalSolved} / {PUZZLES.length} Completed</span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <motion.div
              className="bg-emerald-500 h-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 flex items-center gap-2 font-bold text-xs">
            <Trophy className="h-5 w-5" />
            <span>Tactics rating: {400 + (totalSolved * 25)}</span>
          </div>
        </div>
      </div>

      {/* TWO COLUMN PLAY BOARD AND LIST */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* COLUMN 1: PUZZLE LIST SIDEBAR */}
        <div className="space-y-3 lg:col-span-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">Tactics List</div>
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {PUZZLES.map((p, idx) => {
              const active = idx === selectedPuzzleIdx;
              const isSolved = solvedState[p.id];
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPuzzleIdx(idx)}
                  className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                    active
                      ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg text-slate-100'
                      : 'bg-slate-900/60 border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="space-y-1 overflow-hidden pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold block truncate">{p.title}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                        p.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-400' :
                        p.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                      }`}>
                        {p.difficulty}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 block truncate">{p.category}</span>
                  </div>
                  
                  {isSolved ? (
                    <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* COLUMN 2 (span 2): INTERACTIVE CHESS BOARD */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass p-5 rounded-xl border border-slate-800 space-y-4">
            
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-slate-850 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-200">{puzzle.title}</h3>
                <p className="text-[10px] text-slate-400 font-sans mt-0.5">{puzzle.description}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowHint(!showHint)}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-850 text-amber-400 hover:bg-slate-900 transition-colors"
                  title="Show Hint"
                >
                  <Lightbulb className="h-4 w-4" />
                </button>
                <button
                  onClick={resetPuzzle}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-850 text-slate-400 hover:bg-slate-900 transition-colors"
                  title="Restart Puzzle"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Hint Box */}
            {showHint && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-amber-500/5 border border-amber-500/20 text-xs text-amber-300 rounded-lg flex items-start gap-2.5"
              >
                <Lightbulb className="h-4 w-4 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                <p>{puzzle.hint}</p>
              </motion.div>
            )}

            {/* Chessboard container */}
            <div className="w-full max-w-[420px] mx-auto rounded-xl overflow-hidden shadow-2xl border border-slate-700">
              <Chessboard
                position={game.fen()}
                onPieceDrop={onDrop}
                onSquareClick={onSquareClick}
                boardOrientation="white"
                customSquareStyles={customSquareStyles}
                customBoardStyle={{ borderRadius: '8px' }}
                customDarkSquareStyle={{ backgroundColor: themeColors.dark }}
                customLightSquareStyle={{ backgroundColor: themeColors.light }}
                animationDuration={150}
                arePiecesDraggable={status !== 'solved'}
              />
            </div>

            {/* Dynamic Status / Banner */}
            <AnimatePresence mode="wait">
              {status === 'solved' && (
                <motion.div
                  key="solved"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-center rounded-xl font-bold text-xs space-y-1 shadow-inner"
                >
                  <div>Brilliant! 🎉 Puzzle Completed Successfully.</div>
                  <div className="text-[10px] text-emerald-300/70 font-mono font-medium mt-0.5">
                    Correct line: {puzzle.sanSolution}
                  </div>
                </motion.div>
              )}
              {status === 'wrong' && (
                <motion.div
                  key="wrong"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-center rounded-xl text-xs font-semibold"
                >
                  Not quite — that was a blunder. Trying again...
                </motion.div>
              )}
              {status === 'idle' && (
                <div className="text-center text-[10px] text-slate-500 py-1.5 font-bold uppercase tracking-wider">
                  {puzzle.turn === 'white' ? '⬜ White to move' : '⬛ Black to move'} — solve the position
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PuzzlePage;
