# API — Vali-Mail

Base URL (local): `http://localhost:8000`  
Base URL (prod): `https://<api-host>`  
Interactive docs: `GET /docs` (Swagger), `GET /redoc`  
OpenAPI: `GET /openapi.json`

Version prefix for product APIs: **`/api/v1`**

---

## 1. Conventions

| Topic | Rule |
|-------|------|
| Format | JSON request/response (except CSV upload/download) |
| Time | UTC ISO-8601 datetimes |
| Errors | `{ "detail": string \| string[] }` (+ `request_id` on 500) |
| Rate limit | HTTP 429 + `Retry-After` + `retry_after_seconds` |
| Tracing | Echo `X-Request-ID`; clients may send one |
| Auth (prod) | `Authorization: Bearer <api_key>` (planned) |

Status enums:

- Verification: `valid` | `invalid` | `risky` | `unknown`
- Risk: `low` | `medium` | `high` | `unknown`
- SMTP: `accepted` | `rejected` | `unknown` | `blocked` | `timeout` | `skipped`
- Send recommendation: `safe_to_send` | `do_not_send` | `caution`

---

## 2. Health

### `GET /health`

```json
{
  "status": "healthy",
  "service": "vali-mail",
  "version": "1.1.0",
  "smtp_check_enabled": true,
  "environment": "production"
}
```

### `GET /`

Service metadata + links to docs/health.

---

## 3. Verification

### `POST /api/v1/verify`

**Body**

```json
{ "email": "user@example.com" }
```

**Response (shape)** — `VerifyResponse`

- Identity: `email`, `normalized_email`, `account`, `domain`
- Decision: `status`, `sub_status`, `score`, `risk`, `send_recommendation`
- Enrichment: `free_email`, `did_you_mean`, `domain_age_days`, `smtp_provider`, `mx_found`, `mx_record`, `firstname`, `lastname`
- Evidence: `checks` (syntax, domain, mx, disposable, role_based, smtp, catch_all)
- Explainability: `score_reasons[]`, `verification_gates[]`
- `verified_at`

**Errors:** `422` validation, `429` rate limit, `500` unexpected

---

## 4. Bulk

### `POST /api/v1/bulk`

- `multipart/form-data` with CSV file
- Limits (config): `bulk_max_rows` (1000), `bulk_max_file_mb` (5)

**Response**

```json
{
  "job_id": "uuid",
  "status": "pending",
  "total": 90,
  "unique_total": 90,
  "duplicates_removed": 10,
  "message": "..."
}
```

### `GET /api/v1/bulk/{job_id}`

Progress + counters + `progress_percent` + `download_ready`.

### `GET /api/v1/bulk/{job_id}/download`

CSV download when complete.

---

## 5. History & stats

### `GET /api/v1/history`

Query params: pagination (`limit`, `offset` / page — see router).  
Returns list of recent verifications.

### `GET /api/v1/stats`

Dashboard aggregates (totals by status, etc.).

---

## 6. Services suite

Prefix: `/api/v1/services`

| Method | Path | Body | Purpose |
|--------|------|------|---------|
| POST | `/server-test` | `{ "domain" }` | SPF/DKIM/DMARC-oriented auth check |
| POST | `/dmarc` | `{ "domain" }` | DMARC monitor |
| POST | `/blacklist` | `{ "target" }` | Blacklist signals |
| POST | `/finder` | `{ first_name, last_name, domain }` | Candidate emails |
| POST | `/activity` | `{ "email" }` | Activity estimate from validation signals |

All return JSON; `400` when domain/input invalid (`ok: false` mapped to HTTP error where applicable).

---

## 7. Error model

| Code | When |
|------|------|
| 400 | Domain/service input invalid |
| 422 | Pydantic/body validation |
| 429 | Rate limit exceeded |
| 404 | Unknown job id (bulk) |
| 500 | Unhandled; includes `request_id` |

Example 429:

```json
{
  "detail": "Rate limit exceeded. Please retry in a minute.",
  "retry_after_seconds": 12
}
```

Headers: `Retry-After: 12`

---

## 8. CORS

Allowed origins from:

- `FRONTEND_ORIGIN`
- `FRONTEND_ORIGINS` (comma-separated)
- localhost Vite defaults in code

Exposed headers: `X-Request-ID`, `X-Response-Time-ms`, `Retry-After`

---

## 9. Production API roadmap

1. **Auth** — API keys / JWT on all `/api/v1/*` except health
2. **Idempotency-Key** for verify (optional)
3. **Webhooks** — `bulk.completed`, `quota.exceeded`
4. **Versioning** — keep `/v1` stable; add `/v2` only for breaking changes
5. **OpenAPI** — publish public docs site; redact internal fields if needed
6. **SDKs** — thin TypeScript + Python clients generated from OpenAPI

---

## 10. Example (PowerShell)

```powershell
curl -X POST https://vali-mail-api.fly.dev/api/v1/verify `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_KEY" `
  -d "{\"email\": \"hello@example.com\"}"
```

Frontend sets base URL via `VITE_API_BASE_URL` (no trailing slash).
