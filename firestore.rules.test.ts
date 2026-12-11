/**
 * Dirty Dozen Security Rule Verification Specification for Alozaf Store
 * Verifies identity, schema validation, path hardening, and immutability invariants.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Unauthenticated App Create',
    path: '/apps/rogue_app',
    auth: null,
    payload: { name: 'Rogue', category: 'Tools', installUrl: 'https://example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Non-Admin App Create',
    path: '/apps/user_app',
    auth: { uid: 'user1', token: { email: 'user@example.com', email_verified: true } },
    payload: { name: 'User App', category: 'Games', installUrl: 'https://example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified Admin Email Spoof',
    path: '/apps/spoof_app',
    auth: { uid: 'spoof1', token: { email: 'foqrulggkm@gmail.com', email_verified: false } },
    payload: { name: 'Spoof', category: 'Tools', installUrl: 'https://example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow Field Injection',
    path: '/apps/shadow_app',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { name: 'Valid', category: 'Tools', installUrl: 'https://example.com', shadowFlag: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Invalid Category Enum',
    path: '/apps/bad_cat',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { name: 'Bad Cat', category: 'Utilities', installUrl: 'https://example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. JavaScript URI XSS Install URL',
    path: '/apps/xss_app',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { name: 'XSS', category: 'Tools', installUrl: 'javascript:alert(1)' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Invalid Document ID Poisoning',
    path: '/apps/bad$id',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { name: 'Valid', category: 'Tools', installUrl: 'https://example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Client Timestamp Forgery on Create',
    path: '/apps/ts_forge',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { name: 'Forge', category: 'Tools', installUrl: 'https://example.com', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Immutable createdAt Tampering on Update',
    path: '/apps/existing_app',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { createdAt: '2025-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Settings Singleton Bypass',
    path: '/siteSettings/rogue_doc',
    auth: { uid: 'admin1', token: { email: 'foqrulggkm@gmail.com', email_verified: true } },
    payload: { siteName: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Self-Assigned Admin Escalation',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', token: { email: 'attacker@example.com', email_verified: true } },
    payload: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. PII Leak on /admins List',
    path: '/admins',
    auth: { uid: 'user1', token: { email: 'user@example.com', email_verified: true } },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
