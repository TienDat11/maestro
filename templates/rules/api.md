---
paths:
  - "**/api/**"
  - "**/pages/api/**"
  - "**/app/api/**"
  - "**/services/**"
  - "**/lib/api/**"
---
# API conventions
- REST/route handlers: validate input at boundary, return typed errors
- No secrets in client bundles; server-only env for keys
- Fetch wrappers: timeout + abort controller; no bare fetch without error path
- Prefer server actions / route handlers over ad-hoc client network calls
- Map external DTO → domain type before UI; never leak raw provider shapes
