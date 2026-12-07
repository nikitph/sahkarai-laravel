# Start here

SahkarAI is a product application, not a generic starter. The circulars product that first shipped here moved to Vaarta and was removed in December 2026; this repository is now the foundation for SahkarAI's next products.

1. Run `./bin/setup`.
2. Open `http://localhost:8002`; use `demo@example.com` / `password` for a Tier 2 member or `admin@example.com` / `password` for ops.
3. Read `docs/ARCHITECTURE.md`. The feature tests are the behavioural contract until a new product specification exists.
4. Put domain behavior in actions/jobs and keep authorization in policies or the admin middleware. Follow the `Projects` slice for new tenant-owned modules.
5. Preserve user ownership, tenant isolation, and webhook idempotency.
6. Run `composer verify` before committing.

For live AI/payment work, add the DeepSeek and Razorpay values documented in `.env.example`, then run `php artisan sahkarai:providers:verify`. The command streams through a Laravel AI SDK agent and makes read-only Razorpay plan lookups. Never insert provider calls directly in controllers: AI calls go through Laravel AI SDK agents; payment state changes are confirmed by signed Razorpay webhooks.
