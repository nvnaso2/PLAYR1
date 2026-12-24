# Google and Apple sign-in setup

The app keeps its existing email/password accounts and adds Google and Apple as linked sign-in methods. Provider identity records are separate from the user profile, and an identity is linked to an existing account only when the provider returns a verified matching email. New provider accounts start the existing profile-and-schedule setup, welcome video, and seven-day Hub path.

On iOS, the app opens provider authorization with Capacitor Browser, receives `playr1://auth-callback` through Capacitor App, then exchanges a one-time PKCE-protected code with the server. Google uses S256 PKCE. Apple's current web authorization parameter list does not include PKCE, so Apple uses one-time state, nonce validation, signed identity-token validation, and a short-lived server-side callback code. The existing Google Calendar callback remains separate at `/api/auth/google/callback`.

## Apple Developer setup

1. In **Certificates, Identifiers & Profiles → Identifiers**, open the App ID `com.playr1.training` and enable **Sign in with Apple** and **Associated Domains**. Confirm the app's Xcode target uses the same Team and bundle identifier.
2. In Xcode, enable **Sign in with Apple** and **Associated Domains** for the `App` target. The project entitlement file already includes both capabilities and keeps the existing push entitlement unchanged.
3. Create a **Services ID** for web sign-in, associate it with the primary App ID `com.playr1.training`, and enable **Sign in with Apple**.
4. In the Services ID's web authentication configuration, add the domain `playr1basketball.replit.app` and the return URL:
   `https://PLAYR1Basketball.replit.app/api/auth/apple/callback`
5. For the current development preview, add `1c84d0cc-428f-49ee-b59e-eeb7b2f6becf-00-7y3ooi9etswa.janeway.replit.dev` and this return URL if you want to test Apple sign-in before publishing:
   `https://1c84d0cc-428f-49ee-b59e-eeb7b2f6becf-00-7y3ooi9etswa.janeway.replit.dev/api/auth/apple/callback`
   The app uses `PUBLIC_AUTH_BASE_URL` to override the callback origin in a nonstandard environment.
6. Create a **Sign in with Apple** key associated with the app, download its `.p8` file, and save the values in Replit Secrets:
   - `APPLE_SERVICES_ID`: the Services ID identifier
   - `APPLE_TEAM_ID`: `5FL9TJVJQX`
   - `APPLE_KEY_ID`: the key identifier shown by Apple
   - `APPLE_PRIVATE_KEY`: the full `.p8` private-key contents; store it only in Replit Secrets
7. Keep the `.p8` file and private-key text out of source control and chat. The backend creates a short-lived Apple client-secret JWT from the key.

## Google Cloud setup

1. Keep or create an **iOS OAuth client ID** for bundle ID `com.playr1.training`. This identifies the iOS app in Google Cloud; the system-browser server callback below uses the Web client ID, not the iOS client ID, so no Google reversed-client-ID callback scheme is used by this server-mediated flow.
2. Keep or create a **Web application OAuth client ID** for the backend. The app already has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` configured for Google Calendar; use that same Web client if it is the intended PLAYR1 OAuth client.
3. Add `https://PLAYR1Basketball.replit.app` as an authorized JavaScript origin.
4. Add these authorized redirect URIs to the Web client:
   - `https://PLAYR1Basketball.replit.app/api/auth/google/sign-in/callback`
   - `https://PLAYR1Basketball.replit.app/api/auth/google/callback` (existing Google Calendar callback; keep it)
5. For the current development preview, add this origin and both exact callback URIs:
   - Origin: `https://1c84d0cc-428f-49ee-b59e-eeb7b2f6becf-00-7y3ooi9etswa.janeway.replit.dev`
   - `https://1c84d0cc-428f-49ee-b59e-eeb7b2f6becf-00-7y3ooi9etswa.janeway.replit.dev/api/auth/google/sign-in/callback`
   - `https://1c84d0cc-428f-49ee-b59e-eeb7b2f6becf-00-7y3ooi9etswa.janeway.replit.dev/api/auth/google/callback`
   Google requires an exact URI match; do not use wildcards.
6. Do not put a Web client secret in the iOS app. The app calls the server, and the server handles the authorization-code exchange.

The system-browser flow uses the configured Web client ID for both browser and iOS sessions. The separate iOS OAuth client ID is not required by this server callback flow; create it to register the iOS bundle ID as requested, but do not substitute it for the Web client ID in `GOOGLE_CLIENT_ID`.

## Password AutoFill and iOS callback

- The iOS app registers `playr1://` and listens for `playr1://auth-callback` via Capacitor App.
- The server serves `/.well-known/apple-app-site-association` with `webcredentials.apps` set to `5FL9TJVJQX.com.playr1.training`.
- `App.entitlements` contains `webcredentials:playr1basketball.replit.app` and Sign in with Apple; `aps-environment` remains in place.
- Login and registration fields use the iOS-recognized `username`, `current-password`, and `new-password` autocomplete values.
- Capacitor 8's iOS project already uses Swift Package Manager for Capacitor App, Browser, and RevenueCat. No CocoaPods installation or `pod install` is required. After changing native configuration, run `npx cap sync ios`, open `ios/App/App.xcodeproj`, resolve Swift packages, select the `App` target, and build/sign in Xcode. The app's API defaults to production; use `VITE_NATIVE_API_BASE_URL` only for a development native build that should talk to its development server.

## App Store Connect and RevenueCat steps still owned by the account holder

1. In App Store Connect, accept the **Paid Apps Agreement** and complete the required banking and tax information.
2. Create one subscription group, then create the **monthly** and **annual** auto-renewable subscription products in that group. Set product IDs, localizations, pricing, and availability; keep the IDs identical to those entered in RevenueCat.
3. In RevenueCat, connect the App Store Connect account using an In-App Purchase API key, import both products, attach them to the Pro entitlement, and add them to the default offering.
4. Test purchases with a Sandbox Apple ID and TestFlight before release.
