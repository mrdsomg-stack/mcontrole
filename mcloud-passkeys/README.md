# MCONTROLE 2.1 — Passkeys (integration candidate; not deployed)

The main repository only contains the web client. The actual mcloud-api Cloudflare Worker, auth DB schema, session minting and password verification code were not available. Do NOT replace that worker with this module or enable capabilities until integrated and tested.

## What is implemented in this branch

- Browser login via WebAuthn with user verification, support for Android, iOS and password/PIN where the device chooses it. No local credentials or session token are minted by the browser. Existing login remains unchanged.
- Enrollment and revocation after password confirmation, list scoped to the current session; compatibility with older browsers lacking WebAuthn JSON helpers.
- Additive D1 migration and server module using SimpleWebAuthn, with short-lived single-use challenges, origin/RP validation, UV requirement, ownership checks, and fail-closed default.
- No automatic lock is enabled. It requires a separate review of pending financial changes and the existing session expiry policy.

## Required integration in the actual Worker

1. Export/version the existing Worker (without API tokens, secrets, user data or DB dumps). Confirm production web origin and actual auth database binding; do not use the Telegram database. Keep a backup. Apply the additive SQL migration in staging first.
2. Install an audited, locked version of @simplewebauthn/server matching the API (v13.3.x or a verified later compatible version) in the backend project. Check runtime and Workers compatibility, npm audit and build. Import createPasskeyHandler from worker.mjs; configure exact HTTPS origin (no trailing slash), RP ID equal to the hostname, existing DB binding. Route this prefix before generic auth routing, including OPTIONS. Leave enabled:false until ready.
3. Implement the five adapter methods with the actual auth implementation. Never trust userId from a request body. requireSession(request) validates active, unexpired Bearer session and returns {sessionId,user:{id,email,name}} or null. verifyPassword(session,password) uses existing password verifier; rateLimit(request,route) uses real per-IP/account limits shared across instances, including invalid requests. Do not log passwords, tokens, challenge responses or credential contents. Enforce request size at the Worker edge; do not enable CORS for wildcard origin. 
4. issuePasskeySession({request,userId,credentialId,previousCounter,newCounter}) must atomically check key ownership/existence and active account, compare-and-update counter and last_used_at, and insert the same type of session as password login, with a credential ID provenance field; return {token,user} only after successful commit. Use existing secure random token/hash/expiry rules. Never issue a session if update fails. Handle zero counters correctly (valid synced passkeys may always return 0). Implement an atomic revokePasskey({request,userId,credentialId}) that removes the owned key AND invalidates every session minted by that key. Both operations must coordinate on the same DB/transaction to avoid revoke/login races. Account deletion, password reset/security recovery, session invalidation and password changes must invalidate relevant enrollment challenges and apply the chosen explicit passkey/session revocation policy; prevent a deleted or recycled user ID from inheriting old keys. Validate auth/session freshness again immediately before committing enrollment. Do not enable until these invariants hold. No new session format or parallel auth service.
5. Run all integration tests before enabling the capability. The frontend hides login by passkey unless GET /v1/auth/passkeys/capabilities returns {enabled:true,version:1}. Never merge or deploy as working without the server tests. Deploy backend first, then frontend and enable only after staging succeeds.

## Mandatory tests (real browser plus Worker/D1)
- Accounts A/B: enroll separately using real current passwords; login with no email/password; list and revoke only own credentials; wrong password, missing session, invalid origin/RP ID, forged signatures and absent UV must fail.
- Expired, replayed, wrong-kind and wrong-session challenges, concurrent verify, revoke/login races, deleted/suspended accounts, wrong userHandle, invalid credential ID and duplicate enrollment must fail.
- Valid zero and monotonic counters; reject rollback. Confirm session token format, lifetime, logout, password recovery, data isolation, rate limiting, no token/sensitive data logged, HTTPS/CORS preflight.
- Test Android Chrome PWA and iPhone Safari PWA (Face ID/Touch ID/PIN depends on device). Test password fallback, cancellation, no screen lock, network interruption, updates, and login from PC. Check pending data and session switching do not lose or leak financial records.
- Auto-lock: design a session-based idle/reauth policy, with safe handling of unsynced data, not merely a visual overlay. Do not claim it's supported until implemented and tested.

Reference: https://simplewebauthn.dev/docs/13.3.x/packages/server/ and https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API
