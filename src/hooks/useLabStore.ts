import { useEffect, useState, useCallback } from 'react';
import {
  ChallengeRecord,
  CustomChallenge,
  StoredProgress,
  ThemeMode,
  UserMode,
} from '../types';
import { BADGES, EXPERIMENTS } from '../data/experiments';

const STORAGE_KEY = 'simulab_progress_v1';

const DEFAULT_PROGRESS: StoredProgress = {
  theme: 'dark',
  mode: 'student',
  xp: 0,
  completedIds: [],
  favoriteIds: ['pendulum', 'solar-system'],
  recentIds: [],
  challengeHistory: [],
  earnedBadges: [],
  dailyCompletedDate: null,
  streakDays: 1,
  lastActiveDate: null,
  customChallenges: [],
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function evaluateBadges(state: StoredProgress): string[] {
  const earned = new Set(state.earnedBadges);
  const completedSet = new Set(state.completedIds);

  if (state.completedIds.length >= 1) earned.add('first-step');

  const countByLab = (lab: string) =>
    EXPERIMENTS.filter((e) => e.lab === lab && completedSet.has(e.id)).length;

  if (countByLab('physics') >= 2) earned.add('physics-pioneer');
  if (countByLab('chemistry') >= 2) earned.add('chemist-apprentice');
  if (countByLab('biology') >= 2) earned.add('bio-explorer');
  if (countByLab('astronomy') >= 2) earned.add('stargazer');

  if (state.challengeHistory.length >= 1) earned.add('quiz-solver');
  if (state.challengeHistory.some((c) => c.total > 0 && c.score / c.total >= 0.8)) {
    earned.add('high-scorer');
  }

  const allLabs = ['physics', 'chemistry', 'biology', 'astronomy', 'mathematics'];
  if (allLabs.every((lab) => countByLab(lab) >= 1)) earned.add('polymath');

  return Array.from(earned);
}

function loadInitial(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : DEFAULT_PROGRESS.favoriteIds,
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
      challengeHistory: Array.isArray(parsed.challengeHistory) ? parsed.challengeHistory : [],
      earnedBadges: Array.isArray(parsed.earnedBadges) ? parsed.earnedBadges : [],
      customChallenges: Array.isArray(parsed.customChallenges) ? parsed.customChallenges : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useLabStore() {
  const [progress, setProgress] = useState<StoredProgress>(loadInitial);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [progress]);

  // Track daily streak on mount
  useEffect(() => {
    const today = todayISO();
    setProgress((prev) => {
      if (prev.lastActiveDate === today) return prev;
      let nextStreak = 1;
      if (prev.lastActiveDate) {
        const diffDays = Math.round(
          (new Date(today).getTime() - new Date(prev.lastActiveDate).getTime()) / 86400000
        );
        nextStreak = diffDays === 1 ? prev.streakDays + 1 : 1;
      }
      return { ...prev, lastActiveDate: today, streakDays: nextStreak };
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    setProgress((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setProgress((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setMode = useCallback((mode: UserMode) => {
    setProgress((prev) => ({ ...prev, mode }));
  }, []);

  const toggleFavorite = useCallback((experimentId: string) => {
    setProgress((prev) => {
      const exists = prev.favoriteIds.includes(experimentId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== experimentId)
          : [experimentId, ...prev.favoriteIds],
      };
    });
  }, []);

  const markVisited = useCallback((experimentId: string) => {
    setProgress((prev) => {
      const next = [experimentId, ...prev.recentIds.filter((id) => id !== experimentId)].slice(0, 6);
      return { ...prev, recentIds: next };
    });
  }, []);

  const toggleCompleted = useCallback((experimentId: string, xpValue: number) => {
    setProgress((prev) => {
      const alreadyDone = prev.completedIds.includes(experimentId);
      const completedIds = alreadyDone
        ? prev.completedIds.filter((id) => id !== experimentId)
        : [...prev.completedIds, experimentId];
      let nextXp = alreadyDone ? Math.max(0, prev.xp - xpValue) : prev.xp + xpValue;
      const draft: StoredProgress = { ...prev, completedIds, xp: nextXp };
      const earnedBadges = evaluateBadges(draft);
      const newlyEarned = earnedBadges.filter((b) => !prev.earnedBadges.includes(b));
      newlyEarned.forEach((bId) => {
        const badge = BADGES.find((b) => b.id === bId);
        if (badge) nextXp += badge.xpBonus;
      });
      return { ...draft, xp: nextXp, earnedBadges };
    });
  }, []);

  const recordChallenge = useCallback(
    (record: Omit<ChallengeRecord, 'id' | 'date'>, isDaily = false) => {
      setProgress((prev) => {
        const entry: ChallengeRecord = {
          ...record,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: todayISO(),
        };
        const history = [entry, ...prev.challengeHistory].slice(0, 25);
        let nextXp = prev.xp + record.xpEarned;
        const dailyCompletedDate = isDaily ? todayISO() : prev.dailyCompletedDate;
        const draft: StoredProgress = {
          ...prev,
          xp: nextXp,
          challengeHistory: history,
          dailyCompletedDate,
        };
        const earnedBadges = evaluateBadges(draft);
        const newlyEarned = earnedBadges.filter((b) => !prev.earnedBadges.includes(b));
        newlyEarned.forEach((bId) => {
          const badge = BADGES.find((b) => b.id === bId);
          if (badge) nextXp += badge.xpBonus;
        });
        return { ...draft, xp: nextXp, earnedBadges };
      });
    },
    []
  );

  const addCustomChallenge = useCallback((challenge: Omit<CustomChallenge, 'id' | 'createdAt'>) => {
    setProgress((prev) => ({
      ...prev,
      customChallenges: [
        {
          ...challenge,
          id: `custom-${Date.now()}`,
          createdAt: todayISO(),
        },
        ...prev.customChallenges,
      ],
    }));
  }, []);

  const removeCustomChallenge = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      customChallenges: prev.customChallenges.filter((c) => c.id !== id),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress((prev) => ({
      ...DEFAULT_PROGRESS,
      theme: prev.theme,
      mode: prev.mode,
      favoriteIds: [],
      lastActiveDate: todayISO(),
    }));
  }, []);

  const level = Math.floor(progress.xp / 200) + 1;
  const xpIntoLevel = progress.xp % 200;
  const xpForNextLevel = 200;

  return {
    progress,
    level,
    xpIntoLevel,
    xpForNextLevel,
    setTheme,
    toggleTheme,
    setMode,
    toggleFavorite,
    markVisited,
    toggleCompleted,
    recordChallenge,
    addCustomChallenge,
    removeCustomChallenge,
    resetProgress,
  };
}
