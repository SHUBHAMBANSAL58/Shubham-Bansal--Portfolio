# Security Specification & Hardened Firestore Rules Verification

## 1. Data Invariants & Access Model

- **Owner Identity**: Only the verified portfolio owner (`request.auth != null && request.auth.token.email == 'bansalshubham182@gmail.com' && request.auth.token.email_verified == true`) is authorized to perform Admin CMS mutations (`create`, `update`, `delete`), view non-published drafts/hidden/archived items, view backup snapshots, manage contact inquiry statuses, or delete contact submissions.
- **Public Read Isolation**: Unauthenticated visitors and non-owner signed-in users can ONLY `get` or `list` published items (`resource.data.status == 'published'`) or explicitly non-hidden GitHub repos (`resource.data.hidden == false`), public active resume assets (`resource.data.isActive == true`), public `cmsSiteConfig`, and public `projectViews`. Draft, hidden, archived, and backup records are denied at the database rule level.
- **PII Protection (`contactMessages` & `users`)**: Contact inquiries contain sender email and private inquiry text. Only the verified owner or the original authenticated `senderId` may read `contactMessages`. Unauthenticated visitors may ONLY `create` with forced initial `status == 'unread'` and `createdAt == request.time`, and CANNOT update or delete messages.
- **ID Poisoning & Payload Exhaustion Prevention**: Every single-document operation validates `isValidId(docId)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars). Every string and array enforces explicit `.size()` bounds so documents never exceed Firestore safety thresholds.
- **Strict Validation Helpers on Both Create & Update**: Every writable collection uses a standalone `isValid*(data)` blueprint on both `create` and `update`, plus explicit `affectedKeys().hasOnly(...)` and immutable field checks (`createdAt`, `senderId`, `uid`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Unverified Admin Email Spoof**: Signed-in user with `token.email == 'bansalshubham182@gmail.com'` and `token.email_verified == false` tries to write `/cmsProjects/p1` -> **DENIED**.
2. **Non-Owner Authenticated Write**: Any signed-in Google user with email `'attacker@example.com'` tries to update `/cmsSiteConfig/main` -> **DENIED**.
3. **Public Draft Scrape (`allow list`)**: Unauthenticated client executes `getDocs(collection(db, 'cmsProjects'))` without `where('status', '==', 'published')` -> **DENIED** because `allow list` evaluates `resource.data.status == 'published'`.
4. **Private Contact List Leak**: Signed-in non-owner tries `getDocs(collection(db, 'contactMessages'))` -> **DENIED** unless filtered strictly to `resource.data.senderId == request.auth.uid`.
5. **Contact Status Escalation on Create**: Visitor submits `/contactMessages/msg_1` with `status: 'replied'` or `adminNote: 'hacked'` -> **DENIED** (must start with `status == 'unread'` and no `adminNote`).
6. **Shadow Ghost Field Injection**: Malicious request includes undocumented field `isAdmin: true` in `/users/{uid}` or `/cmsProjects/p1` -> **DENIED** by `data.keys().hasOnly(...)`.
7. **ID Poisoning Attack**: Attacker tries to write `/contactMessages/invalid$id..or.1kb` -> **DENIED** by `isValidId(messageId)`.
8. **Timestamp Backdating Attack**: Visitor submits `/contactMessages/msg_2` with `createdAt` set to past client timestamp instead of `serverTimestamp()` (`request.time`) -> **DENIED**.
9. **View Counter Decrement Attack**: Visitor tries updating `/projectViews/skillsync-ai` to reset `views: 0` below `existing().views` -> **DENIED**.
10. **Self-Privilege Profile Escalation**: Visitor tries creating `/users/{uid}` with another user's `uid` or updating `email`/`createdAt` -> **DENIED**.
11. **Public Snapshot Exposure**: Visitor attempts reading `/cmsSnapshots/snap_1` -> **DENIED** (`isAdmin()` only).
12. **Oversized Resume Asset DoS**: Client attempts writing `/cmsResumeAssets/bad` with `dataUrl` exceeding `950000` characters or invalid MIME type -> **DENIED**.
