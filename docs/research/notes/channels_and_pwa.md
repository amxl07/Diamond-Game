# Delivery channels and web-platform features for a mobile-first coaching web app in India (December 2026)

Scope: installable PWA and offline, web push, WhatsApp Business Platform, SMS (TRAI DLT), email deliverability, and low-friction sign-in, for a React + Vite SPA with hash routes on Vercel, an Express API as a Vercel Function, Supabase Postgres (Tokyo), users who are small-business owners in Kerala on Android (some iPhones).

Stack facts checked in the repo (for the "how to build" inferences):
- Every read and write is `POST {API_BASE}/call/{fn}` (or `/hk/call/{fn}`) with a Bearer token kept in sessionStorage or localStorage (`apps/web/src/lib/api.js`). The app has two entry paths, `/` and `/hackathon`.
- Email goes through a database outbox (`packages/hackathon/src/notify/outbox.js`) with a mailer adapter map (`ADAPTERS = { resend }`), a mailer shape `{ name, send({ to, subject, text, replyTo }) -> { id } }`, a daily cap defaulting to 100 (Resend free plan), statuses queued/sent/failed/held, up to 3 attempts, and a `key` that makes each notice send once. Without `HK_MAIL_FROM`, it falls back to `onboarding@resend.dev`, which delivers only to the Resend account's own address (`packages/hackathon/src/notify/resend.js`, `outbox.js`).

---

## 1. PWA in 2026: installability, Add to Home Screen, caching, offline drafts, Background Sync, storage, SPA/hash-route pitfalls, tooling

### Takeaway
On Chrome for Android, installing needs HTTPS, a manifest (name, start_url, a standalone-type display, 192 and 512 px icons). A service worker has not been required since about Chrome 108/112, but you still need one for offline use and push. On iOS 26, any site added to the Home Screen opens as a web app with "zero requirements", though there is still no install prompt API on iOS. Background Sync works only in Chromium, so offline form drafts must be built on IndexedDB plus retry-on-open, with Background Sync as an Android-only extra. Because this app's API is all POSTs, Workbox runtime caching (Cache API, GET only) cannot cache its data, so offline reads need an app-level IndexedDB cache.

### Cited Findings
**Installability: Chrome / Chromium (Android)**
- Chromium gates installation on a secure origin and a manifest with a name, a start URL, a non-browser display mode and icons. Chrome and desktop Edge also let users install a page without a manifest from the menu — [OpenPWA installability criteria](https://openpwa.net/reference/installation/installability-criteria/); [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- Minimum icons cited as 192x192 and 512x512. Android applies adaptive masks that crop standard icons, so a `purpose: "maskable"` icon is recommended — [progressivewebapps.com: Installability criteria, every browser in 2026](https://progressivewebapps.com/fundamentals/installability/); [Motif / ASV Labs manifest guide](https://motif.asv-labs.com/guides/pwa-installability-and-manifest/)
- A service worker with a fetch handler is no longer required for menu installation since Chrome 108 (mobile) and 112 (desktop). Some older checklists still say it is required, so treat those as out of date — [OpenPWA installability criteria](https://openpwa.net/reference/installation/installability-criteria/); conflicting older claim in [frontendchecklist.io](https://frontendchecklist.io/rules/html/pwa-installability)
- On Android, only Chrome on devices with Google Mobile Services and Samsung Internet on Samsung devices install PWAs as WebAPKs, which is a real app entry in the launcher and app drawer — [progressivewebapps.com](https://progressivewebapps.com/fundamentals/installability/)
- Exactly which engagement signal triggers Chrome's automatic install prompt changes often. The menu-install criteria are stable — [Motif / ASV Labs](https://motif.asv-labs.com/guides/pwa-installability-and-manifest/)

**Installability: iOS / iPadOS Safari**
- Safari 26 (iOS/iPadOS 26, 2025): "By default, every website added to the Home Screen opens as a web app." "There are now zero requirements for 'installability' in Safari." "Giving users a web app experience simply no longer requires a manifest file." Manifest icons are used if defined. Users can switch off "Open as Web App" when adding — [WebKit: Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
- On iOS 16.4 to 18, the manifest needed `display: standalone` or `fullscreen` (or the legacy `apple-mobile-web-app-capable` meta) to open as a web app. Otherwise the Home Screen icon was a bookmark. Safari does not support `beforeinstallprompt`. iOS uses the `apple-touch-icon` link for the Home Screen icon — [progressivewebapps.com](https://progressivewebapps.com/fundamentals/installability/)

**Storage limits and eviction (MDN)**
- Chrome/Chromium: up to 60% of total disk per origin, in both best-effort and persistent modes. Chrome uses at most 80% of the disk overall — [MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Safari browser app: around 60% of disk per origin. Home Screen web apps "use the same origin quota as the browser app (around 60% of disk space)". WKWebView-embedded apps get about 15% — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Firefox: best-effort is the smaller of 10% of disk or 10 GiB. Persistent is up to 50% of disk — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Web Storage (localStorage/sessionStorage) is capped separately at 5 MiB each — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Under storage pressure, browsers evict least-recently-used best-effort origins, all of an origin's data at once. Persistent origins are skipped — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- Safari, with tracking prevention on: if an origin has no user interaction in the last 7 days of browser use, its script-written data is deleted. Server-set cookies are exempt. MDN does not say whether this applies to Home Screen web apps — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- `navigator.storage.persist()`: Chromium and Safari grant or deny it silently based on the user's engagement. Only Firefox shows a prompt — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

**Background Sync / offline drafts**
- One-off Background Sync is supported in Chrome and Chromium browsers (including Edge), not in Safari on iOS through 26.5. Firefox's standards position is negative. MDN marks the API as not Baseline — [caniuse: Background Sync API](https://caniuse.com/background-sync); [MDN: Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API); [web-features explorer: background-sync](https://web-platform-dx.github.io/web-features-explorer/features/background-sync)
- Periodic Background Sync: Chromium 80+ only. Not in Firefox. No Safari support found — [caniuse: Periodic background sync](https://caniuse.com/wf-periodic-background-sync)

**Tooling: vite-plugin-pwa / Workbox**
- vite-plugin-pwa generates the web app manifest, the service worker (through the `strategies` option: `generateSW` by default, `injectManifest` for a hand-written worker) and the registration script. It builds the worker with Workbox's `workbox-build`. `devOptions: { enabled: true }` serves the manifest and worker in `vite dev`. The minimal config is `VitePWA({ registerType: 'autoUpdate' })`. The docs show version v1.2.0 — [vite-plugin-pwa guide](https://vite-pwa-org.netlify.app/guide/)
- Plugin versions before 0.12.2 had an `injectRegister` bug that broke `autoUpdate` (the workaround is `clientsClaim` + `skipWaiting`) — [vite-plugin-pwa guide](https://vite-pwa-org.netlify.app/guide/)

### Inferences
- **Install is worth doing mainly because it unlocks push and protects notification permission.** On iOS, push only works from the Home Screen (section 2). On Chrome Android, installed web apps are exempt from Chrome's automatic notification-permission revocation (section 2). So "Add to Home Screen" is the gateway to the re-engagement channel, not a cosmetic feature.
- **What install gives.** Android (Chrome/Samsung with WebAPK): a launcher and app-drawer icon, a standalone window without a URL bar, a splash screen built from the manifest's `name`, `background_color` and icon, and a maskable adaptive icon. iOS: a Home Screen icon (`apple-touch-icon`) and a standalone window. iOS has no install prompt API, so the app must show its own "Share > Add to Home Screen" instructions on iPhones.
- **Data caching for this app.** All API traffic is `POST /call/{fn}`, and the Cache API only stores GET responses, so Workbox `runtimeCaching` (NetworkFirst, StaleWhileRevalidate) cannot cache API data. The lazy path:
  1. Workbox precaches the app shell (hashed Vite assets plus `index.html`) from `generateSW`.
  2. A small IndexedDB "last good result" cache keyed by `fn + JSON(args)`, written in `lib/api.js` after successful reads, is shown with an "offline, last updated at…" label when fetch fails.
  3. Writes are never cached. They are queued as drafts (next bullet).
- **Hash routing is the easy case.** Every screen is `/#/...`, so the browser only ever navigates to `/` or `/hackathon`, and a precached `index.html` serves every route without server rewrites. Pitfalls to check:
  - `/hackathon` is a pathname, not a hash. Make sure the navigation fallback (`workbox.navigateFallback: 'index.html'`) also answers `/hackathon` and that `navigateFallbackDenylist` excludes `/api/`.
  - One service worker controls the whole origin scope, so both entries share it.
  - A manifest has one `start_url`. Diamond and the Hackathon would need two manifests (each page links its own) if each should install as its own icon.
- **Updates must not swap code under a half-filled form.** Use `registerType: 'prompt'` (show a "New version: reload" toast), not `autoUpdate`, because members fill long forms.
- **Offline drafts, built for all browsers.** Autosave form state to IndexedDB (not localStorage, which is 5 MiB and synchronous) on every change, keyed by user and screen. On submit while offline, keep it as "waiting to send" and retry on the `online` event and on app open. Register a Background Sync tag only where `'sync' in registration` (Chromium/Android) as an enhancement. iOS and Firefox will send it next time the app opens.
- **Replay safety.** Retrying a queued write risks double submission, so each queued write needs an idempotency key. This fits the "nothing is deleted / add-only" invariants: a duplicate would otherwise create a second row.
- **Session in an installed iOS app.** Members may have to sign in again inside the Home Screen app (see Gaps). The "Keep me signed in on this device" path (localStorage token) matters more for installed users.
- **Ask for persistence.** Call `navigator.storage.persist()` after install or after sign-in. Chromium and Safari decide silently from engagement, so there is no prompt cost.

### Gaps
- Whether iOS Home Screen web apps share cookies and localStorage with Safari, or start empty (forcing a second sign-in), and whether that changed in iOS 26. I did not verify this in this session.
- Whether Safari's 7-day script-storage eviction applies to Home Screen web apps. MDN is silent. A 2020 WebKit post (not fetched here) said Home Screen apps have their own day counter.
- I did not fetch Chrome's official installability changelog (developer.chrome.com) or the web.dev caching-strategies page. The service-worker-not-required claim rests on OpenPWA and progressivewebapps.com.
- vite-plugin-pwa compatibility with the repo's exact Vite major version was not checked.

---

## 2. Web Push in 2026: support, permission UX and opt-in rates, payload limits, VAPID, reliability

### Takeaway
Web Push works on Chrome Android with no install needed. On iPhone it works only from a Home Screen web app on iOS 16.4+, after a tap on a button the user chooses. All push services use VAPID and cap payloads at about 4 KB. Mobile web opt-in is low (around 3 to 8% of visitors when asked cold), but members who install and are asked at a meaningful moment do much better. Since October 2025, Chrome on Android revokes notification permission for unengaged sites, but installed web apps are exempt. Push suits nudges ("your review is ready") but cannot be the only channel for anything that must arrive.

### Cited Findings
- iOS/iPadOS 16.4 (March 2023): Web Push is for web apps added to the Home Screen, which must use a manifest with `display` set to `standalone` or `fullscreen`. Permission must be requested after direct user interaction, such as tapping a subscribe button. Allow `*.push.apple.com` if you restrict outbound endpoints. "You do not need to be a member of the Apple Developer Program to use it." The Badging API (`setAppBadge`/`clearAppBadge`) uses the same permission. Notifications appear on the Lock Screen, in Notification Center and on Apple Watch, and respect Focus — [WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- Declarative Web Push (a JSON payload the OS shows without running a service worker) shipped in iOS/iPadOS 18.4 for Home Screen web apps, and on macOS in Safari 18.5 (May 2025) — [WebKit: Meet Declarative Web Push](https://webkit.org/?p=16535); [WebKit: Features in Safari 18.4](https://webkit.org/?p=16574); [WebKit: Features in Safari 18.5](https://webkit.org/?p=16923)
- Known iOS 18.4 bug: a new notification with the same `tag` does not replace the visible one — [WebKit Bugzilla 319860](https://bugs.webkit.org/show_bug.cgi?id=319860)
- Apple's web push uses a VAPID key pair. The public key on the server must match the one passed to `PushManager.subscribe` — [Apple: Sending web push notifications in web apps and browsers](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)
- Payload: FCM's maximum payload is 4096 bytes. Browser push services reject oversized messages (Chrome/Firefox return "MessageTooBig" or HTTP 400, "must be less than 4096 bytes"). Multi-byte characters (such as Malayalam script) use more than one byte each — [Firebase: About FCM messages](https://firebase.google.com/docs/cloud-messaging/concept-options); [Pushwoosh help: Message Too Big](https://help.pushwoosh.com/hc/en-us/articles/30511872702749-Why-are-my-push-notifications-with-images-failing-to-deliver-sometimes-with-a-Message-Too-Big-error); [CERN GitLab issue](https://gitlab.cern.ch/push-notifications/notifications-consumer/-/issues/46)
- Chrome's automatic revocation (announced 10 October 2025, includes Android): it removes notification permission from sites with very low engagement and a high volume of notifications. "This feature does not revoke notifications for any installed web apps." Users are told and can re-grant — [Google blog: automatic notification permission](https://blog.google/chromium/automatic-notification-permission/)
- A later Google post describes revocation for sites "you haven't recently engaged" with and for sites with repeated suspicious-notification warnings. It credits these protections with cutting Android notifications by over 7 billion a day in 2026. The trigger now appears broader than at launch — [Google Security blog: defenses against abusive notifications](https://blog.google/security/the-multi-layered-defenses-that-harden-chrome-against-abusive-notifications/)
- Opt-in benchmarks (vendor sources, treat as directional):
  - Mobile web 3 to 8%, desktop 7 to 15% — [Tencent RTC blog](https://trtc.io/blog/details/push-notification-permission-opt-in-guide)
  - 6% average opt-in among unique visitors in 2025 (PushPushGo, as reported in) — [MobiLoud push statistics 2026](https://www.mobiloud.com/blog/push-notification-statistics/)
  - 8.5 to 22% for iOS web push, method unclear — [LumaPush benchmarks](https://lumapush.com/blog/web-push-notification-benchmarks-ctr-optin-rates-by-industry)
  - For contrast, native iOS app opt-in fell from 58% to 56% (Batch 2025) — [Batch benchmark](https://batch.com/ressources/etudes/benchmark-notifications-push-crm-mobile)

### Inferences
- **Permission UX.** Never prompt on load. Put a "Get a reminder when your coach replies" switch in context (after a first submission, or on a "Reminders" settings row), then call `Notification.requestPermission()` from that tap. This is required on iOS, and it also avoids Chrome's quiet-UI and revocation paths. On iPhone, show "Add to Home Screen" instructions first, because the permission API does not exist in a Safari tab.
- **Build for this stack.**
  - Add the `web-push` npm package (or ~60 lines of VAPID JWT + aes128gcm, though the package is the boring choice) to the Express function.
  - Store subscriptions as add-only rows (`endpoint`, `keys`, `userId`, `createdAt`). On a 404/410 from the push service, write a "gone" row rather than deleting, in line with the "nothing is deleted" invariant.
  - Add a `push` adapter beside `resend` in `outbox.js` `ADAPTERS`, so the outbox's once-only `key`, retries and daily job carry over.
  - Keep payloads tiny (a title, about 100 characters of body, and a hash route such as `#/screen/interviews`), and let the screen fetch the details through the one-door API. This also keeps private data out of the push service.
  - The service worker needs `push` and `notificationclick` handlers, which means `injectManifest` mode in vite-plugin-pwa (or `importScripts` with `generateSW`).
- **Reliability.** Push is best-effort: a device that is off, or Android battery savers, delay it, and permission can be revoked silently. Anything with a deadline (review due, payment) should also go by email or WhatsApp, with push as the fast nudge.
- **Vercel fit.** Sending is a plain HTTPS POST per subscription, so it fits the existing daily job and outbox. No long-lived connection is needed.

### Gaps
- Samsung Internet's web push specifics (its push service and limits) were not found. Samsung Internet is Chromium-based and generally supports the Push API, but I did not verify that in this session.
- On iOS 26, every Home Screen site opens as a web app without a manifest. I found no source confirming whether such manifest-less web apps can also request push permission.
- Apple's own docs page did not render, so Apple-specific rules on silent pushes (a push that shows no notification can lead to revocation) and any payload cap specific to Apple's service are unverified.
- There is no India-specific or coaching/SaaS-specific opt-in benchmark. All opt-in figures are from vendors.

---

## 3. WhatsApp Business Platform (Cloud API) for India, 2025-2026

### Takeaway
Since 1 July 2025, Meta charges per delivered template message. India list rates (INR card, before 18% GST) are about ₹0.115 for utility and authentication and ₹0.8631 for marketing (raised 1 January 2026). Two changes on 1 October 2026 matter for budgeting:
- Utility templates inside an open customer-service window are no longer free.
- Service (free-form) replies are free only up to 1,000 per business phone number per month.

India accounts must move to INR billing by 31 December 2026, or Meta stops delivering on 1 January 2027. New portfolios start at 250 unique recipients per 24 hours outside the service window, and business verification lifts that to 2,000. For a coaching app with hundreds of members, utility reminders over WhatsApp cost a few hundred rupees a month, and WhatsApp is almost certainly the channel members read.

### Cited Findings
**Pricing model and dates (Meta primary source)**
- Per-message pricing took effect 1 July 2025, replacing conversation-based pricing. You pay only for delivered messages, and user-to-business messages are free. Rates depend on category and the recipient's country code, and India (+91) is its own market — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Categories:
  - Marketing, utility and authentication are templates and can be sent any time.
  - Service messages are non-template replies inside the 24-hour customer service window opened by a user message.
  - Authentication-international is a higher rate for OTPs to +91 from businesses registered outside India.
  - A "Meta Business Agent" category was added 1 July 2026 at $2.00 per 1M tokens.

  — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- The customer service window "does not make messages free". It only allows non-template messages — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Free entry point: when a user arrives from a Click-to-WhatsApp ad (or a Facebook Page CTA) and the business replies within the service window, all categories are free for up to 72 hours (Meta's page now says "up to 7 days"), mobile app users only — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing); [dev.to India pricing explainer](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a)
- Volume tiers apply only to utility and authentication, aggregated across the business portfolio and reset monthly. Marketing has no volume tier — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Timeline:
  - **1 January 2026:** INR billing launched for India-sold-to customers, who must migrate by 31 December 2026. Meta stops delivering from non-INR accounts on 1 January 2027. India marketing rates increased.
  - **1 April 2026:** India authentication-international rate increased.
  - **1 October 2026:** Service messages are charged beyond 1,000 free per business phone number per month (unused messages do not roll over). Utility templates sent within an open customer service window are no longer free. India was not among the 40 rate updates.
  - **1 January 2027 (scheduled):** The USD card for India decreases. The INR card for India is unchanged.

  — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Conflict: an India explainer still says utility in-window is free and calls the 1,000 free service-message cap "unconfirmed". Meta's own page (read December 2026) confirms both 1 October 2026 changes, so the explainer is out of date on this point — [dev.to explainer](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a) vs [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)

**India rates (from Meta's INR rate card as reported by BSPs; Meta's page links the card but the figures were not visible in the fetch)**

| Category | ₹ per delivered message, excl. GST | Note |
|---|---|---|
| Marketing | 0.8631 | Raised 1 Jan 2026. About ₹1.02 with 18% GST |
| Utility | 0.1150 | Volume discounts up to about 30% at very high volume |
| Authentication | 0.1150 | |
| Authentication-international | 2.4971 | From 1 Apr 2026 |

  — [dev.to India pricing explainer](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a). The same figures appear across [digitaltoolbox.in](https://digitaltoolbox.in/blog/whatsapp-business-api-pricing-india/), [amomic.in](https://amomic.in/blog/whatsapp-business-api-pricing-india) and [chatmitra.com](https://chatmitra.com/blog/whatsapp-business-cost-per-message/). Some blogs give a looser ₹0.13 for utility/authentication and ₹0.78–0.88 for marketing.
- 18% GST applies on top of Meta charges — [dev.to explainer](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a)
- Meta can change rates on 1 January, 1 April, 1 July and 1 October — [dev.to explainer](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a)

**Messaging limits and quality**
- A messaging limit is the number of unique users you can message outside a customer service window in a moving 24 hours.
  - New business portfolios start at 250.
  - The 2,000 tier is reached by verifying the business, by partner verification, or by sending 2,000 delivered messages to unique numbers with high-quality templates within 30 days.
  - The tiers above it are 10,000, 100,000 and unlimited, raised automatically within 6 hours when quality is high and at least half the limit was used in the last 7 days.
  - Limits are set at the business portfolio level and shared by all its phone numbers.

  — [Meta: Messaging limits](https://developers.facebook.com/docs/whatsapp/messaging-limits)
- WhatsApp will "rate limit businesses if the business's quality is low for a sustained period of time". Users can block, report or stop marketing messages — [Meta: Getting opt-in](https://developers.facebook.com/docs/whatsapp/overview/getting-opt-in)

**Opt-in rules**
- A business may message people only if they gave their mobile number and opted in to messages from that business. The opt-in must state the business's name and must comply with local law. It "can be general and not specifically for WhatsApp". Website, SMS, IVR and paper are listed methods. Meta's tips advise separate opt-ins per message category and honoring opt-outs — [Meta: Getting opt-in](https://developers.facebook.com/docs/whatsapp/overview/getting-opt-in)

**Templates and categorisation**
- Meta can reclassify a utility template as marketing (billed at the marketing rate), on submission or later. Since 9 April 2025, such templates are approved as marketing rather than rejected. Repeated misuse can reclassify all of a business's utility templates. An appeal can be made within 60 days — [Meta: Template categorization](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization); [Qiscus: appeal a category](https://support.qiscus.com/hc/en-us/articles/1747210550039-How-to-Appeal-a-WhatsApp-Template-Category); [WebexConnect product update](https://help.webexconnect.io/v6.21.0/changelog/product-update-whatsapp-implementation-for-message-templates); [WATI: reduce reclassification](https://support.wati.io/en/articles/15932488-best-practices-to-reduce-whatsapp-utility-to-marketing-template-reclassification)
- Initial review of utility templates is described as minutes to hours — [Exotel: template categories](https://developer.exotel.com/docs/whatsapp-support/template-categories)

**Authentication templates (OTP over WhatsApp)**
- Fixed preset text: "<VERIFICATION_CODE> is your verification code." with an optional security disclaimer and an optional expiry line (1 to 90 minutes).
- Buttons:
  - One-tap autofill (preferred) opens your Android app with the code. On iOS 26+, keyboard suggestions autofill the code from the notification.
  - Copy code works everywhere.
  - Zero-tap is Android-only and uses a broadcast receiver in your app.
- Linked-device security on Cloud API delivers the code only to the primary phone.

  — [Meta: Authentication templates](https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates)

**Reach and read rates in India**
- WhatsApp users in India: about 550 to 557 million (2026 aggregators). An outlier of about 854 million looks overstated. Meta's last official India figure was 250 million in 2017 — [Statista](https://www.statista.com/statistics/1146773/whatsapp-users-in-india/); [Hyperleap](https://hyperleap.ai/blog/whatsapp-statistics-india-2026); [TechCrunch](https://techcrunch.com/2021/01/11/youtube-and-whatsapp-inch-closer-to-half-a-billion-users-in-india/); [DataReportal Digital 2026 India](https://datareportal.com/reports/digital-2026-india)
- Read rates: the widely repeated "98% open rate" is a vendor estimate, not independently verified. SendPulse's 2026 benchmark found a median WhatsApp read rate of 63% across top SMB accounts. Read receipts can be disabled, so read rate understates real reading. Email opens are cited at 20 to 25% after adjusting for Apple MPP inflation. SMS figures conflict (45–55% vs about 90%) — [SendPulse broadcast benchmarks](https://sendpulse.com/blog/broadcast-benchmarks); [CampaignHQ India benchmarks](https://blog.campaignhq.co/email-whatsapp-marketing-benchmarks-india/); [Hillteck open-rate study 2026](https://www.hillteck.com/blog/whatsapp-vs-email-vs-sms-open-rate-study-2026.html)
- Mobile Ecosystem Forum headline: "WhatsApp is the preferred channel to hear from businesses in India" (headline only, article not read) — [MEF](https://mobileecosystemforum.com/?p=141547)

### Inferences
- **Cost at this app's scale.**
  - 300 members × 4 utility reminders a month = 1,200 messages × ₹0.115 = ₹138, or about ₹163 with GST.
  - A weekly marketing-style digest to the same 300 would be about 1,200 × ₹1.02 ≈ ₹1,220 a month.
  - Keep messages strictly transactional (due date, review ready, coach replied) so they stay in the utility category.
- **Since 1 October 2026, being in the service window no longer makes utility free.** Every reminder template costs about ₹0.115. Free-form replies to a member who messaged in are free up to 1,000 a month per number.
- **Limits are not a constraint.** 250 unique recipients a day outside the window covers a small cohort, and business verification takes it to 2,000.
- **Direct Cloud API vs BSP.**
  - Direct Cloud API means a Meta Business portfolio, a verified business, a dedicated phone number, a System User token, a webhook endpoint (an Express route on Vercel works) and an INR payment method in WhatsApp Manager. There is no platform fee, only Meta's per-message charges.
  - A BSP (Gupshup, Interakt, AiSensy, WATI and others) adds a dashboard, template tooling and a shared inbox for coaches, for a monthly fee.
  - For a small team already running an outbox, the direct API plus a `whatsapp` adapter is the lazy path. A BSP is worth it only if coaches need a shared human inbox for replies.
- **Build fit.**
  - Templates are name + language + parameters, not free text, so the adapter needs `send({ to: phoneE164, template, params })`. The outbox row needs a channel and a template name. Store per-member WhatsApp opt-in as an add-only consent row with date and wording (Meta requires the business name to be stated).
  - Inbound webhooks (delivered, read, failed statuses, and user replies) must be verified (`X-Hub-Signature-256`) and recorded as new rows.
  - A user reply opens the 24-hour window. Route it to the coach as a note rather than building a chat inbox.
- **WhatsApp OTP for a web app** only gets the copy-code button in practice, since one-tap and zero-tap target a native Android app. iOS 26 keyboard autofill may help iPhone users.
- **Data location.** Cloud API is hosted by Meta. Message content transits Meta's servers, so keep personal coaching details out of templates and link to the app instead.

### Gaps
- I could not read Meta's INR rate-card file directly. The India rupee figures are as reported by several BSP blogs that cite it, and the table should be checked against the card before budgeting.
- Typical BSP monthly fees for India (one search summary mentioned about ₹999 a month) were not traced to a primary price page.
- No source compared template review times or quality handling between direct Cloud API and BSPs.
- No independent (non-vendor) India read-rate study was found. All WhatsApp, SMS and email engagement figures are vendor-published.
- Whether marketing per-user frequency caps (Meta limits how many marketing templates a user receives) apply to India in 2026 was not confirmed. The messaging-limits page did not cover it.

---

## 4. SMS in India: TRAI DLT, costs, OTP and transactional delivery, when SMS is still needed

### Takeaway
Sending any commercial SMS (including OTPs) to Indian numbers requires registration on an operator's DLT platform:
- The entity (about ₹5,900 one-time, per vendors).
- A 6-character header.
- Every message template, with variables pre-tagged since TRAI's 18 November 2025 direction (new templates from 28 November 2025, existing ones after a 60-day logger period, then non-compliant messages are rejected).

Per-message prices are about ₹0.10 to ₹0.30 for transactional or OTP on the domestic route. SMS is now mainly a fallback for people without WhatsApp or data, and for OTPs where WhatsApp fails. For this app, it is optional.

### Cited Findings
- **DLT entity registration:** about ₹5,900 one-time. Sources conflict on whether GST is included, and some operators waive it — [SMSGatewayHub DLT guide](https://www.smsgatewayhub.com/dlt-registration); [MessageBot DLT guide](https://messagebot.in/blog/dlt-registration-india/); [Ojiva DLT guide](https://www.ojiva.ai/blogs/dlt-registration-bulk-sms-india/)
- **Header and template fees conflict:** ₹1,000–1,500 per header and per template in one source, ₹500 + GST a year per header in another — [Leadproio](https://leadproio.com/bulk-sms-price-india/); [Ojiva](https://www.ojiva.ai/blogs/dlt-registration-bulk-sms-india/)
- **Per-SMS prices (vendor rate cards, 2026):**
  - ₹0.10 (DLT local route) to ₹4.50 (international route) — [Message Central](https://www.messagecentral.com/blog/a2p-sms-pricing-india)
  - ₹0.15–0.22 transactional, ₹0.18–0.30 OTP on priority routes — [Metareach transactional guide](https://metareachmarketing.com/transactional-sms-service-india-complete-guide-2026.php)
  - OTP ₹0.40 down to ₹0.12 by volume, plus GST — [Metareach OTP pricing](https://metareachmarketing.com/otp-sms-pricing-india.php)
- **TRAI direction of 18 November 2025 (variable pre-tagging):**
  - Every variable in a commercial SMS template must carry a tag from an approved list: `#url#`, `#urlott#` (OTT/APK links), `#cbn#` (callback numbers), `#email#`, `#number#`/`#numeric#`, and `#alphanumeric#` (up to 40 characters).
  - Tagged fields are validated against pre-whitelisted URLs, APK links and callback numbers.
  - Only correctly tagged new templates are approved from 28 November 2025. Operators had 30 days to enable scrubbing.
  - Existing templates must be changed within 60 days of tag-based scrubbing starting. During that "logger mode" messages still deliver. After it, failing messages are rejected.
  - TRAI's earlier February and May 2023 directions on tagging and limiting variables were never implemented.

  — [FoneArena on TRAI direction](https://www.fonearena.com/blog/469120/trai-mandates-pre-tagging-sms-variables-curb-phishing-misuse.html); [TRAI Directions 18-11-2025 (PDF)](https://trai.gov.in/sites/default/files/2025-11/Directions_18112025_0.PDF); [TRAI PR No. 133 of 2025](https://trai.gov.in/sites/default/files/2025-11/PR_No.133_of_2025.PDF); [AZB & Partners note, Jan 2026](https://www.azbpartners.com/bank/trai-issues-direction-to-mandate-pre-tagging-of-variables-in-sms-content-templates-to-curb-their-misuse-in-commercial-communication/)
- **URL and callback whitelisting** (TRAI direction of 20 August 2024): URLs, APK links and callback numbers in SMS must be whitelisted on DLT. For URLs with fixed and variable parts, the fixed part must be whitelisted. Shortened URLs must clearly relate to the sender — [TRAI Direction 20-08-2024](https://trai.gov.in/sites/default/files/Direction_20082024.pdf); [WebEngage: CTA whitelisting](https://docs.webengage.com/docs/sms-cta-whitelisting-guidelines-trai-mandate)
- **Header suffixes:** one vendor says that from 6 May 2025 operators append -P, -S, -T or -G to headers by category (promotional, service, transactional, government). This is not verified against TRAI text — [Message Central: India SMS guidelines](https://www.messagecentral.com/en-in/sms-guideline/india)
- **WebOTP:** the WebOTP API (Chrome, Opera and Vivaldi on Android) lets a web page read an OTP from an SMS with one tap. Safari does not support WebOTP but can suggest OTP autofill from a correctly formatted SMS (`@domain #code` line) — [MDN: WebOTP API](https://developer.mozilla.org/en-US/docs/Web/API/WebOTP_API); [Chrome: Amedia passkey + WebOTP case study](https://developer.chrome.com/blog/amedia-passkey-webotp-case-study)

### Inferences
- **For this product, SMS is a fallback, not a primary channel.** Members are known small-business owners who opted in, have smartphones and almost certainly use WhatsApp. Nothing in today's flows needs SMS.
- **SMS would be justified for:**
  1. Phone-number OTP sign-in if WhatsApp delivery fails (no data, WhatsApp not installed).
  2. Critical deadline reminders to members who never opted in on WhatsApp.
- **Setup cost.** DLT means a one-time entity fee, a header, and a pre-tagged template per message, plus whitelisting the app's domain URL. Expect days of paperwork before the first send.
- **The lazy path, if needed.** Use an SMS provider that handles DLT for you (most Indian CPaaS do) and a `sms` outbox adapter. Templates must have the app's URL whitelisted and variables tagged (`#url#`, `#numeric#`).
- **If SMS OTP is used,** format it for WebOTP and iOS autofill:

  ```
  123456 is your code
  @app.example.com #123456
  ```

  This gives one-tap entry on both Android Chrome and iPhone.

### Gaps
- No operator (Jio, Airtel, Vi, BSNL) official DLT fee schedule was retrieved. All DLT fees and per-SMS prices are from vendors and conflict.
- The TRAI press release PDF is a scanned image. Dates come from FoneArena's reading of the direction, not TRAI's text.
- Header-suffix rules (-P/-S/-T/-G) are single-source and unverified.
- No India data was found on OTP SMS delivery success rates or latency by operator.

---

## 5. Email deliverability for Indian users

### Takeaway
Gmail requires SPF or DKIM, valid PTR and TLS from all senders, and SPF + DKIM + DMARC (alignment, `p=none` allowed) plus one-click unsubscribe from bulk senders (about 5,000+ a day). Enforcement has been ramping up since November 2025, with temporary and permanent rejections. This app is far below the bulk threshold, but it must send from its own verified domain (not `onboarding@resend.dev`) with SPF, DKIM and DMARC. Email reaches every Android user, because a Google account and Gmail come with the phone. Whether small-business owners read it is the weak point, so it suits receipts, records and coaches more than member nudges.

### Cited Findings
- **All senders**, from 1 February 2024: set up SPF or DKIM, valid forward and reverse DNS (PTR), TLS, RFC 5322 format, no impersonating Gmail From: headers, and a spam rate in Postmaster Tools below 0.3% — [Google: Email sender guidelines](https://support.google.com/a/answer/81126)
- **Bulk senders** (more than 5,000 a day to Gmail): SPF and DKIM plus DMARC (`p=none` allowed), with the From: domain aligned with SPF or DKIM. Marketing and subscribed messages need one-click unsubscribe (`List-Unsubscribe-Post: List-Unsubscribe=One-Click` plus an HTTPS `List-Unsubscribe`, RFC 8058) and a visible unsubscribe link. DKIM keys must be at least 1024 bits (2048 recommended). Guidance is to keep spam below 0.10% and never reach 0.30% — [Google: Email sender guidelines](https://support.google.com/a/answer/81126)
- Bulk classification counts all mail from the same primary domain, and is permanent once assigned — [Google: Sender guidelines FAQ](https://support.google.com/a/answer/14229414)
- "Starting November 2025, Gmail is ramping up its enforcement on non-compliant traffic. Messages that fail to meet the email sender requirements will experience disruptions, including temporary and permanent rejections." — [Google: Sender guidelines FAQ](https://support.google.com/mail/answer/14229414?hl=en)
- Unauthenticated mail "might be marked as spam or rejected with a 5.7.26 error" — [Google: Email sender guidelines](https://support.google.com/mail/answer/81126?hl=en-en); a vendor explains `550-5.7.26` as SPF and DKIM both failing — [Sendmarc](https://sendmarc.com/blog/550-5-7-26-error/)
- When rate-limited, Gmail returns 4.7.28. Pause at least 10 minutes and resume on a single connection — [Google: Email sender guidelines](https://support.google.com/a/answer/81126)
- **Resend free plan:** 100 emails a day and 3,000 a month, counting both sent and received. Pro is $20 a month for 50,000 emails with no daily cap, and overage is $0.90 per 1,000 on paid plans — [Resend: pricing knowledge base](https://resend.com/docs/knowledge-base/what-is-resend-pricing); [Resend: account quotas and limits](https://www.resend.com/docs/knowledge-base/account-quotas-and-limits.md); [Resend pricing](https://resend.com/pricing)
- **Email engagement:** opens are cited at about 20–25% after MPP adjustment (vendor data) — [CampaignHQ India benchmarks](https://blog.campaignhq.co/email-whatsapp-marketing-benchmarks-india/)

### Inferences
- **This app is a transactional sender far under 5,000 a day,** so the bulk rules (DMARC, one-click unsubscribe) are not strictly required. But they are cheap and now expected, and Gmail's enforcement ramp makes unauthenticated mail risky. Do all of these:
  - Verify the sending domain in Resend (it publishes the SPF and DKIM records).
  - Add a DMARC record at `p=none` with reporting.
  - Set `HK_MAIL_FROM` to that domain.
- **Reminders should be one-click unsubscribable** per kind, matching the outbox's `kind` field. That is required for "subscribed" bulk mail and good practice anyway.
- **The 100-a-day free cap is the binding limit, not deliverability.** The outbox already queues past the cap. Move to Pro ($20 a month) if daily sends regularly pass about 80, as the outbox's own 80% warning already says. Alternatively, move high-frequency member nudges to WhatsApp or push and keep email for records.
- **Reach.** Android phones need a Google account, so every Android member has a Gmail inbox. Many small-business owners rarely open it, and Gmail's Promotions and Updates tabs hide automated mail. Email is a dependable record channel (password set-up links, receipts, weekly summaries for coaches on laptops) but a weak nudge channel for owners. That supports adding WhatsApp for time-sensitive member messages.
- **Plain-text, low-link emails** from a consistent domain, as the outbox sends today, are the most deliverable kind.

### Gaps
- No reliable figure was found for Gmail's share of email users in India, or for email open rates among Indian small-business owners specifically.
- Yahoo's and Microsoft's (Outlook.com, May 2025) bulk-sender rules were not fetched. They are similar in shape but matter little for an Android-heavy Indian audience.
- Resend's free-plan custom-domain count conflicts between sources (1 vs 3 domains).

---

## 6. Passwordless and low-friction sign-in: magic links, WhatsApp/SMS OTP, passkeys

### Takeaway
Passkeys now carry 36% of successful sign-ins at FIDO Passkey Index participants (October 2026, up from 26% in 2025). They succeed 93% of the time versus 78% for traditional MFA, and save about 27 seconds per sign-in. On Android, Google Password Manager syncs passkeys, and since Chrome 142 (October 2025) a site can have a passkey created automatically after a password sign-in. For Kerala small-business owners on Android, the low-friction stack is:
- Keep the email or phone identifier.
- Offer a one-time code by WhatsApp (copy-code) or a magic link by email for first sign-in and recovery.
- Then offer a passkey ("Use your fingerprint next time").

Passwords become optional rather than the default.

### Cited Findings
- **Passkey Index 2026** (published 15 October 2026): more than one in three successful sign-ins use a passkey (36%), up from 26% in 2025. Passkey sign-ins succeed 93% of the time versus 78% for traditional MFA. They are "nearly three times faster", saving 27 seconds on average — [FIDO Alliance: Passkey Index 2026](https://fidoalliance.org/passkey-index-2026/); [Passkey Index October 2026 (PDF)](https://fidoalliance.org/wp-content/uploads/2026/10/Passkey-Index-October-2026.pdf)
- **Passkey Index 2025** (October 2025, 9 contributors including Google): an average of 93% of accounts were eligible for passkeys, 34% of accounts had one, 26% of sign-ins used one, and help-desk login incidents fell 81% — [FIDO Alliance: Passkey Index 2025](https://www.fidoalliance.org/passkey-index-2025); [FIDO Passkey Index October 2025 (PDF)](https://fidoalliance.org/wp-content/uploads/2025/10/FIDO-Passkey-Index-October-2025.pdf)
- **Conditional Create:** from Chrome 142 on Android (8 October 2025), a site can ask Google Password Manager to create a passkey automatically after a password sign-in, using WebAuthn Conditional Create. Support is detected with `PublicKeyCredential.getClientCapabilities()` — [Chrome: Automatic passkey creation on Android](https://developer.chrome.com/blog/automatic-passkey-creation-android?hl=en)
- **Amedia case study** (Chrome blog, June 2026): 48% of new users created a passkey when prompted right after WebOTP phone verification, a 100% increase in passkey registration. Sign-in used conditional mediation (passkeys offered in autofill) — [Chrome: Amedia passkey + WebOTP case study](https://developer.chrome.com/blog/amedia-passkey-webotp-case-study)
- **WhatsApp authentication templates:**
  - Copy-code works for any client.
  - One-tap autofill needs an Android app, or iOS 26+ keyboard suggestions.
  - Zero-tap is Android-app-only.
  - Price ₹0.115 per delivered OTP to +91 for India-registered businesses (₹2.4971 if registered abroad).

  — [Meta: Authentication templates](https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates); [dev.to India pricing](https://dev.to/abhishek_rajpurohit/whatsapp-business-api-pricing-in-india-2026-per-message-rates-gst-and-real-cost-math-1e3a)
- **SMS OTP:** WebOTP gives one-tap entry on Chrome Android. Safari autofills OTPs from correctly formatted SMS. SMS needs DLT registration and costs about ₹0.12–0.30 per OTP (see section 4) — [MDN: WebOTP API](https://developer.mozilla.org/en-US/docs/Web/API/WebOTP_API)
- **Email deliverability** for magic links is subject to the Gmail rules in section 5 — [Google: Email sender guidelines](https://support.google.com/a/answer/81126)

### Inferences
- **Trade-offs for this audience:**

| Method | Strengths | Weaknesses | Cost |
|---|---|---|---|
| Password (today) | Already built | Forgotten often, so support load. Weak on shared phones | Free |
| Email magic link | No new vendor. Fits the existing `set-password` link flow | Depends on owners opening Gmail. On iOS, a link opens in Safari, not the installed Home Screen app, so the session lands in the wrong storage | Uses the Resend daily cap |
| WhatsApp OTP (copy-code) | Where members already are. Cheap | Needs WhatsApp Business setup and a verified phone per member. The code must be typed or pasted | About ₹0.115 + GST each |
| SMS OTP + WebOTP | Works without data or WhatsApp. One-tap on Android Chrome | DLT paperwork. Higher cost. SIM-swap risk | About ₹0.12–0.30 each |
| Passkey | Fastest and phishing-proof. Fingerprint unlock members already use for UPI and phone unlock. Syncs through Google Password Manager | Needs a bootstrap method and a recovery path. Coaches and admins on shared laptops need care | Free |

- **Recommended shape (lazy, incremental):**
  1. Keep email + password and the signed token. Add WebAuthn passkey registration after sign-in ("Sign in with your fingerprint next time") using a small library such as `@simplewebauthn/server` and `@simplewebauthn/browser`. Store credentials as add-only rows, so revocation is a new row, in line with "nothing is deleted".
  2. Use conditional mediation on the sign-in email field so Android shows the passkey in autofill.
  3. Use email magic link (the existing set-password link machinery) for recovery.
  4. Add WhatsApp OTP only once WhatsApp is set up for reminders anyway, since it shares the same number, opt-in and adapter.
- **Server state for passkeys.** The relying-party ID must be the production domain. Vercel preview URLs cannot register passkeys for production, so passkeys only work on the custom domain. Challenges need short-lived server state (a Supabase row with expiry) because the function is stateless.
- **Leave SMS OTP out** unless WhatsApp delivery failures show up in the outbox data.

### Gaps
- No India-specific passkey adoption figures, and no Android vs iOS breakdown, were found in the FIDO indexes.
- I found no source on how often Indian small-business owners use Google Password Manager, or have screen locks enabled (which passkeys need).
- Whether a magic link opened from Gmail on iOS can hand off into an installed Home Screen web app was not verified. This is believed not to work (links open in Safari), but it is unconfirmed here.
- No 2026 India data was found comparing WhatsApp OTP and SMS OTP completion rates.
