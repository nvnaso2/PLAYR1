---
name: Social sign-in identity boundary
description: Durable rules for adding identity providers to PLAYR1's custom account system.
---

Keep provider identities separate from the existing PLAYR1 user record. Resolve a previously linked provider subject first; otherwise link only when the provider supplies the same verified, normalized email. Never overwrite an existing account's role, profile, billing, or password data during sign-in.

For native sign-in, use the system browser and exchange a one-time, short-lived code bound to native PKCE; do not return provider access tokens to the app. Google supports S256 PKCE in this flow. Apple's current web authorization parameters do not list PKCE, so validate Apple state, nonce, issuer, audience, expiry, signature, and verified email instead.

New provider accounts must enter the existing profile/schedule setup before the welcome video and seven-day Hub path. Account deletion must remove linked provider identities.

**Why:** The existing JWT user remains the source of role, billing, profile, and app-session state. Verified-email linking avoids duplicates without letting an unverified provider claim take over an account.

**How to apply:** Follow these boundaries when adding or changing a provider, callback, linking rule, or account-deletion path. See `docs/google-apple-sign-in-setup.md` for provider-console setup.
