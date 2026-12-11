# Security Specification — Alozaf Store

## 1. Data Invariants
1. **Catalog Integrity (`/apps/{appId}`)**: Every app document must have a valid alphanumeric/hyphen/underscore document ID (`<= 128` chars), non-empty `name` (`<= 80`), `category` strictly in `['Games', 'Tools']`, valid `installUrl` starting with `http://` or `https://` (`<= 500`), optional `description` (`<= 2000`), optional `iconUrl` (`<= 500`), `createdAt == request.time` on create (immutable thereafter), `updatedAt == request.time`, and `updatedBy == request.auth.uid`.
2. **Storefront Settings Integrity (`/siteSettings/main`)**: Only the singleton document ID `'main'` is allowed. Public visitors may `get` `'main'` to render branding/theme, while only verified admins may `create` or `update` `'main'`. All strings and enum fields (`accentTheme`, `visualStyle`) are strictly bounded.
3. **Admin Access Control (`/admins/{adminUid}`)**: Only the bootstrapped owner (`foqrulggkm@gmail.com` with `email_verified == true`) or existing verified admins in `/admins/{uid}` may write to `/apps`, `/siteSettings/main`, or `/admins`. Regular users cannot self-assign admin privileges or read other admins' PII.
4. **Zero Shadow Fields**: Every write operation enforces strict `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated App Create**: `{ name: "Rogue App", category: "Tools", installUrl: "https://evil.example" }` sent with `auth: null` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated App Create**: Same payload sent by signed-in user `other@example.com` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Payload sent with `auth.token.email = "foqrulggkm@gmail.com"` and `auth.token.email_verified = false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on App**: Admin sends `{ ...validApp, isFeaturedOverride: true, adminSecret: "x" }` -> `PERMISSION_DENIED`.
5. **Invalid Category Enum**: Admin sends `{ ...validApp, category: "Malware" }` -> `PERMISSION_DENIED`.
6. **Javascript URI XSS in Install URL**: Admin sends `{ ...validApp, installUrl: "javascript:alert(1)" }` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Admin creates `/apps/` with a 200-char ID or invalid characters `app$1` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Admin sends `createdAt: new Date(2020, 1, 1)` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Tampering on Update**: Admin attempts to modify `createdAt` during `update` -> `PERMISSION_DENIED`.
10. **Settings Singleton Bypass**: Admin attempts to create `/siteSettings/other_doc` instead of `/siteSettings/main` -> `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: Non-admin user attempts `create` on `/admins/{theirUid}` with `{ email: "attacker@example.com", role: "admin" }` -> `PERMISSION_DENIED`.
12. **PII Leak on `/admins`**: Non-admin signed-in user attempts `list` or `get` on `/admins/someoneElse` -> `PERMISSION_DENIED`.

## 3. Test Runner Reference
See `firestore.rules.test.ts` for payload assertions verifying all 12 cases against the production rules.
