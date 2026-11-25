'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const GameContext = createContext(null);

export const TOTAL_ROUNDS = 5;

export function GameProvider({ children }) {
  const [playerName, setPlayerName] = useState('Operator_01');
  const [score, setScore] = useState(0);
  const [currentRound, setCurrentRound] = useState(1);
  const [gamesPlayed, setGamesPlayed] = useState([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [leaderboard, setLeaderboard] = useState([
    { rank: 1, name: 'CyberPhantom', score: 14200, time: 215 },
    { rank: 2, name: 'NullPointer', score: 12850, time: 240 },
    { rank: 3, name: 'BinaryGhost', score: 11900, time: 265 },
    { rank: 4, name: 'QuantumCoder', score: 10500, time: 310 },
    { rank: 5, name: 'HexOverride', score: 9200, time: 345 },
  ]);

  const recordGameCompletion = useCallback((gameId, { scoreEarned = 0, timeTaken = 0 } = {}) => {
    const record = {
      gameId,
      round: currentRound,
      scoreEarned,
      timeTaken,
      timestamp: new Date().toISOString(),
    };

    setGamesPlayed(prev => [...prev, record]);
    setScore(prev => prev + scoreEarned);

    if (currentRound >= TOTAL_ROUNDS) {
      setIsCompleted(true);
    } else {
      setCurrentRound(prev => prev + 1);
    }

    return record;
  }, [currentRound]);

  const resetGame = useCallback(() => {
    setScore(0);
    setCurrentRound(1);
    setGamesPlayed([]);
    setIsCompleted(false);
  }, []);

  const value = {
    playerName,
    setPlayerName,
    score,
    currentRound,
    totalRounds: TOTAL_ROUNDS,
    gamesPlayed,
    isCompleted,
    leaderboard,
    recordGameCompletion,
    resetGame,
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
