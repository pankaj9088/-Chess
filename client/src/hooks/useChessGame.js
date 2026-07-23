import { useState, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { playSound } from '../services/sound';

export const useChessGame = (initialFen) => {
  const gameRef = useRef(new Chess(initialFen));
  const [fen, setFen] = useState(gameRef.current.fen());
  const [history, setHistory] = useState([]);
  const [isGameOver, setIsGameOver] = useState(false);
  const [gameOverReason, setGameOverReason] = useState('');
  const [winner, setWinner] = useState(null); // 'white', 'black', 'draw', null

  const checkGameOverState = useCallback(() => {
    const game = gameRef.current;
    if (game.isGameOver()) {
      setIsGameOver(true);
      if (game.isCheckmate()) {
        const activeColor = game.turn();
        const winningColor = activeColor === 'w' ? 'black' : 'white';
        setWinner(winningColor);
        setGameOverReason('checkmate');
        return { isOver: true, result: winningColor, termination: 'checkmate' };
      } else if (game.isDraw()) {
        setWinner('draw');
        if (game.isStalemate()) {
          setGameOverReason('stalemate');
          return { isOver: true, result: 'draw', termination: 'stalemate' };
        } else if (game.isThreefoldRepetition()) {
          setGameOverReason('threefold repetition');
          return { isOver: true, result: 'draw', termination: 'threefold repetition' };
        } else if (game.isInsufficientMaterial()) {
          setGameOverReason('insufficient material');
          return { isOver: true, result: 'draw', termination: 'insufficient material' };
        } else {
          setGameOverReason('fifty-move rule');
          return { isOver: true, result: 'draw', termination: 'fifty-moves' };
        }
      }
    }
    return { isOver: false, result: null, termination: null };
  }, []);

  const makeMove = useCallback((move) => {
    try {
      const game = gameRef.current;
      const result = game.move(move);
      if (result) {
        setFen(game.fen());
        setHistory(game.history({ verbose: true }));
        const state = checkGameOverState();
        
        // Sound effects based on move state
        if (state.isOver && state.termination === 'checkmate') {
          playSound('checkmate');
        } else if (game.inCheck()) {
          playSound('check');
        } else if (result.captured) {
          playSound('capture');
        } else {
          playSound('move');
        }

        return { success: true, moveResult: result, ...state };
      }
    } catch (e) {
      console.warn('Invalid Move Attempted:', move, e);
      return { success: false };
    }
    return { success: false };
  }, [checkGameOverState]);

  const undoMove = useCallback(() => {
    const game = gameRef.current;
    const undone = game.undo();
    if (undone) {
      setFen(game.fen());
      setHistory(game.history({ verbose: true }));
      setIsGameOver(false);
      setGameOverReason('');
      setWinner(null);
      playSound('move');
      return true;
    }
    return false;
  }, []);

  const resetGame = useCallback((newFen) => {
    gameRef.current = new Chess(newFen);
    setFen(gameRef.current.fen());
    setHistory([]);
    setIsGameOver(false);
    setGameOverReason('');
    setWinner(null);
  }, []);

  const loadPgn = useCallback((pgnString) => {
    try {
      const game = gameRef.current;
      game.loadPgn(pgnString);
      setFen(game.fen());
      setHistory(game.history({ verbose: true }));
      checkGameOverState();
      return true;
    } catch (e) {
      console.error('Failed to load PGN:', e);
      return false;
    }
  }, [checkGameOverState]);

  return {
    game: gameRef.current,
    fen,
    history,
    isGameOver,
    gameOverReason,
    winner,
    makeMove,
    undoMove,
    resetGame,
    loadPgn,
    setFenStateOnly: setFen,
    checkGameOverState
  };
};
