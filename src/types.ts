export type NavSection =
  | 'dashboard'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'astronomy'
  | 'mathematics'
  | 'assistant'
  | 'challenges'
  | 'progress';

export type LabId = 'physics' | 'chemistry' | 'biology' | 'astronomy' | 'mathematics';

export type UserMode = 'student' | 'teacher';

export type ThemeMode = 'dark' | 'light';

export interface ExperimentMeta {
  id: string;
  title: string;
  lab: LabId;
  shortDescription: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  xp: number;
  tags: string[];
  popular?: boolean;
  objectives: string[];
  instructions: string[];
  equations: { label: string; formula: string; meaning: string }[];
  explanation: string;
  teacherGuide: {
    objective: string;
    demoPrompt: string;
    presetSuggestion: string;
    misconception: string;
  };
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  conditionLabel: string;
}

export interface ChallengeRecord {
  id: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  score: number;
  total: number;
  xpEarned: number;
  date: string;
}

export interface CustomChallenge {
  id: string;
  title: string;
  lab: LabId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  createdAt: string;
}

export interface LabBuddyContext {
  experimentId?: string;
  experimentName?: string;
  lab?: string;
  parameters?: Record<string, string | number>;
  initialPrompt?: string;
}

export interface StoredProgress {
  theme: ThemeMode;
  mode: UserMode;
  xp: number;
  completedIds: string[];
  favoriteIds: string[];
  recentIds: string[];
  challengeHistory: ChallengeRecord[];
  earnedBadges: string[];
  dailyCompletedDate: string | null;
  streakDays: number;
  lastActiveDate: string | null;
  customChallenges: CustomChallenge[];
}
