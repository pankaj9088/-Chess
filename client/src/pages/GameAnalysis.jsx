import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronFirst,
  ChevronLast,
  Copy,
  Download,
  RotateCcw,
  Sparkles,
  Award,
  Star,
  HelpCircle,
  XCircle,
  AlertOctagon,
  BookOpen,
  Info
} from 'lucide-react';

const GameAnalysis = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Retrieve game info from state, fallback to a default mock game
  const gameData = useMemo(() => {
    if (location.state && location.state.pgn) {
      return location.state;
    }
    // Default demo game PGN (Ruy Lopez Morphy Defense)
    return {
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7',
      opening: 'Ruy Lopez: Morphy Defense, Breyer Flow',
      whitePlayer: { username: 'wtz67', elo: 1845, avatar: '' },
      blackPlayer: { username: 'Vedant6289', elo: 1790, avatar: '' },
      result: 'white',
      termination: 'resignation',
      timeControl: '10+0'
    };
  }, [location.state]);

  // Load chess game history
  const { movesList, initialFen } = useMemo(() => {
    const tempGame = new Chess();
    try {
      if (gameData.pgn) {
        tempGame.loadPgn(gameData.pgn);
      }
    } catch (e) {
      console.error('Error loading PGN', e);
    }
    const history = tempGame.history({ verbose: true });
    // Build array of FENs after each move
    const fens = ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'];
    const buildGame = new Chess();
    history.forEach(m => {
      buildGame.move(m);
      fens.push(buildGame.fen());
    });
    return { movesList: history, initialFen: fens };
  }, [gameData]);

  const [currentMoveIdx, setCurrentMoveIdx] = useState(movesList.length);
  const [boardTheme, setBoardTheme] = useState(() => localStorage.getItem('boardTheme') || 'green');
  const [activeTab, setActiveTab] = useState('review'); // 'review' | 'moves' | 'pgn'
  const [copied, setCopied] = useState(false);

  // Generate deterministic evaluation for each move to simulate stockfish analysis
  const analysisData = useMemo(() => {
    // Standard seeded pseudorandom to keep the evaluation consistent
    const seedRandom = (str) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
      }
      return () => {
        const x = Math.sin(hash++) * 10000;
        return x - Math.floor(x);
      };
    };

    const rand = seedRandom(gameData.pgn || 'demo');
    let currentEval = 0.3; // white starts slightly better
    const evals = [currentEval];

    // Compute simulated evals
    for (let i = 0; i < movesList.length; i++) {
      const move = movesList[i];
      let change = (rand() - 0.5) * 0.8; // normal shift
      
      // Inject occasional mistakes/blunders/brilliances
      const eventChance = rand();
      if (eventChance > 0.95) {
        // Brilliant move or blunder swing
        change = (move.color === 'w' ? 1 : -1) * (1.5 + rand() * 2.0);
      } else if (eventChance > 0.85) {
        // Mistake / Blunder for the active turn player
        change = (move.color === 'w' ? -1 : 1) * (1.0 + rand() * 1.5);
      } else if (eventChance > 0.70) {
        // Inaccuracy
        change = (move.color === 'w' ? -1 : 1) * (0.4 + rand() * 0.6);
      }

      currentEval += change;
      // Clamp evals to reasonable chess range
      currentEval = Math.max(-10, Math.min(10, currentEval));
      evals.push(parseFloat(currentEval.toFixed(1)));
    }

    // Now classify each move based on evaluation change
    // White is playing at even indices (0, 2, 4...) and Black at odd (1, 3, 5...)
    const classifiedMoves = movesList.map((move, idx) => {
      const prevEval = evals[idx];
      const nextEval = evals[idx + 1];
      const diff = nextEval - prevEval;
      // For white, a positive diff is good, negative is bad
      // For black, a negative diff is good, positive is bad
      const advantageChange = move.color === 'w' ? diff : -diff;

      let classification = 'best';
      if (advantageChange > 1.5) classification = 'brilliant';
      else if (advantageChange > 0.6) classification = 'great';
      else if (advantageChange >= -0.2) classification = 'best'; // standard best move
      else if (advantageChange >= -0.6) classification = 'inaccuracy';
      else if (advantageChange >= -1.5) classification = 'mistake';
      else if (advantageChange >= -2.5) classification = 'miss';
      else classification = 'blunder';

      return {
        ...move,
        eval: nextEval,
        class: classification
      };
    });

    // Count categories for the match summary screen (white vs black)
    const counts = {
      white: { brilliant: 0, great: 0, best: 0, mistake: 0, miss: 0, blunder: 0, inaccuracy: 0 },
      black: { brilliant: 0, great: 0, best: 0, mistake: 0, miss: 0, blunder: 0, inaccuracy: 0 }
    };

    classifiedMoves.forEach(m => {
      const side = m.color === 'w' ? 'white' : 'black';
      if (counts[side][m.class] !== undefined) {
        counts[side][m.class]++;
      }
    });

    // Deterministic accuracies matching ELOs and blunders
    const calcAccuracy = (sideCounts) => {
      const total = Object.values(sideCounts).reduce((a, b) => a + b, 0);
      if (total === 0) return 75.0;
      const penalty = (sideCounts.blunder * 20) + (sideCounts.miss * 12) + (sideCounts.mistake * 8) + (sideCounts.inaccuracy * 3);
      const acc = Math.max(10, 100 - (penalty / Math.max(1, total)));
      return parseFloat(acc.toFixed(1));
    };

    const whiteAccuracy = calcAccuracy(counts.white);
    const blackAccuracy = calcAccuracy(counts.black);

    return {
      evals,
      classifiedMoves,
      counts,
      whiteAccuracy,
      blackAccuracy
    };
  }, [gameData.pgn, movesList]);

  // Handle board color theme switching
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

  // Navigation handlers
  const stepFirst = () => setCurrentMoveIdx(0);
  const stepPrev = () => setCurrentMoveIdx(prev => Math.max(0, prev - 1));
  const stepNext = () => setCurrentMoveIdx(prev => Math.min(movesList.length, prev + 1));
  const stepLast = () => setCurrentMoveIdx(movesList.length);

  const copyPgn = () => {
    navigator.clipboard.writeText(gameData.pgn || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPgn = () => {
    const element = document.createElement("a");
    const file = new Blob([gameData.pgn || ''], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `chess_game_review_${Date.now()}.pgn`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Render classification icons
  const getClassificationBadge = (cls) => {
    switch (cls) {
      case 'brilliant':
        return { text: '!!', color: 'bg-emerald-400/20 border-emerald-400 text-emerald-400', icon: Sparkles };
      case 'great':
        return { text: '!', color: 'bg-sky-500/20 border-sky-400 text-sky-400', icon: Award };
      case 'best':
        return { text: '★', color: 'bg-green-500/20 border-green-500 text-green-400', icon: Star };
      case 'mistake':
        return { text: '?', color: 'bg-amber-500/20 border-amber-500 text-amber-500', icon: HelpCircle };
      case 'miss':
        return { text: 'X', color: 'bg-rose-500/20 border-rose-400 text-rose-400', icon: XCircle };
      case 'blunder':
        return { text: '??', color: 'bg-red-600/20 border-red-500 text-red-500', icon: AlertOctagon };
      default:
        return { text: 'Book', color: 'bg-amber-800/20 border-amber-700 text-amber-600', icon: BookOpen };
    }
  };

  // Accuracy details
  const reviewRows = [
    { label: 'Brilliant', key: 'brilliant', symbol: '!!', color: 'bg-teal-400 text-slate-950 font-extrabold' },
    { label: 'Great', key: 'great', symbol: '!', color: 'bg-blue-500 text-slate-100 font-extrabold' },
    { label: 'Best', key: 'best', symbol: '★', color: 'bg-green-500 text-slate-100' },
    { label: 'Mistake', key: 'mistake', symbol: '?', color: 'bg-amber-500 text-slate-950 font-bold' },
    { label: 'Miss', key: 'miss', symbol: 'X', color: 'bg-rose-500 text-slate-100 font-bold' },
    { label: 'Blunder', key: 'blunder', symbol: '??', color: 'bg-red-500 text-slate-100 font-bold' }
  ];

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-850 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              Game Review & Analysis
            </h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Analyze accuracy, blunder detection, and classifications
            </p>
          </div>
        </div>

        {/* Board Theme Selectors */}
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* COLUMN 1: BOARD & REPLAY CONTROLS */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* OPPONENT CARD */}
          <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300">
                {gameData.blackPlayer?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200">
                  {gameData.blackPlayer?.username || 'Opponent'}
                </h4>
                <p className="text-[10px] text-slate-500">ELO {gameData.blackPlayer?.elo || 1500}</p>
              </div>
            </div>
            
            {/* Accuracy label */}
            <div className="bg-slate-950 border border-slate-800 px-3 py-1 rounded-lg text-xs font-mono font-bold text-slate-400">
              ACC: <span className="text-sky-400">{analysisData.blackAccuracy}%</span>
            </div>
          </div>

          {/* CHESSBOARD */}
          <div className="flex justify-center items-center bg-slate-900/30 rounded-2xl border border-slate-850 p-4 md:p-8 aspect-square relative max-w-[480px] mx-auto">
            <Chessboard
              position={initialFen[currentMoveIdx]}
              arePiecesDraggable={false}
              boardOrientation="white"
              customBoardStyle={{
                borderRadius: '12px',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
              }}
              customDarkSquareStyle={{ backgroundColor: themeColors.dark }}
              customLightSquareStyle={{ backgroundColor: themeColors.light }}
            />
          </div>

          {/* BOARD NAV CONTROLS */}
          <div className="flex items-center justify-between bg-slate-900/60 border border-slate-850 p-3 rounded-xl max-w-[480px] mx-auto">
            <div className="flex gap-1">
              <button
                onClick={stepFirst}
                disabled={currentMoveIdx === 0}
                className="p-2 bg-slate-950 border border-slate-850 rounded-lg text-slate-400 hover:bg-slate-850 disabled:opacity-40 transition-colors"
              >
                <ChevronFirst className="h-4 w-4" />
              </button>
              <button
                onClick={stepPrev}
                disabled={currentMoveIdx === 0}
                className="p-2 bg-slate-950 border border-slate-850 rounded-lg text-slate-400 hover:bg-slate-850 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            <div className="text-center font-semibold text-xs text-slate-300">
              Move {currentMoveIdx} / {movesList.length}
            </div>

            <div className="flex gap-1">
              <button
                onClick={stepNext}
                disabled={currentMoveIdx === movesList.length}
                className="p-2 bg-slate-950 border border-slate-850 rounded-lg text-slate-400 hover:bg-slate-850 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                onClick={stepLast}
                disabled={currentMoveIdx === movesList.length}
                className="p-2 bg-slate-950 border border-slate-850 rounded-lg text-slate-400 hover:bg-slate-850 disabled:opacity-40 transition-colors"
              >
                <ChevronLast className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* MY PLAYER CARD */}
          <div className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400">
                {gameData.whitePlayer?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200">
                  {gameData.whitePlayer?.username || 'You'}
                </h4>
                <p className="text-[10px] text-slate-500">ELO {gameData.whitePlayer?.elo || 1500}</p>
              </div>
            </div>
            
            {/* Accuracy label */}
            <div className="bg-slate-950 border border-slate-800 px-3 py-1 rounded-lg text-xs font-mono font-bold text-slate-400">
              ACC: <span className="text-emerald-400">{analysisData.whiteAccuracy}%</span>
            </div>
          </div>
        </div>

        {/* COLUMN 2: GAME REVIEW SUMMARY & TABS */}
        <div className="space-y-6">
          {/* TAB BAR */}
          <div className="flex bg-slate-900 border border-slate-850 p-1 rounded-xl">
            {[
              { id: 'review', label: 'Review' },
              { id: 'moves', label: 'Moves' },
              { id: 'pgn', label: 'PGN / FEN' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2 text-center rounded-lg text-xs font-bold transition-all ${
                  activeTab === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-black shadow-lg'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB CONTENTS */}
          <AnimatePresence mode="wait">
            {activeTab === 'review' && (
              <motion.div
                key="review"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-5"
              >
                {/* GAME REVIEW COMPARISON BLOCK */}
                <div className="glass p-5 rounded-xl border border-slate-800 space-y-6">
                  
                  {/* Accuracy Comparison */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-400">{gameData.whitePlayer?.username}</span>
                      <span className="text-slate-400 font-medium">Accuracy</span>
                      <span className="text-sky-400">{gameData.blackPlayer?.username}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* White Box */}
                      <div className="bg-white text-slate-950 p-3 rounded-lg text-center font-bold">
                        <div className="text-[10px] uppercase font-black tracking-widest text-slate-500">White Accuracy</div>
                        <div className="text-2xl mt-0.5">{analysisData.whiteAccuracy}%</div>
                      </div>
                      {/* Black Box */}
                      <div className="bg-slate-850 text-slate-100 border border-slate-800 p-3 rounded-lg text-center font-bold">
                        <div className="text-[10px] uppercase font-black tracking-widest text-slate-400">Black Accuracy</div>
                        <div className="text-2xl mt-0.5 text-sky-400">{analysisData.blackAccuracy}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Accuracy Review Table */}
                  <div className="space-y-3 pt-2">
                    <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Move Classifications</div>
                    <div className="space-y-2">
                      {reviewRows.map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-850"
                        >
                          {/* White Count */}
                          <span className="w-8 font-mono text-center font-bold text-xs text-slate-300">
                            {analysisData.counts.white[row.key]}
                          </span>

                          {/* Classification middle badge */}
                          <div className="flex-1 flex items-center justify-center gap-2">
                            <span className={`h-6 w-10 flex items-center justify-center rounded-full text-xs font-black ${row.color}`}>
                              {row.symbol}
                            </span>
                            <span className="text-xs text-slate-400 font-semibold">{row.label}</span>
                          </div>

                          {/* Black Count */}
                          <span className="w-8 font-mono text-center font-bold text-xs text-slate-300">
                            {analysisData.counts.black[row.key]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Opening card */}
                  <div className="p-3 bg-slate-950/50 border border-slate-850 rounded-lg flex gap-3">
                    <BookOpen className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="text-xs font-bold text-slate-300">Opening Played</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{gameData.opening || 'Standard Opening'}</p>
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

            {activeTab === 'moves' && (
              <motion.div
                key="moves"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="glass p-5 rounded-xl border border-slate-800 space-y-4"
              >
                <div className="text-xs font-bold text-slate-400 border-b border-slate-850 pb-2 flex justify-between">
                  <span>Move Log</span>
                  <span>Click to review FEN position</span>
                </div>

                <div className="max-h-[350px] overflow-y-auto pr-1 text-xs space-y-1.5">
                  {analysisData.classifiedMoves.reduce((acc, curr, index) => {
                    if (index % 2 === 0) {
                      acc.push({ wMove: curr, bMove: null });
                    } else {
                      acc[acc.length - 1].bMove = curr;
                    }
                    return acc;
                  }, []).map((row, idx) => {
                    const whiteIdx = idx * 2 + 1;
                    const blackIdx = idx * 2 + 2;

                    const wBadge = getClassificationBadge(row.wMove.class);
                    const bBadge = row.bMove ? getClassificationBadge(row.bMove.class) : null;

                    return (
                      <div key={idx} className="grid grid-cols-12 gap-1 items-center p-1.5 rounded hover:bg-slate-900/40">
                        {/* Move number */}
                        <div className="col-span-2 font-mono text-slate-500 font-bold text-center">
                          {idx + 1}.
                        </div>

                        {/* White move */}
                        <button
                          onClick={() => setCurrentMoveIdx(whiteIdx)}
                          className={`col-span-5 flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-mono transition-all text-left ${
                            currentMoveIdx === whiteIdx
                              ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-extrabold shadow-md'
                              : 'bg-slate-950/60 border-slate-850 text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          <span>{row.wMove.san}</span>
                          <span className={`text-[8px] px-1 py-0.5 rounded-full border leading-none scale-90 ${wBadge.color}`}>
                            {wBadge.text}
                          </span>
                        </button>

                        {/* Black move */}
                        {row.bMove ? (
                          <button
                            onClick={() => setCurrentMoveIdx(blackIdx)}
                            className={`col-span-5 flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-mono transition-all text-left ${
                              currentMoveIdx === blackIdx
                                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-extrabold shadow-md'
                                : 'bg-slate-950/60 border-slate-850 text-slate-200 hover:border-slate-700'
                            }`}
                          >
                            <span>{row.bMove.san}</span>
                            <span className={`text-[8px] px-1 py-0.5 rounded-full border leading-none scale-90 ${bBadge.color}`}>
                              {bBadge.text}
                            </span>
                          </button>
                        ) : (
                          <div className="col-span-5 text-slate-600 pl-2">...</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {activeTab === 'pgn' && (
              <motion.div
                key="pgn"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="glass p-5 rounded-xl border border-slate-800 space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 block">FEN String (Current Position)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={initialFen[currentMoveIdx]}
                      className="flex-1 bg-slate-950 border border-slate-850 rounded-lg p-2 text-[10px] font-mono text-slate-300 focus:outline-none focus:border-slate-700"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(initialFen[currentMoveIdx]);
                        alert('FEN copied to clipboard!');
                      }}
                      className="px-3 bg-slate-900 border border-slate-800 hover:bg-slate-850 rounded-lg text-xs font-bold transition-all text-slate-300"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-bold text-slate-400 block">Game PGN Log</label>
                  <textarea
                    rows={6}
                    readOnly
                    value={gameData.pgn || ''}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-[10px] font-mono text-slate-400 leading-relaxed focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={copyPgn}
                    className="py-2.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-xs font-bold rounded-lg text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Copy className="h-4 w-4" /> {copied ? 'Copied PGN!' : 'Copy PGN'}
                  </button>
                  <button
                    onClick={downloadPgn}
                    className="py-2.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-xs font-bold rounded-lg text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="h-4 w-4" /> Download PGN
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default GameAnalysis;
