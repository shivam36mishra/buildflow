# MongoDB collections

- users: account identity, unique email, hashed password (excluded from normal reads), role, display designation, theme, preferences, tokenVersion, timestamps.
- sessions: hashed random JWT ID, owner -> users ObjectId, expiry timestamp (TTL index). Raw JWTs are never stored; logout deletes the session, password changes invalidate all older session versions.
- projects: owner -> users ObjectId; name, location, progress, budget text, timeline, status, timestamps.
- workers: owner -> users ObjectId; projectId -> projects ObjectId; name, role, phone, location, status, attendance, timestamps.
- schedules: owner -> users ObjectId; projectId -> projects ObjectId; workerId -> workers ObjectId; task, date, time, status, timestamps.
- expenses: owner -> users ObjectId; projectId -> projects ObjectId (optional for legacy records, required for new writes), date, description, category, amount, status, timestamps; indexed by owner and projectId.
- No duplicate reports collection: /api/reports returns current source records. Settings are fields on users.

Assignment references are validated against the owner's records when creating/updating. Deletion of referenced projects/workers is blocked in normal CRUD operations (not a distributed transaction).
