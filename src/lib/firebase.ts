import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const NICKNAME_MIN_LENGTH = 1;
export const NICKNAME_MAX_LENGTH = 12;
export const NICKNAME_KEY_REGEX = /^n_[0-9a-f]+$/;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const ANNOUNCEMENT_MAX_LENGTH = 200;

export const ADMIN_EMAIL = 'kmjsla7802@gmail.com';
export const ADMIN_RESERVED_NAME = '개발자';
export const ADMIN_RESERVED_KEY = 'n_eab09cebb09cec9e90';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email === ADMIN_EMAIL);
}

export async function isUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_EMAIL) return true;
  if (!VALID_ID_REGEX.test(user.uid)) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function normalizeDisplayName(raw: string): string {
  return raw.trim().normalize('NFC').slice(0, NICKNAME_MAX_LENGTH);
}

/**
 * Produces a deterministic, collision-free Firestore document ID (n_<hex>)
 * matching ^n_[0-9a-f]+$ (<= 128 chars) by collapsing whitespace and lowercasing.
 */
export function encodeNicknameKey(raw: string): string {
  const canonical = raw.trim().normalize('NFC').toLowerCase().replace(/\s+/g, '');
  if (!canonical) return '';
  const bytes = new TextEncoder().encode(canonical);
  let hex = 'n_';
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, '0');
  }
  return hex;
}

export function validateNickname(
  raw: string,
  allowAdminReserved = false
): {
  valid: boolean;
  displayName: string;
  nicknameKey: string;
  error?: string;
} {
  const displayName = normalizeDisplayName(raw);
  if (displayName.length < NICKNAME_MIN_LENGTH) {
    return { valid: false, displayName, nicknameKey: '', error: '닉네임을 입력해주세요.' };
  }
  if (displayName.length > NICKNAME_MAX_LENGTH) {
    return {
      valid: false,
      displayName,
      nicknameKey: '',
      error: `닉네임은 최대 ${NICKNAME_MAX_LENGTH}자까지 가능합니다.`,
    };
  }
  const nicknameKey = encodeNicknameKey(displayName);
  if (!NICKNAME_KEY_REGEX.test(nicknameKey) || nicknameKey.length < 4 || nicknameKey.length > 128) {
    return { valid: false, displayName, nicknameKey: '', error: '사용할 수 없는 닉네임입니다.' };
  }
  if (nicknameKey === ADMIN_RESERVED_KEY && !allowAdminReserved) {
    return {
      valid: false,
      displayName,
      nicknameKey,
      error: `'${ADMIN_RESERVED_NAME}' 닉네임은 관리자 전용입니다.`,
    };
  }
  return { valid: true, displayName, nicknameKey };
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export interface PlayerIdentity {
  nickname: string;
  nicknameKey: string;
}

export interface AdminPlayerRecord {
  uid: string;
  nickname: string;
  nicknameKey: string;
}

export interface ServerConfig {
  announcement: string;
  expRate: number;
  goldRate: number;
  maintenanceMode: boolean;
}

export const DEFAULT_SERVER_CONFIG: ServerConfig = {
  announcement: '',
  expRate: 1,
  goldRate: 1,
  maintenanceMode: false,
};

export async function loadPlayerProfile(uid: string): Promise<PlayerIdentity | null> {
  if (!VALID_ID_REGEX.test(uid)) return null;
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.nickname === 'string' && typeof data.nicknameKey === 'string') {
      return { nickname: data.nickname, nicknameKey: data.nicknameKey };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkNicknameAvailable(
  raw: string,
  allowAdminReserved = false
): Promise<{
  available: boolean;
  displayName: string;
  nicknameKey: string;
  error?: string;
}> {
  const validation = validateNickname(raw, allowAdminReserved);
  if (!validation.valid) {
    return {
      available: false,
      displayName: validation.displayName,
      nicknameKey: validation.nicknameKey,
      error: validation.error,
    };
  }
  const path = `nicknames/${validation.nicknameKey}`;
  try {
    const snap = await getDoc(doc(db, 'nicknames', validation.nicknameKey));
    return {
      available: !snap.exists(),
      displayName: validation.displayName,
      nicknameKey: validation.nicknameKey,
      error: snap.exists() ? '이미 사용 중인 닉네임입니다. 다른 이름을 입력해주세요.' : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Atomically reserves a globally unique nickname and creates the immutable
 * player identity document in a single Firestore transaction.
 */
export async function reserveNicknameAtomically(
  uid: string,
  raw: string,
  allowAdminReserved = false
): Promise<PlayerIdentity> {
  if (!VALID_ID_REGEX.test(uid)) {
    throw new Error('INVALID_UID');
  }
  const validation = validateNickname(raw, allowAdminReserved);
  if (!validation.valid) {
    throw new Error(validation.error || 'INVALID_NICKNAME');
  }

  const playerRef = doc(db, 'players', uid);
  const nicknameRef = doc(db, 'nicknames', validation.nicknameKey);

  try {
    return await runTransaction(db, async (tx) => {
      const existingPlayer = await tx.get(playerRef);
      if (existingPlayer.exists()) {
        const data = existingPlayer.data();
        if (typeof data.nickname === 'string' && typeof data.nicknameKey === 'string') {
          return { nickname: data.nickname, nicknameKey: data.nicknameKey };
        }
      }

      const existingNick = await tx.get(nicknameRef);
      if (existingNick.exists()) {
        throw new Error('NICKNAME_TAKEN');
      }

      const now = serverTimestamp();
      tx.set(nicknameRef, {
        ownerId: uid,
        displayName: validation.displayName,
        createdAt: now,
      });
      tx.set(playerRef, {
        ownerId: uid,
        nickname: validation.displayName,
        nicknameKey: validation.nicknameKey,
        createdAt: now,
        updatedAt: now,
      });

      return {
        nickname: validation.displayName,
        nicknameKey: validation.nicknameKey,
      };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'NICKNAME_TAKEN') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `nicknames/${validation.nicknameKey}`);
  }
}

export async function loadServerConfig(): Promise<ServerConfig> {
  const path = 'config/server';
  try {
    const snap = await getDoc(doc(db, 'config', 'server'));
    if (!snap.exists()) return { ...DEFAULT_SERVER_CONFIG };
    const d = snap.data();
    return {
      announcement: typeof d.announcement === 'string' ? d.announcement.slice(0, ANNOUNCEMENT_MAX_LENGTH) : '',
      expRate: typeof d.expRate === 'number' ? Math.min(10, Math.max(0.5, d.expRate)) : 1,
      goldRate: typeof d.goldRate === 'number' ? Math.min(10, Math.max(0.5, d.goldRate)) : 1,
      maintenanceMode: Boolean(d.maintenanceMode),
    };
  } catch {
    return { ...DEFAULT_SERVER_CONFIG };
  }
}

export async function saveServerConfig(uid: string, cfg: ServerConfig): Promise<ServerConfig> {
  const path = 'config/server';
  const sanitized: ServerConfig = {
    announcement: cfg.announcement.trim().slice(0, ANNOUNCEMENT_MAX_LENGTH),
    expRate: Math.min(10, Math.max(0.5, Number(cfg.expRate.toFixed(2)) || 1)),
    goldRate: Math.min(10, Math.max(0.5, Number(cfg.goldRate.toFixed(2)) || 1)),
    maintenanceMode: Boolean(cfg.maintenanceMode),
  };
  try {
    await setDoc(doc(db, 'config', 'server'), {
      announcement: sanitized.announcement,
      expRate: sanitized.expRate,
      goldRate: sanitized.goldRate,
      maintenanceMode: sanitized.maintenanceMode,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAllPlayers(maxCount = 50): Promise<AdminPlayerRecord[]> {
  const path = 'players';
  try {
    const q = query(collection(db, path), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        nickname: typeof data.nickname === 'string' ? data.nickname : '',
        nicknameKey: typeof data.nicknameKey === 'string' ? data.nicknameKey : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminDeletePlayerAndNickname(
  playerId: string,
  nicknameKey: string
): Promise<void> {
  if (!VALID_ID_REGEX.test(playerId)) return;
  const playerRef = doc(db, 'players', playerId);
  const nicknameRef = NICKNAME_KEY_REGEX.test(nicknameKey) ? doc(db, 'nicknames', nicknameKey) : null;
  try {
    await runTransaction(db, async (tx) => {
      tx.delete(playerRef);
      if (nicknameRef) {
        tx.delete(nicknameRef);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `players/${playerId}`);
  }
}

export async function adminRenamePlayer(
  playerId: string,
  oldNicknameKey: string,
  newRawName: string
): Promise<PlayerIdentity> {
  const validation = validateNickname(newRawName, true);
  if (!validation.valid) {
    throw new Error(validation.error || 'INVALID_NICKNAME');
  }
  const playerRef = doc(db, 'players', playerId);
  const newNickRef = doc(db, 'nicknames', validation.nicknameKey);
  const oldNickRef =
    NICKNAME_KEY_REGEX.test(oldNicknameKey) && oldNicknameKey !== validation.nicknameKey
      ? doc(db, 'nicknames', oldNicknameKey)
      : null;

  try {
    return await runTransaction(db, async (tx) => {
      const playerSnap = await tx.get(playerRef);
      if (!playerSnap.exists()) {
        throw new Error('PLAYER_NOT_FOUND');
      }
      if (validation.nicknameKey !== oldNicknameKey) {
        const takenSnap = await tx.get(newNickRef);
        if (takenSnap.exists()) {
          throw new Error('NICKNAME_TAKEN');
        }
        tx.set(newNickRef, {
          ownerId: playerId,
          displayName: validation.displayName,
          createdAt: serverTimestamp(),
        });
        if (oldNickRef) {
          tx.delete(oldNickRef);
        }
      }
      tx.update(playerRef, {
        nickname: validation.displayName,
        nicknameKey: validation.nicknameKey,
        updatedAt: serverTimestamp(),
      });
      return {
        nickname: validation.displayName,
        nicknameKey: validation.nicknameKey,
      };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'NICKNAME_TAKEN' || error.message === 'PLAYER_NOT_FOUND')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `players/${playerId}`);
  }
}
