import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CustomLabBlueprint } from '../types/lab3d';

export interface CloudUserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  mode: 'student' | 'teacher';
  theme: 'dark' | 'light';
  xp: number;
  streakDays: number;
  lastActiveDate?: string;
  completedIds: string[];
  favoriteIds: string[];
}

export interface CloudQuizRecord {
  id: string;
  ownerId: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  score: number;
  total: number;
  xpEarned: number;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;

function safeHex(val: string, fallback: string): string {
  return HEX_RE.test(val) ? val : fallback;
}

function safeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
  if (cleaned && SAFE_ID_RE.test(cleaned)) return cleaned;
  return `doc-${Date.now()}`;
}

export async function ensureUserProfile(
  user: User,
  defaults: {
    mode: 'student' | 'teacher';
    theme: 'dark' | 'light';
    xp: number;
    streakDays: number;
    lastActiveDate: string;
    completedIds: string[];
    favoriteIds: string[];
  }
): Promise<CloudUserProfile | null> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as CloudUserProfile;
      return data;
    }

    if (!user.emailVerified || !user.email) {
      return null;
    }

    const displayName = (user.displayName || user.email.split('@')[0] || 'Scientist').slice(0, 100);
    const photoURL = (user.photoURL || '').slice(0, 500);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      email: user.email.slice(0, 254),
      displayName,
      photoURL,
      mode: defaults.mode === 'teacher' ? 'teacher' : 'student',
      theme: defaults.theme === 'light' ? 'light' : 'dark',
      xp: Math.max(0, Math.min(1000000, Math.round(defaults.xp || 0))),
      streakDays: Math.max(1, Math.min(10000, Math.round(defaults.streakDays || 1))),
      lastActiveDate: defaults.lastActiveDate.slice(0, 20),
      completedIds: defaults.completedIds.slice(0, 40),
      favoriteIds: defaults.favoriteIds.slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      uid: user.uid,
      email: user.email,
      displayName,
      photoURL,
      mode: payload.mode as 'student' | 'teacher',
      theme: payload.theme as 'dark' | 'light',
      xp: payload.xp as number,
      streakDays: payload.streakDays as number,
      lastActiveDate: payload.lastActiveDate as string,
      completedIds: payload.completedIds as string[],
      favoriteIds: payload.favoriteIds as string[],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserProfilePatch(
  uid: string,
  patch: Partial<Pick<CloudUserProfile, 'mode' | 'theme' | 'xp' | 'streakDays' | 'lastActiveDate' | 'completedIds' | 'favoriteIds' | 'displayName'>>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) sanitized.displayName = patch.displayName.slice(0, 100);
  if (patch.mode !== undefined) sanitized.mode = patch.mode;
  if (patch.theme !== undefined) sanitized.theme = patch.theme;
  if (patch.xp !== undefined) sanitized.xp = Math.max(0, Math.min(1000000, Math.round(patch.xp)));
  if (patch.streakDays !== undefined) sanitized.streakDays = Math.max(0, Math.min(10000, Math.round(patch.streakDays)));
  if (patch.lastActiveDate !== undefined) sanitized.lastActiveDate = patch.lastActiveDate.slice(0, 20);
  if (patch.completedIds !== undefined) sanitized.completedIds = patch.completedIds.slice(0, 40);
  if (patch.favoriteIds !== undefined) sanitized.favoriteIds = patch.favoriteIds.slice(0, 40);

  try {
    await updateDoc(ref, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCustomLab(uid: string, bp: CustomLabBlueprint): Promise<string> {
  const labId = safeDocId(bp.id || `lab-${Date.now()}`);
  const path = `users/${uid}/customLabs/${labId}`;
  const ref = doc(db, 'users', uid, 'customLabs', labId);

  const sanitizedFlasks = bp.flasks.slice(0, 4).map((f, i) => ({
    id: `flask-${i}`,
    label: String(f.label || `Flask ${i + 1}`).slice(0, 80),
    formula: String(f.formula || `R${i + 1}`).slice(0, 20),
    liquidColor: safeHex(f.liquidColor, '#06b6d4'),
    hazardType: f.hazardType,
    meterDelta: Number.isFinite(f.meterDelta) ? f.meterDelta : 1,
    volumeAddedMl: Math.max(1, Math.min(100, Number(f.volumeAddedMl) || 20)),
    resultColor: safeHex(f.resultColor, '#38bdf8'),
    reactionEffect: f.reactionEffect,
    funFact: String(f.funFact || '').slice(0, 400),
  }));

  if (sanitizedFlasks.length < 4) return labId;

  const allowedEnvs = new Set([
    'indoor_lab',
    'garden',
    'forest',
    'treehouse',
    'sky',
    'space',
    'underwater',
    'underground',
    'lava',
  ]);
  const safeEnv = bp.environment && allowedEnvs.has(bp.environment) ? bp.environment : 'indoor_lab';

  const payload = {
    ownerId: uid,
    topic: String(bp.topic || bp.title).slice(0, 160),
    domain: bp.domain,
    environment: safeEnv,
    title: String(bp.title).slice(0, 140),
    subtitle: String(bp.subtitle || '').slice(0, 260),
    funIntro: String(bp.funIntro || '').slice(0, 800),
    safetyPosterTitle: String(bp.safetyPosterTitle || 'LAB').slice(0, 24),
    safetyPosterType: bp.safetyPosterType,
    safetyPosterColor: safeHex(bp.safetyPosterColor, '#ea7a09'),
    wallTint: safeHex(bp.wallTint, '#c8d1d9'),
    benchTint: safeHex(bp.benchTint, '#9aaab5'),
    meterLabel: String(bp.meterLabel || 'VAL').slice(0, 12),
    meterUnit: String(bp.meterUnit || '').slice(0, 10),
    meterInitial: Math.max(-10000, Math.min(1000000, Number(bp.meterInitial) || 0)),
    meterMin: Math.max(-10000, Math.min(1000000, Number(bp.meterMin) || 0)),
    meterMax: Math.max(-10000, Math.min(1000000, Number(bp.meterMax) || 100)),
    meterSecondaryLabel: String(bp.meterSecondaryLabel || '').slice(0, 16),
    meterSecondaryInitial: Number.isFinite(bp.meterSecondaryInitial) ? bp.meterSecondaryInitial : 0,
    meterTertiaryLabel: String(bp.meterTertiaryLabel || '').slice(0, 16),
    meterTertiaryUnit: String(bp.meterTertiaryUnit || 'ml').slice(0, 10),
    beakerLiquidColor: safeHex(bp.beakerLiquidColor, '#38bdf8'),
    beakerStartVolumeMl: Math.max(1, Math.min(500, Number(bp.beakerStartVolumeMl) || 100)),
    equation: String(bp.equation || '').slice(0, 240),
    flasks: sanitizedFlasks,
    steps: bp.steps.slice(0, 8),
    quiz: bp.quiz,
    source: bp.source === 'ai' ? 'ai' : 'preset',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
    return labId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadSavedCustomLabs(uid: string): Promise<CustomLabBlueprint[]> {
  const path = `users/${uid}/customLabs`;
  try {
    const q = query(collection(db, 'users', uid, 'customLabs'), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Omit<CustomLabBlueprint, 'id'>;
      return { ...data, id: d.id };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteSavedCustomLab(uid: string, labId: string): Promise<void> {
  const safeId = safeDocId(labId);
  const path = `users/${uid}/customLabs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customLabs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveQuizRecord(
  uid: string,
  record: {
    category: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    score: number;
    total: number;
    xpEarned: number;
  }
): Promise<void> {
  const recordId = safeDocId(`quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `users/${uid}/quizRecords/${recordId}`;
  const ref = doc(db, 'users', uid, 'quizRecords', recordId);
  try {
    await setDoc(ref, {
      ownerId: uid,
      category: String(record.category || 'Lab Quiz').slice(0, 120),
      difficulty: record.difficulty,
      score: Math.max(0, Math.min(100, Math.round(record.score))),
      total: Math.max(1, Math.min(100, Math.round(record.total))),
      xpEarned: Math.max(0, Math.min(500, Math.round(record.xpEarned))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
