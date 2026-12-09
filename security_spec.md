# CampusFind AI — Firestore Security Specification

## 1. Data Invariants
1. **Identity Integrity**: Every user profile (`/users/{userId}`), item report (`/items/{itemId}`), item contact (`/item_contacts/{itemId}`), and ownership claim (`/claims/{claimId}`) must bind its owner/reporter/claimant UID strictly to `request.auth.uid` on creation and preserve it immutably on updates.
2. **No Self-Assigned Admin Roles**: Users creating `/users/{userId}` must have `role == 'student'` and may never escalate `role` to `'admin'`. Only verified administrators (bootstrapped admin email with `email_verified == true` or registered in `/admins/{uid}`) can perform admin transitions or manage `/admins`.
3. **PII Isolation**: Reporter phone numbers and contact emails live strictly in `/item_contacts/{itemId}` and `/users/{userId}`, never in `/items/{itemId}`. Non-owners and non-admins cannot read `/item_contacts`, `/users`, or another student's `/claims`.
4. **Atomic Contact Pairing**: Creating `/item_contacts/{itemId}` requires the corresponding `/items/{itemId}` document to exist in the same write batch (`existsAfter`).
5. **Temporal Integrity & Terminal State Locking**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. Claims cannot be edited by students once no longer `'pending'`, and `'returned'` items/claims are locked against non-admin edits.
6. **Bounded Fields & IDs**: All document path variables are validated with `isValidId()`, every string enforces `.size()` bounds matching `firebase-blueprint.json`, and arrays (`matchingAttributes`, `differences`) are bounded (`size() <= 15`) with first-element type validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Escalation on Registration**: Creating `/users/attacker` with `{ role: 'admin', ... }` -> DENIED.
2. **Email Spoofing Admin Bypass**: Request with `request.auth.token.email == 'shivanidupati@gmail.com'` but `email_verified == false` -> DENIED.
3. **Shadow Update / Ghost Field**: Updating `/items/{id}` with an extra undocumented field `isVerifiedByAdmin: true` -> DENIED by `affectedKeys().hasOnly(...)` and `keys().hasOnly(...)`.
4. **Identity Spoofing on Report Creation**: Creating `/items/{id}` with `reporterId: 'victim_uid'` when authenticated as `'attacker_uid'` -> DENIED.
5. **PII Scraping on Item Contacts**: Authenticated student reading `/item_contacts/{otherItemId}` -> DENIED.
6. **PII Scraping on Other Claims**: Authenticated student reading or listing `/claims` where `claimantId != request.auth.uid` -> DENIED.
7. **State Shortcutting on Claim**: Student creating `/claims/{id}` with `status: 'approved'` instead of `'pending'` -> DENIED.
8. **Claim Tampering After Review**: Student updating `/claims/{id}` when `existing().status == 'approved'` or attempting to modify `status` or `adminNotes` -> DENIED.
9. **Resource Poisoning via Oversized ID**: Writing `/items/aaaaa... (200 chars)` -> DENIED by `isValidId()`.
10. **String/Array Exhaustion**: Writing `/items/{id}` with `description` > 1500 chars or `/matches/{id}` with `matchingAttributes.size() > 15` -> DENIED.
11. **Timestamp Forgery**: Creating `/items/{id}` with backdated `createdAt` not equal to `request.time` -> DENIED.
12. **Orphaned Claim / Contact**: Creating `/claims/{id}` referencing a non-existent `itemId`, or `/item_contacts/{id}` without its `/items/{id}` -> DENIED.
