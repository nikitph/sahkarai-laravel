# Architecture

## Product flow

The individual user path is:

`authenticated route → policy → controller → action / query service → transactional write → queued side effect → Inertia response`

Registration can also branch directly into organization setup:

`create identity + choose organization plan → create owned organization → activate or open checkout for 2–25 seats → manage invitations`

Free individual accounts retain the separate option to create an organization plan later from billing.

Controllers validate and shape HTTP responses. Stateful domain transitions live in actions or jobs. External provider calls live behind AI agents or the billing gateway.

The public homepage (`/`) is a static Inertia page. Its News tabs show a fixed snapshot taken when the circulars archive was retired; nothing feeds them.

## Resources (gated PDF downloads)

`/resources` lists published PDFs. Downloading one requires a name, email and phone:

`Download → lead modal → POST /resources/leads (validate, upsert lead by email, set encrypted 30-day cookie) → GET /resources/{slug}/download (policy → resolve lead from cookie → log download → stream file)`

- `resource_files`, `resource_leads` and `resource_downloads` are platform-owned, not tenant data: there is no `organization_id`, every visitor sees the same published set, and only SaaS admins manage files (`/ops/resources`) or read leads (`/ops/leads`, CSV export).
- The lead cookie holds only the lead ID inside Laravel's encrypted cookie, so it cannot be forged. "Not you?" expires the cookie; the lead row stays.
- A download without a valid lead cookie redirects to `/resources?download={slug}`, which reopens the form. Drafts return 404 to everyone but admins.
- Uploads are content-sniffed PDFs up to 25 MB with optional 4 MB covers, stored on the `sahkarai.storage_disk` disk under `resources/`. Uploads, edits, deletions and lead exports are audited.
- Lead details are personal data. The CSV export prefixes cells that start with `= + - @` so visitor-typed text never runs as a spreadsheet formula.

## Ownership and authorization

Product data is user-owned. Individual subscriptions, notifications and their deliveries are reached through their owning user or protected by policies. SaaS admins receive operations metadata but cannot impersonate users.

Organization subscriptions activate the initializer's tenant foundation. An organization selects one paid tier for 2–25 seats; the owner consumes the first seat, and pending invitations reserve capacity. Owners manage billing, while owners and admins may invite, change roles, cancel invitations, and remove non-owner members. `TenantContext`, tenant model scopes, policies, and cross-tenant denial tests protect organization seat data. Individual-to-organization subscription transitions are deliberately not implemented.

## Data invariants

- Razorpay events are signature-verified and deduplicated before state transitions.
- In-app/email delivery attempts are recorded independently.
- New in-app notifications broadcast after commit only on the owning user's authenticated Reverb private channel; Echo refreshes the open centre, updates the unread badge and shows an application-wide toast. Public socket coordinates are shared at request time so the immutable frontend image is environment-independent.
- Tenant-owned uniqueness includes `organization_id`.

## AI boundary

AI calls go through Laravel AI SDK agents. The only agent today is `ProviderProbeAgent`, which `sahkarai:providers:verify` uses to confirm the configured provider can stream.

## Billing boundary

Razorpay is authoritative for activation and renewal. Local checkout requests never grant access. Signed lifecycle webhooks activate tiers and record failures. Downgrades are queued until the paid-period anniversary. A daily reconciliation job records drift and alerts ops. Tiers carry no product entitlements yet; the circulars entitlements (interpretations, chat, uploads, videos) and the chat-credit ledger were removed with that product.

Organization billing applies these discount bands: 2–5 seats receive 5%, 6–10 receive 10%, 11–15 receive 15%, 16–20 receive 20%, and 21–25 receive 25%. Prices and discounts are snapshotted locally in integer paise/basis points. While provider checkout is not implemented, `ORGANIZATION_BILLING_RAZORPAY_ENABLED=false` auto-approves organization purchases and activates seats immediately. The retained provider path uses the same paid plan IDs with Razorpay subscription `quantity` and configured offers, and restores signed-webhook authority when explicitly enabled.

## Retired circulars product

The regulatory archive, ingestion, interpretations, document chat, credits, issue reports and explainer videos moved to Vaarta and their code was removed. Their tables (`regulatory_documents`, `document_versions`, `interpretations`, `chats`, `chat_messages`, `credit_ledger`, `poll_runs`, `extraction_attempts`, `issue_reports`, `document_views`, `notification_preferences`, `explainer_videos`) and the `users.credits_*` columns stay in production, untouched, until a separate migration drops them. Their stored originals remain on the storage volume. User-owned rows cascade or null out when an account is purged. Do not build on these tables.

## Runtime topology

The lean immutable application image runs four roles with different commands:

- web: FrankenPHP/Inertia requests and streaming responses
- worker: mail, billing, and cleanup jobs
- scheduler: billing transitions, reconciliation, and purges
- reverb: WebSocket transport

PostgreSQL stores application state; Redis backs queues/cache. The frozen multi-arch runtime is `ghcr.io/nikitph/laravel-runtime:1.0.0`. Classic FrankenPHP mode is deliberate until concurrent request-state isolation is separately proven. Stored files live on the disk named by `REGULATORY_STORAGE_DISK` (the variable keeps its historical name), mounted into every app role.

## Deployment boundary

Production infrastructure is declared with OpenTofu, host configuration is
converged with Ansible, and Kamal deploys the immutable runtime roles. A
verified merge to `main` is the application deployment trigger.
Infrastructure changes pass through a separately protected GitHub Environment
before apply. `/up` is process liveness; `/ready` verifies PostgreSQL,
Redis/cache, and the configured storage disk. See
`docs/DEPLOYMENT-AUTOMATION.md` for provisioning, recovery, required secrets,
and Laravel repository onboarding.
