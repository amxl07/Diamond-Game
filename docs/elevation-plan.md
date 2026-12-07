# Diamond Game and Be The Rod: elevation plan

7 December 2026. The working copy of this plan is a Claude Doc: https://claude.ai/artifact/DTQejmNGZfX9LoZJ5kf1Am

## Summary

The app is reliable and its rules are sound; the next leap is guidance and reach. Research on business training is clear that the coach is what moves results, so every change below either speeds the coach up or keeps the owner steady between coach contacts. Five moves, in order, over about 16 weeks:

1. **A safety net before real owners join:** CI, error tracking, usage events, a tested restore and email that actually reaches people.
2. **One obvious next step for every owner:** a "Today" card with the time it takes and why, the owner's own if-then plan quoted back to them, and a worked example beside every task.
3. **One ranked queue for every coach:** reviews oldest first against a stated turnaround promise, and flags that give their reason and the action to take.
4. **Reach owners where they already are:** WhatsApp reminders (about ₹163 a month for 300 owners), an app on the home screen with push, and screens that load fast on mid-range Android phones.
5. **Their language and the law:** Malayalam where it helps most, WCAG 2.2 AA, and the DPDP duties that bind from 13 May 2027.

## How this plan was made

The plan rests on a full read of the code, the screens run in a real browser for every role, and published research on the patterns that work for people like our users.

- **Code.** The web app for both programmes (Diamond Game and Be The Rod), the API, both rules engines and their access checks, the stores and the sign-in. About 13,000 lines, re-read on 7 December after Mission 5 landed.
- **Screens.** Every route for every role at 390 px (a phone) and 1280 px (a laptop): 394 page visits and 26 scripted flows, all passing. Then hands-on passes as an owner, a Diamond member, a coach and an admin.
- **Already fixed.** The first review's fixes went live on 7 December: saves that could overwrite each other, records that looked editable but were not, one-click irreversible actions, sign-in that ended without warning, and two phone layout bugs. This plan starts from that state.
- **Research.** Published guidance on habit and coaching apps, mobile use in India, low-literacy and multilingual design, progressive web apps and messaging channels. Sources are linked in the research section.

## Findings in the user journeys

The rules are sound and the first review's breakages are fixed. What holds users back now is guidance: screens say what is missing, rarely why it matters or what good looks like, and nothing reaches people outside the app except email.

| Where | What happens today | Why it matters |
| --- | --- | --- |
| Owner and member home | The Hackathon home opens with up to six "still to do" lines, then a four-field check-in form, then all nine missions. Diamond's "Up next" can hold three items of near-equal weight. | There is no single next step with the time it takes and why. Someone with five spare minutes needs one thing to do. |
| Record and step pages | The help under each field is the spec's rule text ("Required. Name the one business…"). There are no worked examples of a good answer. | Owners learn the standard only when a coach sends work back, days later. |
| Progress inside a record | Each field saves when the owner leaves it. Nothing says "4 of 7 answered" or "everything is saved". | On a long phone form people can't tell how far along they are, or whether it is safe to leave. |
| Coach feedback loop | The review target is 3 working days. The owner hears by email only, and emails are held until a Resend key is set. | Doing, then hearing back, is what moves a coaching programme. When that loop stalls, owners stall. |
| Weekly check-in | Four number fields sit open on the home, with terms like "owner-only fires" and no example. | It competes with the mission for the same screen and asks for counts people may not have kept. |
| Mission and step lists | The Rod shows all nine missions, four of them "not in the app yet". Diamond's Steps page lists all seven steps with every screen. | Long lists of locked work on a phone bury the one open item. |
| Leaderboard on the home | A member who is behind sees "7th of 7 in your intake" as one of three headline figures. | A public ranking tends to discourage the people at the bottom (see the research section). |
| Diamond coach dashboard | Spot-check buttons read "Confirmed", a past-tense status, in a flat list of ten. Alerts print raw dates ("overdue since 2026-09-07"). | A button that looks like a status invites mistakes. Raw dates slow reading. |
| Hackathon review on a phone | The checks sit below every record, with no jump link. Diamond's review has one. | A coach deciding from a phone scrolls past the whole submission first. |
| Two coach dashboards | Diamond's has alerts, two queue tiers, gates and spot-checks. The Hackathon's is a queue table and an owners table. | A coach in both programmes learns two ways of working. |
| Admin overview | Diamond's shows three counts. The Hackathon's shows six since 7 December. Neither shows a trend or who is drifting. | Admins find problems by opening pages one at a time. |
| Sign-in | Email and password. The Hackathon page can email a sign-in link; Diamond members must ask the Community for one. | A remembered password is a hurdle for people less confident with apps. |
| Language | English only, with programme codes (M1-B, "P1 Anchor") on owner screens. | Many Kerala owners read Malayalam more easily, and the codes mean nothing to them. |

## Findings in the visual design, accessibility and phone experience

The brand is applied cleanly and the app works on a phone, but every block is the same white card, so nothing leads the eye. Small grey text and English-only type will strain the people the app is for.

What already works: the Freedom Sequence colours and logo, Inter with even-width figures, 44 px main buttons, status always written in words as well as colour, a dark theme, skeleton loading, and tables that become cards on a phone.

| Area | What we saw | Effect |
| --- | --- | --- |
| Hierarchy | Each section is a white card of the same weight, stacked. On the owner home the main button sits under a six-line list. | The eye has no starting point, so PRODUCT.md's first principle, "the next step is always obvious", is not met. |
| Small, light text | Help text is 14 px, captions 13 px and the year path 12 px, mostly in the lightest grey. | Hard to read outdoors on a mid-range phone, and for older or less fluent readers. |
| Touch targets | Main buttons are 44 px; small buttons and segmented tabs are 36 px. | Above WCAG 2.2's 24 px minimum, below the 44 to 48 px that platform guides set for thumbs. |
| Status ladder | Diamond's "In progress › Ready for review › Strong" wraps onto two lines at 390 px. | It reads as two separate states. |
| Empty states | Plain sentences in dashed boxes, such as "No gate is READY yet." | They don't say what will appear there or what to do meanwhile. |
| Messages | Success and errors are toasts that vanish after 4.5 and 7 seconds. | A refusal with several reasons can disappear before it is read. |
| Malayalam | Inter has no Malayalam letters and no Malayalam font is loaded. | Malayalam text would fall back to whatever the phone has, at a different size and weight. |
| Codes | Record codes (M1-B) and step codes ("P1 Anchor") appear on owner screens. | Useful to staff, noise to owners. |
| Own progress | Progress is shown as lists and a year path. No chart shows an owner's own trend, such as scores across checkpoints or check-ins across weeks. | The proof the programme promises is not visible to the person earning it. |
| Home screen | There is no web app manifest, so the site can't be installed as an app icon. | Owners have to find it in the browser every time. |

Not yet checked: the 320 px and 200% zoom pass and a TalkBack screen-reader pass, both already open in PROGRESS.md.

## Findings in the architecture

The core design is strong and should stay: one door for every read and write, role and assignment checks on every call, nothing ever deleted, one database transaction per request, and 348 tests plus a browser walk. The risks are distance, chattiness, and the lack of a safety net around deploys.

| Area | Today | Risk |
| --- | --- | --- |
| Distance | The API runs in Tokyo (Vercel's hnd1 region) beside the Supabase database, also in Tokyo. The users are in Kerala. | Every screen waits for at least one India to Tokyo round trip, often two or three. Vercel and Supabase both offer Mumbai regions. |
| Chatty pages | Every page fetches fresh on every visit, with no shared cache. The mission page makes two calls, the scorecards page four, the Hackathon admin overview five. | Going back and forth refetches everything, and each fetch pays the distance above. |
| Queries per call | All data sits in one JSON table. Owner lists and pilot measures loop owner by owner, a query or more each. | Fine for a pilot; slow at a few hundred owners. |
| First load | The main script is 309 KB (92 KB compressed) and holds every Diamond screen. The Hackathon loads separately (96 KB). | Members download screens for every role on their first visit. |
| Reaching people | Email only, through Resend's free plan of 100 a day, for the Hackathon. Diamond sends nothing. No WhatsApp, SMS or push. | Reminders and feedback depend on an inbox many owners rarely open. |
| Offline | No service worker. Hackathon fields keep a draft in the browser; Diamond forms keep nothing if the page reloads. | A dropped connection on a phone can cost a member their typing. |
| Sign-in tokens | Signed tokens are not stored, so they can't be ended early. A password change leaves other devices signed in. | A lost phone stays signed in for up to 30 days unless the account is switched off. |
| Watching production | Errors go to the server log only. There is no error tracking, uptime alert or product analytics. | Nobody knows a screen broke until someone reports it, and no one can see where users drop off. |
| Delivery | Changes go straight to main and deploy to production (HK-39). There is no CI, so the tests and the walk run only when someone remembers. | Fine with no users; risky the day real owners join. |
| Backups | Not verified in this review. | Open question for the Supabase project. |

## What the research says

The coach is what works. In trials of small-business training, one-to-one mentoring raised profits by 20% where classes did nothing, while SMS, voice-message, Zoom and AI-chatbot versions faded or had no effect. The app's job is to make coaches faster and keep owners steady between coach contacts, not to replace the coach.

| Finding | Evidence | What it means here |
| --- | --- | --- |
| The coach is the active ingredient | Mentoring by a local businesswoman raised weekly profits 20% where classroom training did nothing ([AEA](https://www.aeaweb.org/doi/10.1257/app.20170042)). SMS training in Kenya left nothing at 12 months ([IGC](https://www.theigc.org/publications/short-messages-fall-short-micro-entrepreneurs-experimental-evidence-kenya)); weekly voice messages to 2,391 clients in India were 48% heard, with no average effect ([IPA](https://poverty-action.org/study/rules-thumb-providing-timely-useful-financial-management-advice-scale-india)). | Spend effort on the coach's queue and turnaround first. Reminders support coaching; they never stand in for it. |
| One small next step, in the owner's own words | If-then plans ("when X, I will Y") add d = 0.65 to goal attainment across 94 tests ([Wang et al.](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full)). Reminders naming a client's own goal raised savings 16%; generic ones did nothing ([NBER](https://www.nber.org/bah/2010no3/do-reminders-increase-saving)). | A "Today" card with one step and its time. Each mission starts with a one-line plan the owner writes, and reminders quote it. |
| Forgive misses, don't rank people | Highlighting a broken streak lowers later engagement ([CU Boulder](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)). A course with a leaderboard lowered motivation and exam scores ([Hanus & Fox](https://dblp.org/rec/journals/ce/HanusF15)). Paying people for coming back after a miss was the best of 54 gym programmes ([Nature](https://media.nature.com/original/magazine-assets/d41586-021-03400-x/d41586-021-03400-x.pdf)). Training with a friend doubled loan demand in Ahmedabad ([J-PAL](https://www.povertyactionlab.org/print/pdf/node/1512?lang=en)). | Count weeks checked in, with one repair a month. A "welcome back" goes straight to the next step. Take the rank off the home; use cluster-partner pairs instead. |
| Teach at the moment of need | Swipe-through tutorials did not help 70 users ([NN/g](https://www.nngroup.com/articles/mobile-tutorials/)). A stamp card with 2 of 10 pre-filled reached 34% completion against 19% ([Nunes & Drèze](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf)). 89% of users type the same field in different formats ([Baymard](https://baymard.com/blog/input-fields)). | Two lines on why each mission matters and a "See an example" from a fictional Kerala shop. Show progress with a reason. Check fields on submit, and accept "₹1,250" or "Rs 1250". |
| Reminders give a short bump | Texts doubled medication adherence across 16 trials (odds ratio 2.11) ([AJMC](https://www.ajmc.com/view/review-of-trials-finds-text-messages-boost-adherence)), but in HeartSteps the effect was gone by day 29 ([Klasnja et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6401341)). | At most one nudge a day and three or four a week. Event notices first ("your coach replied"), wording rotated, the owner picks the time. |
| Flags with reasons beat scores | A review of 38 learning dashboards found little evidence of impact, partly because they flag without saying why ([Springer](https://link.springer.com/10.1007/s10758-022-09613-x)). GitLab reviews red accounts weekly against monthly for the rest ([GitLab](https://handbook.gitlab.com/handbook/customer-success/csm/health-score-triage)). | One ranked coach queue. Each flag states its rule and an action ("Missed 2 check-ins: call"). A red flag needs a note within a week. |
| The phone's processor is the limit, not the network | India's median mobile download was 131.77 Mbps in August 2025 ([TelecomTalk](https://telecomtalk.info/india-sees-median-mobile-download-speed-jump/1000114/)). Chrome is 87.85% of mobile browsing ([StatCounter](https://gs.statcounter.com/browser-market-share/mobile/india)). A 3-second load on a mid-range phone allows about 365 KiB of compressed JavaScript ([Infrequently Noted](https://infrequently.org/2024/01/performance-inequality-gap-2024/)). | Keep the owner app well inside that budget, test on a slowed-down phone, and load the first screen in one call. |
| English by default, Malayalam where it pays | Kerala's literacy is 96.2% ([The Print](https://theprint.in/india/at-96-2-kerala-tops-indias-literacy-rate-chart-again-andhra-ranks-last-at-66-4/497749)). In Indian apps, only 20 to 25% switch the whole interface to a regional language ([IBS Intelligence](https://ibsintelligence.com/ibsi-news/3-fintech-start-ups-going-multilingual-to-cater-to-regional-india)). | A one-tap Malayalam switch. Translate help, examples, coach notes, reminders and the privacy notice first, and keep programme terms in English with a gloss. |
| Shallow, human, helper-friendly | Menu depth defeats new users even without text ([Microsoft Research](https://www.microsoft.com/en-us/research/project/uis-low-literate-users/)). Merchants often rely on someone else to work a payment app ([Jain et al.](https://merama.github.io/files/jain2021whois.pdf)). | At most two levels below home. A "Message my coach on WhatsApp" button on every screen. Views easy to show a helper. |
| Accessibility to WCAG 2.2 AA | The new criteria fail when a fixed bar hides a focused field, targets are under 24 px, or sign-in blocks paste ([W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)). Draft Indian rules from July 2026 would give private establishments two years to comply once final; they were not final as of October 2026 ([accessibility.build](https://accessibility.build/compliance/india)). | Build to WCAG 2.2 AA now and keep a conformance table in the repo. |
| India's data law binds from 13 May 2027 | The DPDP Rules phase in 18 months after November 2025: itemised notices in English and the person's language, breach reports within 72 hours, one-year logs, rights answered within 90 days, and real erasure when consent ends ([Gazette](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)). Storing data in Tokyo is lawful today. | A compliance pack before May 2027, including a narrow, deliberate exception to "nothing is deleted" for legally required erasure. |

| Channel | Role | Cost and rules in 2026 |
| --- | --- | --- |
| WhatsApp utility templates | Main nudge: feedback ready, changes asked, deadline near | About ₹0.115 a message plus GST, roughly ₹163 a month for 300 owners. Rupee billing is required by 31 December 2026 ([Meta](https://developers.facebook.com/docs/whatsapp/pricing)). Rates come from provider blogs; check Meta's rate card. |
| Web push from the installed app | Free second nudge | On iPhone only from a Home Screen app and a tap. Chrome keeps permission for installed apps ([Google](https://blog.google/chromium/automatic-notification-permission/)). |
| Email | Records, recovery links, coach summaries | Free plan 100 a day ([Resend](https://resend.com/docs/knowledge-base/what-is-resend-pricing)). Needs a verified sending domain; today's fallback sender reaches only the Resend account owner. |
| SMS | Fallback only | Needs TRAI DLT registration of the business, a sender name and every template ([TRAI](https://trai.gov.in/sites/default/files/2025-11/Directions_18112025_0.PDF)). |
| Passkeys | Repeat sign-in | 93% sign-in success against 78% for other two-step methods ([FIDO Alliance](https://fidoalliance.org/passkey-index-2026/)). Offer one after the first sign-in. |

The full sourced report is in [`research/coaching-app-elevation-research.md`](research/coaching-app-elevation-research.md), with the notes behind it in [`research/notes/`](research/notes/).

## The plan

Four phases over about 16 weeks for one developer, with the coach and content work running alongside. Phase 0 is the gate before real owners join. The data-law work has a fixed deadline: it must be live before 13 May 2027.

![Roadmap: Phase 0 safety net (weeks 1 to 2), Phase 1 guide and coach (weeks 3 to 6), Phase 2 reach owners (weeks 7 to 10), Phase 3 language and law (weeks 11 to 16); the gate before real owners join after Phase 0; data law binds 13 May 2027](elevation-plan-roadmap.png)

Phase 0 is the gate before real owners join. The later phases can shift, but the data-law work must be live before 13 May 2027.

Sizes: S is up to 2 days, M is 3 to 5 days, L is 1 to 3 weeks.

### Phase 0: a safety net (weeks 1 and 2)

Goal: nothing breaks silently once real people depend on the app.

- [ ] **CI on every push** (S): tests and the build run on GitHub before Vercel deploys; the browser walk runs nightly.
- [ ] **Error tracking and an uptime check** (S): every server error and screen crash is reported, and someone is told when `/api/health` fails.
- [ ] **Usage events** (M): opened, step started, submitted, reviewed, as add-only rows, so drop-off and turnaround can be seen.
- [ ] **A verified sending domain** (S): SPF, DKIM and DMARC, and `HK_MAIL_FROM` set, so emails reach owners instead of the Resend account.
- [ ] **A tested restore** (S): restore a Supabase backup into a scratch project once, and write down how.
- [ ] **Measure the distance** (S): time real calls from a phone in Kerala; if they are slow, plan the move of Vercel and Supabase to Mumbai.
- [ ] **Branches again** (S): once owners are real, work goes through a preview before it reaches production.

### Phase 1: guide every owner, speed up every coach (weeks 3 to 6)

Goal: every screen answers "what do I do now, and why", and coaches clear their queue faster.

- [ ] **A "Today" card** (M): one step, the minutes it takes and why it matters. When the next move is the coach's, it says so and offers a side task.
- [ ] **The owner's own plan** (M): one if-then sentence at the start of each mission, shown on the home and quoted in reminders.
- [ ] **Why and an example** (L, mostly content): two lines on why each mission matters and a "See an example" from a fictional Kerala shop, written with the client.
- [ ] **Progress inside a record** (S): "4 of 7 answered", "Everything is saved", and completeness checked on submit, not while typing.
- [ ] **A 30-second check-in** (M): opened from the Today card, pre-filled, with an example for each count; weeks checked in counted with one repair a month and a "welcome back" after a miss.
- [ ] **The coach on every screen** (S): the coach's name and a "Message my coach on WhatsApp" link; the rank moves off the home to the Board tab.
- [ ] **One coach queue for both programmes** (L): reviews oldest first with a turnaround chip, then flagged owners with the rule and the action, then everyone else.
- [ ] **Better reviews** (M): a "What's working, what to change, next step" template; a jump to the checks on a phone; "Confirm" instead of "Confirmed" on spot-checks; dates written out.
- [ ] **An admin heatmap** (M): owners by weeks (checked in, missed, late) beside each coach's turnaround, in both programmes.
- [ ] **A visual hierarchy pass** (M): one emphasised card per screen, 16 px minimum for help text, 44 px tap targets, empty states that name the action, and errors that stay on screen until read.

### Phase 2: reach people where they are (weeks 7 to 10)

Goal: the app lives on the home screen, and the right message arrives on the phone at the right time.

- [ ] **An installable app** (M): a web app manifest, icons, a service worker for the app shell with a "new version" prompt, and "Add to Home Screen" help on iPhone.
- [ ] **WhatsApp reminders** (M): utility templates for feedback ready, changes asked, mission open and deadline near, as one more outbox adapter, with opt-in at sign-up.
- [ ] **Push for installed apps** (M): asked only after the first submission, with a "Tell me when my coach replies" switch.
- [ ] **Faster screens** (M): one call per home screen, the last view shown at once and refreshed behind it, Diamond screens split by route, and a JavaScript budget checked in CI.
- [ ] **Offline drafts** (L): Diamond forms keep their drafts like the Hackathon's, last-good views are kept on the phone, and every replayed write carries an idempotency key.
- [ ] **Easier sign-in** (M): an email link for Diamond too, a passkey offered after the first sign-in, and a password change that signs out other devices.

### Phase 3: their language, the law, and finish (weeks 11 to 16)

Goal: owners can read the app in Malayalam, the data law is met with time to spare, and the app meets WCAG 2.2 AA.

- [ ] **Malayalam** (L): a one-tap switch; help, examples, reminders and the privacy notice translated and checked by a Malayalam-speaking coach on screen; Noto Sans Malayalam loaded only when chosen; `lang="ml"` marked.
- [ ] **The DPDP pack** (L): an itemised notice built from the visibility tiers in English and Malayalam, consent rows with version and language, "Your data" in a fixed place, correction requests and a nominee, a breach runbook, a retention schedule, legally required erasure, processor agreements, two-step sign-in for admins, and a legal review.
- [ ] **WCAG 2.2 AA** (M): the tab bar never hides a focused field, 24 px minimum targets, paste and autofill at sign-in, one status region for "Saved", reflow at 320 px, a TalkBack pass on a mid-range Android phone, and a conformance table in the repo.
- [ ] **Progress owners can see** (M): charts of their own scores across checkpoints and check-ins across weeks.
- [ ] **One design language** (M): one shell and one set of components for both programmes, with only the accent and the words differing.

Kept for later, on evidence: SMS only if WhatsApp misses owners; tests of reminder time and wording through the outbox; maintenance check-ins after the last mission, because training effects fade.

## How we will know it worked

Phase 0's usage events give the first baseline. Most targets should be set after four weeks of a real cohort; the few fixed below come from the programme's own rules or the research.

| Measure | Counted from | Target |
| --- | --- | --- |
| Owners who start the Today step in the same visit | Usage events: home opened, step started | Set after a 4-week baseline |
| Owners with a check-in this week, and owners back within a week of a miss | Check-in rows | Set after a 4-week baseline |
| Days from a mission opening to its submission, and owners past the cohort calendar | Mission rows and the cohort calendar | Set after a 4-week baseline |
| Submissions confirmed without a resubmission | Coach records | Rising cohort on cohort |
| Working days from submission to the coach's decision | Submissions and coach records | Within the promise shown to owners (3 working days today) |
| Red flags with a coach note within a week | Flags and notes | All of them |
| Notices delivered and read, by channel | Outbox rows and provider receipts | WhatsApp read rate above email's |
| Owners who choose Malayalam | Usage events | Watched, not targeted |
| Home screen ready on a mid-range Android phone | Field timing from usage events | Under 3 seconds for 3 in 4 visits |
| JavaScript an owner downloads first | Build output, checked in CI | Under 365 KiB compressed |
| Server errors and uptime | Error tracking and the uptime check | Every error seen within a day |
| DPDP pack and WCAG 2.2 AA table | The repo and a legal review | Live before 13 May 2027 |

## Decisions needed

Nine choices shape the plan: two are needed in Phase 0 and four before Phase 1 starts.

| Decision | Who decides | Needed by |
| --- | --- | --- |
| Who writes the "why it matters" lines and the worked examples, and who approves them | The client and the programme team | Phase 1 |
| The review turnaround promised to owners: 2 or 3 working days | The programme team | Phase 1 |
| Moving the rank off the home (the Board itself is part of the Specification) | The client | Phase 1 |
| How owners message their coach on WhatsApp: the coach's own number or one programme number | The programme team | Phase 1 |
| The WhatsApp business number, Meta business verification and the monthly budget (about ₹163 per 300 owners) | The programme team | Phase 2 |
| The sending domain and the sender name for email | The programme team | Phase 0 |
| Whether to move the API and database to Mumbai, once Kerala timings are measured | The development team | Phase 0 |
| Who translates and reviews Malayalam, and whether Diamond and the Hackathon both get it | The client | Phase 3 |
| How long CA-certified figures must be kept, the wording of a narrow exception to "nothing is deleted" for legally required erasure, and whether the programme relies on consent or a legitimate use | Counsel and a CA | Phase 3, before 13 May 2027 |
