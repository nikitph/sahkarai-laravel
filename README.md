# SahkarAI

SahkarAI is the intelligence layer for India's credit cooperatives, simplifying compliance, taxation, cybersecurity and capacity-building.

This repository is the product application generated from the company Laravel initializer. It runs on the frozen multi-arch `ghcr.io/nikitph/laravel-runtime:1.0.0` image with PostgreSQL, Redis queues, Reverb, and separate web/worker/scheduler roles.

The original circulars product (regulatory archive, interpretations, document chat, explainer videos) moved to Vaarta and was removed from this codebase in December 2026. Its database tables and stored files remain in production until a separate migration drops them. What remains is the product foundation new SahkarAI products build on.

## Start locally

Docker Desktop is the only prerequisite:

```bash
./bin/setup
```

Open `http://localhost:8002` and sign in with one of the seeded accounts:

| Account | Password | Access |
|---|---|---|
| `demo@example.com` | `password` | Tier 2 member |
| `admin@example.com` | `password` | SaaS operations |

## What the foundation provides

- the public homepage at `/`
- `/resources`: published PDFs that unlock after a visitor leaves name, email and phone; admins upload files at `/ops/resources` and read or export leads at `/ops/leads`
- registration, sign-in, passkeys, two-factor authentication, and password reset
- organizations, memberships, invitations, roles, and tenant isolation through `TenantContext`
- Free, Insight, Intelligence, and Personalized tiers; individual and 2–25 seat organization plans
- Razorpay checkout seams, signed/idempotent webhooks, queued downgrades, failed-renewal handling, and reconciliation
- real-time in-app notifications on each user's private Reverb channel, with delivery logs
- an operations dashboard for billing drift alerts and user lookup
- a 30-day account deletion grace period with signed restoration and scheduled hard deletion/anonymization

Tier entitlements belonged to the circulars product and are deliberately empty until the new products define them.

## External configuration

Copy `.env.example` to `.env`. The integrations needed for live end-to-end testing are:

```dotenv
DEEPSEEK_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
RAZORPAY_TIER_1_PLAN_ID=
RAZORPAY_TIER_2_PLAN_ID=
RAZORPAY_TIER_3_PLAN_ID=
ORGANIZATION_BILLING_ENABLED=true
ORGANIZATION_BILLING_RAZORPAY_ENABLED=false
RAZORPAY_ORG_OFFER_5_ID=
RAZORPAY_ORG_OFFER_10_ID=
RAZORPAY_ORG_OFFER_15_ID=
RAZORPAY_ORG_OFFER_20_ID=
RAZORPAY_ORG_OFFER_25_ID=
```

## Common commands

```bash
./bin/setup              # build, migrate, seed, and boot the stack
composer verify          # format, static analysis, tests, and production build
php artisan test         # backend suite
npm run types:check
```

Workers must be running for mail, billing reconciliation, and account cleanup. The scheduler dispatches billing transitions, reconciliation, and expired-account purges.

## Architecture

Read [docs/START-HERE.md](docs/START-HERE.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing a domain boundary. Use `Projects` as the reference vertical slice for new tenant-owned modules.

## Production

The Dockerfile produces a lean immutable application image without Node, development dependencies, or `.env`. Kamal runs it as web, worker, scheduler, and Reverb roles. The DigitalOcean configuration is under `config/deploy.yml` and `config/deploy.reverb.yml`.

OpenTofu provisions DigitalOcean, Ansible configures the Docker host, and a
verified merge to `main` drives the protected production workflow. Read
[Reproducible production deployment](docs/DEPLOYMENT-AUTOMATION.md) before
changing infrastructure, deployment secrets, storage, or recovery behavior.

```bash
kamal accessory boot redis
kamal deploy --version=<version> --skip-push
kamal deploy -c config/deploy.reverb.yml --version=<version> --skip-push
```

The Redis accessory supplies queues, cache, and isolated migration locks; PostgreSQL remains the durable application database. Classic FrankenPHP mode remains deliberate. Secrets belong in the gitignored `.kamal/secrets` file or the deployment secret store, never in an image layer.

After placing DeepSeek and Razorpay test credentials in the environment, run the read-only live provider gate before enabling traffic:

```bash
php artisan sahkarai:providers:verify
```
