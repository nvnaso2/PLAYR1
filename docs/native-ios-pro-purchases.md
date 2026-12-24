# Native iOS PLAYR1 Pro purchases

## Current implementation

- Capacitor iOS uses RevenueCat's native StoreKit purchase flow. The App Store presents its own confirmation sheet and Face ID or device authentication.
- Monthly and annual buttons use the App Store's localized `priceString`.
- The app identifies RevenueCat customers with the authenticated PLAYR1 user ID.
- RevenueCat's `playr1_pro` entitlement is verified server-side before the subscription snapshot grants access. A separate App Store state keeps Stripe updates from overwriting Apple purchase state.
- Restore purchases and App Store subscription management are available in the Pro dialog.
- Web checkout and Stripe's billing portal remain unchanged.

## App Store Connect setup still required

The RevenueCat project, iOS app, entitlement, default offering, and package mappings are configured. The owner still needs to complete Apple's agreements, products, and API-key connection in App Store Connect and RevenueCat.

In App Store Connect:

1. Open **Business → Agreements** and accept the **Paid Apps Agreement**. Complete the required banking and tax details under **Business → Banking** and **Business → Tax**.
2. Confirm the app's bundle ID is `com.playr1.training`. Under **Apps → PLAYR1 → Monetization → Subscriptions**, create an auto-renewable subscription group and these products:
   - `playr1_pro_monthly`, with a one-month duration.
   - `playr1_pro_annual`, with a one-year duration.

   Use the current U.S. web prices as references: $9.99 monthly and $99.99 annually. Select Apple's regional price tiers and add localized names, descriptions, and review information.
3. Under **Users and Access → Integrations → App Store Connect API**, create an API key with the **App Manager** role. In RevenueCat, connect the PLAYR1 App Store app and upload the `.p8` key; enter its Issuer ID, Key ID, and App Store Connect vendor number. Keep the private key in RevenueCat's secure configuration, never in this repository or Replit Secrets.
4. In RevenueCat, confirm both App Store products are attached to the current offering's monthly and annual packages and that they grant the `playr1_pro` entitlement.
5. Submit the products with an iOS build and use an App Store sandbox tester to verify purchase, cancellation, restore, renewal, and expiration.

This project does not use Shopify for Apple in-app purchases. Keep web checkout and the customer portal on Stripe.

## Swift Package Manager setup

The existing iOS project now uses the local `CapApp-SPM` package. Capacitor CLI generates its dependency list from installed plugins; the current manifest includes Capacitor 8.5.2, App 8.1.3, Browser, Keyboard, Push Notifications, Splash Screen, Status Bar, and RevenueCat purchases-capacitor 15.4.0. These plugins all provide SPM manifests.

The existing Xcode project, assets, signing settings, push capability, and `aps-environment` entitlement remain in place. The CocoaPods `Podfile`, workspace, build phases, and settings were removed. Do not run `pod install`.

## Build and sandbox verification

From a Mac with Xcode installed:

```sh
cd /path/to/PLAYR1
npm run build
npx cap sync ios
npx cap open ios
```

Xcode opens the existing `App.xcodeproj` and resolves the Swift packages. No CocoaPods installation or `pod install` is required. After adding or updating native plugins, run `npx cap sync ios` again so Capacitor refreshes `CapApp-SPM/Package.swift`.

Then run the app through Xcode or TestFlight with an App Store sandbox tester:

1. Open the Pro offer and confirm monthly and annual prices match the tester's storefront.
2. Complete a monthly purchase; confirm Apple's purchase sheet appears and Pro unlocks after server verification.
3. Cancel the purchase sheet; confirm the account remains on its previous plan.
4. Restore the purchase after reinstalling or signing into the same sandbox Apple account.
5. Cancel renewal in Apple subscription settings and confirm Pro remains active until the paid-through date, then expires.
6. Test a sandbox billing failure or refund/expiration event and confirm the server does not retain Pro access.
7. On web, verify Stripe checkout and the Stripe customer portal still work. Verify Pro Infinity is unchanged.

This Replit Linux workspace does not have Xcode, so it can generate and check the SPM package manifest and run the web/server checks, but it cannot resolve Apple's binary packages, build, sign, or launch the iOS app here.
