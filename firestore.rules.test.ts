/**
 * Security test specification for 환장 온라인 Firestore rules.
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 * Run with @firebase/rules-unit-testing against the local Firestore emulator.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated nickname claim',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: null,
    payload: { ownerId: 'anon', displayName: 'a', createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email claim',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: false },
    payload: { ownerId: 'userA', displayName: 'a', createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'UID spoofing on nickname',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userB', displayName: 'a', createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Orphaned nickname without atomic player doc',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', displayName: 'a', createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned player profile without atomic nickname doc',
    operation: 'create',
    path: '/players/userA',
    auth: { uid: 'userA', emailVerified: true },
    payload: {
      ownerId: 'userA',
      nickname: 'a',
      nicknameKey: 'n_61',
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Mismatched displayName between nicknames and players',
    operation: 'create',
    path: '/players/userA',
    auth: { uid: 'userA', emailVerified: true },
    payload: {
      ownerId: 'userA',
      nickname: 'b',
      nicknameKey: 'n_61',
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow ghost field on player creation',
    operation: 'create',
    path: '/players/userA',
    auth: { uid: 'userA', emailVerified: true },
    payload: {
      ownerId: 'userA',
      nickname: 'a',
      nicknameKey: 'n_61',
      createdAt: 'SERVER_TIME',
      updatedAt: 'SERVER_TIME',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized nickname string',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', displayName: 'a'.repeat(500), createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid document ID poisoning',
    operation: 'create',
    path: '/nicknames/invalid!@#',
    auth: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', displayName: 'a', createdAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: true },
    payload: { ownerId: 'userA', displayName: 'a', createdAt: '2099-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Overwrite or delete existing nickname',
    operation: 'update',
    path: '/nicknames/n_61',
    auth: { uid: 'userA', emailVerified: true },
    payload: { displayName: 'hijacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized list or cross-owner read',
    operation: 'get',
    path: '/players/userB',
    auth: { uid: 'userA', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
];
