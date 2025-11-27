export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
  MIXED = 'Mixed'
}

export interface Question {
  id: string;
  questionText: string;
  options: string[];
  correctIndex: number; // 0-3
  category: string;
  difficulty: string;
  explanation: string;
  references: string[];
}

export interface QuizSession {
  sessionId: string;
  userName: string;
  questions: Question[];
  currentQuestionIndex: number;
  userAnswers: Record<number, number>; // question index -> selected option index
  isFinished: boolean;
  score: number;
  startedAt: number;
}

export interface QuizConfig {
  questionCount: number;
  categories: string[];
  difficulty: Difficulty;
  userName: string;
}

// Supabase Table: leaderboard
export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number; // Total accumulated score or high score
  total_games: number;
  created_at?: string;
}

// Supabase Table: quiz_results
export interface QuizResultEntry {
  id?: string;
  username: string;
  score: number;
  total_questions: number;
  correct_answers: number;
  wrong_answers: number;
  topics: string[];
  difficulty: string;
  created_at?: string;
}

export enum AppScreen {
  HOME = 'HOME',
  LOADING = 'LOADING',
  QUIZ = 'QUIZ',
  RESULTS = 'RESULTS',
  ERROR = 'ERROR',
  LEADERBOARD = 'LEADERBOARD'
}
