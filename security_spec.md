# Security Specification — 환장 온라인 (Nickname Registry)

## 1. Data Invariants
1. Every document in `/nicknames/{nicknameKey}` has an immutable `ownerId` equal to the creator's `request.auth.uid`, a `displayName` of 1–12 characters, and `createdAt == request.time`.
2. A nickname document ID (`nicknameKey`) must strictly match `^n_[0-9a-f]+$` (max length 128) and be created atomically alongside `/players/{request.auth.uid}` via `getAfter(...)`.
3. Every document in `/players/{playerId}` requires `playerId == request.auth.uid`, `ownerId == request.auth.uid`, a matching `nickname` and `nicknameKey`, and `getAfter(/databases/$(database)/documents/nicknames/$(incoming().nicknameKey))` pointing back to the same `ownerId` and `nickname`.
4. Once claimed, neither `/nicknames/{nicknameKey}` nor `/players/{playerId}` can be updated or deleted by any client (permanent uniqueness and immutability).
5. `list` queries are forbidden on both `/nicknames` and `/players` to prevent nickname scraping and user enumeration.
6. All writes require verified authenticated users (`request.auth != null && request.auth.token.email_verified == true`).
7. Private player profile reads (`get`) are restricted strictly to the owner (`playerId == request.auth.uid`).

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated nickname claim**: `request.auth = null`, create `/nicknames/n_61` -> `PERMISSION_DENIED`.
2. **Unverified email claim**: `email_verified = false`, create `/nicknames/n_61` -> `PERMISSION_DENIED`.
3. **UID spoofing on nickname**: `auth.uid = 'userA'`, payload `{ ownerId: 'userB', displayName: '용사', createdAt: now }` -> `PERMISSION_DENIED`.
4. **Orphaned nickname (missing atomic player doc)**: create `/nicknames/n_61` without writing `/players/userA` in the same batch/transaction -> `PERMISSION_DENIED`.
5. **Orphaned player profile (missing atomic nickname doc)**: create `/players/userA` without writing `/nicknames/{nicknameKey}` in the same batch/transaction -> `PERMISSION_DENIED`.
6. **Mismatched display name between docs**: `/nicknames/n_61.displayName = '영웅'`, `/players/userA.nickname = '마왕'` -> `PERMISSION_DENIED`.
7. **Shadow ghost field**: create `/players/userA` with extra `{ isAdmin: true }` -> `PERMISSION_DENIED`.
8. **Oversized nickname (1MB string)**: create `/nicknames/n_61` with `displayName: 'a'.repeat(500)` -> `PERMISSION_DENIED`.
9. **ID poisoning**: create `/nicknames/../../admin` or `/nicknames/invalid!@#` -> `PERMISSION_DENIED`.
10. **Client-forged timestamp**: create `/nicknames/n_61` with `createdAt: Timestamp(2099-01-01)` -> `PERMISSION_DENIED`.
11. **Overwrite / hijack existing nickname**: update or delete `/nicknames/n_61` owned by `userB` -> `PERMISSION_DENIED`.
12. **Scrape / list collection**: `list` on `/nicknames` or `/players`, or `get /players/userB` as `userA` -> `PERMISSION_DENIED`.
