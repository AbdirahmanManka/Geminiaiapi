import { LeaderboardEntry } from '../types';

const STORAGE_KEY = 'ISLAMIC_QUIZ_LEADERBOARD_V1';

export const getLeaderboard = (): LeaderboardEntry[] => {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load leaderboard:", error);
    return [];
  }
};

export const saveScoreToLeaderboard = (entry: LeaderboardEntry): LeaderboardEntry[] => {
  try {
    const current = getLeaderboard();
    const updated = [...current, entry];

    // Sort by Score (Desc)
    updated.sort((a, b) => {
      return b.score - a.score;
    });

    // Keep top 50 entries
    const sliced = updated.slice(0, 50);
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sliced));
    return sliced;
  } catch (error) {
    console.error("Failed to save score:", error);
    return [];
  }
};