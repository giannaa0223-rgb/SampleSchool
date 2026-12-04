# Maplebrook Calendar Security Specification

## 1. Data Invariants
1. `calendarEvents/{eventId}` documents contain only public event metadata (no PII) and may be read publicly (`get`, `list`) so families viewing the Maplebrook website can see live school dates.
2. Only verified signed-in users (`request.auth.token.email_verified == true`) who are either the bootstrapped administrator (`giannaa0223@gmail.com`) or an active entry in `authorizedTeachers/{teacherKey}` may create, update, or delete `calendarEvents`.
3. `createdByUid` and `createdAt` on `calendarEvents` are immutable after creation; `createdByUid` must match `request.auth.uid` on create, and `createdAt`/`updatedAt` must match `request.time`.
4. `authorizedTeachers/{teacherKey}` contains staff email PII, so `list` is restricted strictly to `isAdmin()`, and `get` is restricted to `isAdmin()` or the verified owner checking their own `teacherKey`. Only `isAdmin()` may create, update, or delete teacher entries.
5. Every document ID must satisfy `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and every string field enforces strict `.size()` bounds and schema `hasAll` / `hasOnly` key checks.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated `create` on `/calendarEvents/evt-1` -> **PERMISSION_DENIED**
2. Non-teacher authenticated user `create` on `/calendarEvents/evt-1` -> **PERMISSION_DENIED**
3. Spoofed unverified email (`email_verified: false`, `email: 'giannaa0223@gmail.com'`) `create` -> **PERMISSION_DENIED**
4. Shadow field injection (`extraAdminFlag: true`) on `/calendarEvents/evt-1` -> **PERMISSION_DENIED**
5. Identity spoofing (`createdByUid: 'someone-else'`) on `/calendarEvents/evt-1` create -> **PERMISSION_DENIED**
6. Client-forged `createdAt` timestamp on create -> **PERMISSION_DENIED**
7. Immortal field mutation (`createdByUid` changed on update) -> **PERMISSION_DENIED**
8. Oversized ID poisoning (`eventId` > 128 chars or invalid characters) -> **PERMISSION_DENIED**
9. Oversized `title` (> 120 chars) or invalid `eventDateIso` format -> **PERMISSION_DENIED**
10. Non-admin teacher attempting `list` on `/authorizedTeachers` -> **PERMISSION_DENIED**
11. Non-admin teacher attempting `create` on `/authorizedTeachers` to escalate another account -> **PERMISSION_DENIED**
12. Non-admin teacher attempting `get` on another teacher's `/authorizedTeachers/{otherKey}` -> **PERMISSION_DENIED**
