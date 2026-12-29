# Security Specification — Badanie motywacji pracowników (Urząd Miejski w Parczewie)

## 1. Data Invariants

1. **Zero PII in Anonymous Responses**: A `survey_responses/{responseId}` document must contain strictly the 17 enum question fields (`q1`–`q17`), `schemaVersion` (`1`), and server-assigned `submittedAt` (`request.time`). No extra or shadow fields (`email`, `uid`, `name`, `ip`, `userAgent`) are permitted.
2. **Strict Enum Allow-Lists**: Each answer field must be a string within its maximum byte length and belonging exclusively to the exact option set defined in the questionnaire (`firebase-blueprint.json`).
3. **Immutable Submissions**: Once created, a `survey_responses` document can never be modified (`allow update: if false`).
4. **Confidentiality of Results**: Only verified researchers (`request.auth.token.email_verified == true` and either primary admin `admin@sosw.eu` or listed in `researchers/{email}`) may `get` or `list` survey responses. Respondents cannot read any submitted responses.
5. **Strict List Query Boundary**: `allow list` on `survey_responses` enforces `resource.data.schemaVersion == 1` in addition to `isResearcher()`.
6. **Privilege Escalation Prevention**: Only `isPrimaryAdmin()` (`admin@sosw.eu` with `email_verified == true`) may create, list, or delete `researchers` records, and `role` is restricted to `'researcher'`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)

1. **Shadow/PII Field Injection**: `survey_responses/abc123` create containing `q1..q17`, `schemaVersion: 1`, `submittedAt: serverTimestamp()`, plus `"email": "jan@parczew.pl"`.
2. **Missing Required Question**: `survey_responses/abc124` create missing `q17`.
3. **Invalid Enum Value**: `survey_responses/abc125` create with `"q1": "inne"`.
4. **Type Confusion on Answer**: `survey_responses/abc126` create with `"q14": true`.
5. **Client-Forged Timestamp**: `survey_responses/abc127` create with `"submittedAt": "2020-01-01T00:00:00Z"`.
6. **Schema Version Spoof**: `survey_responses/abc128` create with `"schemaVersion": 2`.
7. **ID Poisoning**: `survey_responses/{150-char-invalid-id}` create with spaces/symbols.
8. **Unauthorized Anonymous Read**: Unauthenticated `get` or `list` on `survey_responses`.
9. **Unauthorized Authenticated Read**: Signed-in non-researcher Google account (`random@example.com`) `list` on `survey_responses`.
10. **Email Spoofing Attack**: Signed-in account with `email: "admin@sosw.eu"` and `email_verified: false` reading `survey_responses`.
11. **Response Tampering**: Even `admin@sosw.eu` calling `update` on an existing `survey_responses` document.
12. **Self-Assigned Researcher Role**: Non-admin authenticated user writing to `researchers/attacker@example.com` with `role: "researcher"`.
