# Webhook design

The schema contains a provider-scoped unique webhook event ID, raw validated JSON payload, processing status, retry count and timestamps. The intended order is: verify a raw-body HMAC in constant time, persist the deduplicated event, commit, enqueue processing through outbox, then apply only legal non-stale state transitions in an idempotent consumer.

The endpoint, signature verification, retry worker and inspection UI are not implemented yet. Do not configure Razorpay webhooks to this application until that work is completed.
