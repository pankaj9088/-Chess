import React, { useEffect, useState, useRef } from 'react';
import API from '../services/api';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { History, Download, Play, Eye, X, ChevronLeft, ChevronRight, Swords, Calendar } from 'lucide-react';

const MatchHistory = () => {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Replayer Modal States
  const [activeReviewGame, setActiveReviewGame] = useState(null);
  const [currentStep, setCurrentStep] = useState(-1);
  const [reviewFen, setReviewFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  
  const chessRef = useRef(new Chess());

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await API.get('/game/history');
      if (res.data.success) {
        setGames(res.data.games);
      }
    } catch (err) {
      console.error('Error fetching game history:', err);
    } finally {
      setLoading(false);
    }
  };

  // Setup Reviewer Board
  const handleOpenReview = (gameObj) => {
    setActiveReviewGame(gameObj);
    setCurrentStep(-1);
    chessRef.current = new Chess();
    setReviewFen(chessRef.current.fen());
  };

  const handleCloseReview = () => {
    setActiveReviewGame(null);
    setCurrentStep(-1);
  };

  const handleNextStep = () => {
    if (!activeReviewGame || currentStep >= activeReviewGame.moves.length - 1) return;
    
    const nextIdx = currentStep + 1;
    const move = activeReviewGame.moves[nextIdx];
    
    try {
      chessRef.current.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion || 'q'
      });
      setReviewFen(chessRef.current.fen());
      setCurrentStep(nextIdx);
    } catch (err) {
      console.error('Invalid move in replayer:', err);
    }
  };

  const handlePrevStep = () => {
    if (!activeReviewGame || currentStep < 0) return;

    chessRef.current.undo();
    setReviewFen(chessRef.current.fen());
    setCurrentStep(currentStep - 1);
  };

  const handleDownloadPgn = (gameObj) => {
    // Generate text/pgn file download
    const element = document.createElement('a');
    const file = new Blob([gameObj.PGN || `[Event "ChessMaster Match"]\n[Result "${gameObj.result}"]\n\n${gameObj.moves.map(m => m.san).join(' ')}`], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `match-${gameObj._id}.pgn`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* HEADER ROW */}
      <div className="border-b border-slate-900 pb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <History className="h-6 w-6 text-emerald-400" />
          Match History
        </h2>
        <p className="text-xs text-slate-400">Review your past chess matches, inspect openings, and study chess boards step-by-step.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin glow-emerald" />
        </div>
      ) : games.length === 0 ? (
        <div className="glass p-12 rounded-2xl border border-slate-800 text-center space-y-4 max-w-md mx-auto">
          <Swords className="h-10 w-10 text-slate-600 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold">No Games Recorded</h3>
            <p className="text-xs text-slate-500">Play matches vs computer or online to build your profile database.</p>
          </div>
        </div>
      ) : (
        /* GAMES LIST */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {games.map((gameObj) => {
            // Determine result tag
            const isWinner = gameObj.winner === gameObj.whitePlayer || gameObj.winner === gameObj.blackPlayer;
            const resultLabel = gameObj.result === 'draw' ? 'Draw' : (gameObj.winner === gameObj.whitePlayer ? 'White Wins' : 'Black Wins');

            return (
              <div
                key={gameObj._id}
                className="glass p-5 rounded-2xl border border-slate-800 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors relative overflow-hidden"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    <span className="flex items-center gap-1">
                      <Swords className="h-3.5 w-3.5 text-emerald-400" /> {gameObj.timeControl}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {new Date(gameObj.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-slate-200">
                      {gameObj.whitePlayerName} <span className="text-slate-500">vs</span> {gameObj.blackPlayerName}
                    </h4>
                    <p className="text-xs text-slate-400">{gameObj.opening}</p>
                    <p className="text-[10px] text-slate-500 font-mono">Moves Played: {gameObj.moves?.length || 0}</p>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex gap-2 border-t border-slate-900 pt-3 mt-1 items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    gameObj.result === 'draw'
                      ? 'bg-slate-850 text-slate-400'
                      : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  }`}>
                    {resultLabel}
                  </span>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenReview(gameObj)}
                      className="p-2 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Eye className="h-3.5 w-3.5 text-emerald-400" /> Replay
                    </button>
                    <button
                      onClick={() => handleDownloadPgn(gameObj)}
                      className="p-2 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-350 rounded-lg text-xs font-bold transition-colors flex items-center justify-center"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STEP-BY-STEP REPLAYER MODAL */}
      {activeReviewGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative glass p-6 rounded-2xl border border-slate-800 max-w-lg w-full flex flex-col items-center gap-5 shadow-2xl">
            
            {/* Close Button */}
            <button
              onClick={handleCloseReview}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:bg-slate-900"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Modal Header */}
            <div className="text-center space-y-1">
              <h3 className="font-bold text-sm">Game Reviewer</h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Move {currentStep + 1} of {activeReviewGame.moves.length}
              </p>
            </div>

            {/* Chess Reviewer Board */}
            <div className="h-72 w-72 md:h-80 md:w-80 border border-slate-800 rounded-xl overflow-hidden shadow-xl bg-slate-900 p-2">
              <Chessboard
                position={reviewFen}
                arePiecesDraggable={false}
                customBoardStyle={{
                  borderRadius: '8px',
                }}
                customDarkSquareStyle={{ backgroundColor: '#1e293b' }}
                customLightSquareStyle={{ backgroundColor: '#cbd5e1' }}
              />
            </div>

            {/* Step navigation actions */}
            <div className="flex items-center gap-4 pt-2">
              <button
                onClick={handlePrevStep}
                disabled={currentStep < 0}
                className="p-2.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 disabled:opacity-40 rounded-xl text-slate-300 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <span className="font-mono text-xs text-amber-400 font-bold bg-slate-900 px-4 py-2 border border-slate-850 rounded-xl">
                {currentStep < 0 ? 'STARTING POSITION' : activeReviewGame.moves[currentStep]?.san}
              </span>

              <button
                onClick={handleNextStep}
                disabled={currentStep >= activeReviewGame.moves.length - 1}
                className="p-2.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 disabled:opacity-40 rounded-xl text-slate-300 transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchHistory;
