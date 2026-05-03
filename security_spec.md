# Firestore Security Specification - Cosmos Kingdom

## 1. Data Invariants
- **Identity Consistency**: Every document in user-owned collections (`users`, `backtests`, `signals`, `hourly_logs`) must have a `userId` field that matches the `request.auth.uid`.
- **Temporal Integrity**: `createdAt` and `updatedAt` must be server-generated (`request.time`).
- **Schema Strictness**: All writes must contain only allowed keys for the specific entity.
- **Relational Integrity**: Sub-resources (if any) must respect parent ownership (not applicable currently as collections are flat).

## 2. The Dirty Dozen (Attack Payloads)
1. **Identity Theft**: Creating a signal with `userId: 'attacker_uid'`.
2. **Schema Poisoning**: Adding `isAdmin: true` to a user document.
3. **Ghost Fields**: Creating a backtest with an extra field `manipulated: true`.
4. **Temporal Fraud**: Setting `createdAt` to a date in the past.
5. **ID Poisoning**: Using a 2KB string as a `backtestId`.
6. **State Hijacking**: Updating a backtest result (they should be immutable).
7. **Public Overwrite**: Overwriting `system_config` with garbage data.
8. **Unverified Write**: Writing to `signals` without an email-verified account.
9. **Query Scraping**: Attempting to list all `users` docs.
10. **Type Mismatch**: Sending `price: "free"` as a string instead of number.
11. **Size Bomb**: Sending a signal with a 1MB `timeframe` string.
12. **Orphaned Writes**: Creating a child document referring to a non-existent parent (if applicable).

## 3. Conflict Report
| Collection | Identity Spoofing | State Shortcutting | Resource Poisoning |
| :--- | :--- | :--- | :--- |
| backtests | Blocked via `userId` check | Immutable after creation | `isValidId` and size checks |
| signals | Blocked via `userId` check | Immutable | `isValidId` and size checks |
| hourly_logs | Blocked via `userId` check | Immutable | `isValidId` and size checks |
| market_status | Currently Public (Weak) | N/A | Schema validation |
| system_config| Currently Public (Weak) | N/A | Schema validation |
| users | Strictly `userId` locked | N/A | Schema validation |
