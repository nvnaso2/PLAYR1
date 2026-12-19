# Native iOS PLAYR1 Pro purchases

## Current implementation

- Capacitor iOS uses RevenueCat's native StoreKit purchase flow. The App Store presents its own confirmation sheet and Face ID or device authentication.
- Monthly and annual buttons use the App Store's localized `priceString`.
- The app identifies RevenueCat customers with the authenticated PLAYR1 user ID.
- RevenueCat's `playr1_pro` entitlement is verified server-side before the subscription snapshot grants access. A separate App Store state keeps Stripe updates from overwriting Apple purchase state.
- Restore purchases and App Store subscription management are available in the Pro dialog.
- Web checkout and Stripe's billing portal remain unchanged.

## App Store Connect setup still required

The RevenueCat project, iOS app, entitlement, default offering, and package mappings are configured. App Store Connect is not connected to this workspace, so the actual store products and Apple's receipt-validation credentials still need to be configured by the app owner.

In App Store Connect:

1. Confirm the app uses bundle ID `com.playr1.training` and that the Paid Apps agreement is active.
2. Create an auto-renewable subscription group with products `playr1_pro_monthly` (one month) and `playr1_pro_annual` (one year). Use the existing web plan amounts as the US base-price reference: $9.99 monthly and $99.99 annually. Apple's regional price tiers and localized display remain store-controlled.
3. Add the required product names, descriptions, and review information, then submit the in-app purchases with the app build.
4. In RevenueCat, connect the app to those App Store Connect products and configure Apple's App Store Connect API credentials for receipt and subscription status validation. Keep the private key in RevenueCat's secure dashboard; do not put it in app code or client environment variables.
5. Confirm both products appear in RevenueCat's default offering under the monthly and annual packages.

## Build and sandbox verification

From a Mac with Xcode and CocoaPods installed:

```sh
npm run build
npx cap sync ios
cd ios/App
pod install
open App.xcworkspace
```

Then run through Xcode or TestFlight using an App Store sandbox tester:

1. Open the Pro offer and confirm monthly and annual prices match the tester's storefront.
2. Complete a monthly purchase; confirm Apple's purchase sheet appears and Pro unlocks after server verification.
3. Cancel the purchase sheet; confirm the account remains on its previous plan.
4. Restore the purchase after reinstalling or signing into the same sandbox Apple account.
5. Cancel renewal in Apple subscription settings and confirm Pro remains active until the paid-through date, then expires.
6. Test a sandbox billing failure or refund/expiration event and confirm the server does not retain Pro access.
7. On web, verify Stripe checkout and the Stripe customer portal still work. Verify Pro Infinity is unchanged.

This Replit Linux workspace does not have Xcode or CocoaPods, so it can synchronize Capacitor plugins and run the web/server checks, but it cannot produce or launch the iOS binary here.
