# Designing a mobile-first web app for Indian (Kerala) small-business owner-operators

Research date: 7 December 2026. Older data is labelled with its year. "Company source" marks material published by or for the company itself.

## 1. Device and network reality (India and Kerala, 2025-2026) and what it implies for page weight and JavaScript

### Takeaway
Networks are fast at the median (Ookla puts it at about 130 Mbps in 2025) and data is among the world's cheapest. The binding limit is the CPU of mid- and low-end Android phones, plus slow-tail connections, not bandwidth. For an interactive (SPA-style) app, Alex Russell's 2024 P75 budget of about 365 KiB of compressed JS for a 3-second first load, and about 650 KiB for 5 seconds, is the defensible ceiling. Chrome on Android is about 88% of mobile browsing, so it is the one engine that must be excellent.

### Cited Findings
**Network speed and coverage**
- India's median mobile download speed was 131.77 Mbps in August 2025, ranking 25th globally. Median fixed broadband was 59.07 Mbps (98th). — [TelecomTalk citing Ookla](https://telecomtalk.info/india-sees-median-mobile-download-speed-jump/1000114/); [Voice&Data](https://www.voicendata.com/broadband/indias-mobile-internet-speeds-reach-new-highs-in-august-2025-10501159)
- For April-June 2025, one report gives a median of 136.53 Mbps. In H1 2025 most states and UTs were "well above 40 Mbps", with Lakshadweep the only region below 20 Mbps (16.55 Mbps). Delhi was highest at 168.14 Mbps. No Kerala-specific Ookla figure was surfaced. — [Fonearena citing Ookla](https://www.fonearena.com/blog/466169/indias-wireless-subscribers-june-2025-ookla.html)
- Opensignal (data from 1 Feb to 1 May 2025): Jio led 5G Availability at about 70% and Airtel led 5G speeds. Opensignal revised its 5G Availability metric in October 2025 and added "Time on 5G". Its latest India report (data 1 Oct to 29 Dec 2025) named Jio best 5G network. — [Fonearena](https://www.fonearena.com/blog/455440/jio-leads-5g-availability-airtel-tops-5g-speeds-opensignal.html/amp); [IEEE ComSoc techblog on Opensignal, Dec 2025](https://techblog.comsoc.org/2025/12/30/opensignal-real-world-5g-deployment-in-india-market-status-what-happened-to-5gi/)
- Alex Russell's global P75 network baseline for budgeting (2024) is 7.2 Mbps down, 1.4 Mbps up and 94 ms RTT. He also notes that "5G penetration is below 25%" in India's most populous areas (early 2024). — [Infrequently Noted, "The Performance Inequality Gap, 2024"](https://infrequently.org/2024/01/performance-inequality-gap-2024/)
- Kerala-specific 5G: one undated telecom headline reports Vodafone Idea rolling out 5G across all 14 Kerala districts. A TRAI Independent Drive Test for the Kerala licence area (Thrissur city, July 2026) exists, but its findings were not retrieved. — [IEEE ComSoc/Opensignal search context](https://techblog.comsoc.org/2025/12/30/opensignal-real-world-5g-deployment-in-india-market-status-what-happened-to-5gi/); [TRAI IDT listing](https://www.trai.gov.in/sites/default/files/2026-10/IDT_12102026_0.pdf) (weak, details unverified)

**Kerala connectivity**
- TRAI data as of 31 March 2025: Kerala has 3.65 crore telecom connections (1.87 crore rural, 1.78 crore urban) and a density of 99 per 100 people, up from 94 in 2023-24 and 89 in 2022-23. The India average is 68 per 100. Kerala's rural density is reported at 248 per 100 against 62 urban. That is almost certainly an artefact of where connections are registered, so treat it with caution. — [Onmanorama, 21 June 2025](https://www.onmanorama.com/news/business/2025/06/21/kerala-internet-penetration-connectivity-trai.html)
- Average monthly data use per mobile subscriber in India was 22.19 GB in March 2025, up from 19.3 GB a year earlier and 9.77 GB in 2019. — [Onmanorama citing TRAI](https://www.onmanorama.com/news/business/2025/06/21/kerala-internet-penetration-connectivity-trai.html)
- Internet penetration: IAMAI-ICUBE 2023 put Kerala at 69%, behind Goa at 73%. The IAMAI-Kantar 2024 report lists Kerala at 72% at or near the top, but the snippet is ambiguous about the ranking. — [IAMAI 2023 PDF](https://www.iamai.in/sites/default/files/research/INTERNET%20IN%20INDIA%202023.pdf); [IAMAI-Kantar 2024 PDF](https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf)
- India had about 958 million active internet users in 2025 (IAMAI-Kantar, released January 2026), up about 8%. Rural users were about 548 million (57%), growing nearly four times faster than urban. — [Business Today](https://www.businesstoday.in/technology/news/story/indias-internet-user-base-tops-950-million-as-rural-growth-ai-drive-adoption-513353-2026-01-29); [YourStory](https://yourstory.com/2026/01/indias-internet-user-base-crosses-950-million-2025-iamai-report)

**Data cost**
- Cable.co.uk's 2022 study put India's average price at $0.17 per GB, third cheapest in the world after Israel ($0.04) and Italy ($0.12). An earlier edition (2019) gave $0.26 per GB against a $8.53 global average. — [91mobiles](https://www.91mobiles.com/hub/india-cost-mobile-data-rates-report/); [Business Standard 2019](https://www.business-standard.com/article/pti-stories/india-offers-world-s-cheapest-mobile-data-packs-uk-report-119030501015_1.html)
- Russell: Reliance Jio pushed the price of a mobile megabyte down by about 90% across subcontinental carriers. — [Infrequently Noted 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/)

**Devices**
- Counterpoint, full-year 2025: India smartphone shipments grew about 1% in volume and 8% in value. Premium phones (over ₹30,000) were a record 22% of volume. Sub-₹15,000 phones were squeezed by memory and component costs, and Counterpoint expects a 2026 volume decline with the sub-₹15,000 segment hit hardest. — [Fonearena](https://www.fonearena.com/blog/474743/india-smartphone-market-2025-counterpoint.html); [GSMArena](https://www.gsmarena.com/counterpoint_1_in_5_smartphones_shipped_in_india_in_2025_were_premium_models-news-71366.php)
- Q3 2026: overall shipments fell 20% and sub-₹20,000 shipments fell 47%, as memory-driven price rises pushed models into higher price bands. — [Smartprix](https://www.smartprix.com/bytes/samsung-returns-to-no-1-in-india-as-sub-₹20000-phone-shipments-drop-47/)
- RAM prices rose sharply from August 2025 (CLSA said volumes fell about 25% in January 2026). OEMs are exploring cuts to base RAM configurations. — [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/indias-smartphone-shipment-decline-in-q425-slump-to/502079); [TechCrunch, July 2026](https://techcrunch.com/2026/07/17/ai-driven-memory-crunch-jolts-indias-smartphone-market/)
- Android version share in India, mobile and tablet, November 2026 (StatCounter): Android 16 38.01%, 15 19.06%, 13 9.55%, 14 9.35%, 12 6.56%, 11 6.14%. — [StatCounter](https://gs.statcounter.com/android-version-market-share/mobile-tablet/india)
- iOS reached a record 7% share in India (early 2024), though Apple "doesn't even crack the top five" in shipments. — [Infrequently Noted 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/)
- Russell's reference device for budgets is the Samsung Galaxy A51 class: 4×A73 + 4×A53, about $150 refurbished, with the Nokia G100 (about $100) as a stand-in. Such devices are "15-25% as fast" as developers' phones. — [Infrequently Noted 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/)

**Browsers**
- StatCounter, mobile browsers in India, July 2026: Chrome 87.85%, Opera 4.74%, Safari 4.29%, UC Browser 1.73%, Samsung Internet 0.62%. June 2026 was similar (Chrome 88.7%, Samsung Internet 0.61%). — [StatCounter mobile India](https://gs.statcounter.com/browser-market-share/mobile/india)

**Budgets (Russell 2024, P75, compressed, first load)**
- 3-second target: markup-heavy sites get 1.4 MiB total with only 75 KiB of JS. JS-heavy sites get 730 KiB total, split 365 KiB markup and 365 KiB JS.
- 5-second target: markup-heavy sites get 2.5 MiB with 100 KiB of JS. JS-heavy sites get 1.3 MiB, split 650 KiB and 650 KiB.
- With five TLS connections, the 3-second JS-heavy budget falls to about 460 KiB total, with about 230 KiB for script. JS is "at least three times more expensive, byte-for-byte" than HTML, CSS, images or fonts. — [Infrequently Noted 2024](https://infrequently.org/2024/01/performance-inequality-gap-2024/)
- Zerodha (forum reply attributed to founder Nithin Kamath, not an official doc): Kite is minimal so it works across devices, runs on slow connections and is easier for less tech-savvy users. — [TradingQnA](https://tradingqna.com/t/why-is-kite-built-with-such-a-minimal-interface/6373)

### Inferences
- Budget for the slow tail, not the median. Median speed is high, but a shop owner may open the app in a back room, a market lane or on a congested cell. Treat about 365 KiB of compressed JS for the first owner screen as the ceiling, and aim for about 230 KiB if the app connects to several origins (API, storage, fonts).
- Fewer origins matters. With the API in Tokyo and the static site on Vercel's edge, each cold API call pays a long round trip. Batch the first-screen data into one call, cache the last view locally and show it instantly. Consider whether an India region (e.g. Mumbai) for the database would cut RTT. The latency itself was not measured, see Gaps.
- Device mix is shifting both ways. Premium phones are a growing share of new sales, but the memory-price shock is pushing entry phones up in price, so owners will likely keep older 3-4 GB phones longer. StatCounter shows about 13% of Android traffic on Android 11-12, which still run current Chrome. Test on an A51 or G100 class device, or a CPU-throttled Chrome profile, not on the developer's phone.
- Design for Chrome on Android first. Samsung Internet (0.6%) and UC (1.7%) are a smoke test. Safari at about 4% covers iPhone-owning clinic owners and coaches.
- Data cost is not the barrier (₹15-20 per GB range). Byte savings pay off in speed and battery, not rupees.

### Gaps
- No Kerala-specific Ookla or Opensignal figures (median speed, 5G availability or latency) were found. TRAI's Kerala drive-test findings (July 2026) were not retrieved.
- No public split of India's installed base by RAM (2/3/4/6 GB) was found. Counterpoint's November 2025 installed-base report is paywalled.
- No reliable share of traffic arriving via in-app browsers (WhatsApp, Instagram, Facebook webviews) in India was found. StatCounter does not break this out, and Android WhatsApp typically hands links to the default browser or Custom Tabs, which was not verified with a source.
- Round-trip latency from Kerala to a Tokyo-hosted Postgres was not measured or sourced.
- No current Cable.co.uk 2025-2026 India per-GB figure was found.

## 2. Language: Malayalam preference, evidence on bilingual or vernacular UIs, Malayalam text in UI, and translation workflow

### Takeaway
Kerala is near-universally literate (96.2%, NSO 2017-18), so most owners can read Malayalam. English comfort is the variable, not literacy itself. Indian apps that offer vernacular UIs see only 20-25% of users switch the UI language (Khatabook 2022, Meesho 2022), while content and voice in Indic languages are far more widely used. The evidence favours an English-first UI with an easy Malayalam toggle and Malayalam help, explanations and notifications, over a forced full switch. Malayalam is a "tall" script that needs more line height (UX4G uses 1.8 for Devanagari) and careful font metrics.

### Cited Findings
**Language preference**
- IAMAI-Kantar 2024 (released January 2025): nearly 98% of internet users accessed content in Indic languages, with Tamil, Telugu and Malayalam among the most popular. 57% of urban internet users prefer Indic-language content. — [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/internet-users-in-india-set-to-cross-900-mn-led-by-indic/485634); [Storyboard18](https://www.storyboard18.com/how-it-works/57-percent-internet-users-prefer-internet-content-in-indic-languages-in-urban-india-report-24598.htm)
- The same report classes Malayalam, Tamil and Telugu as "high-conversion" languages for online activity, attributed to strong local-language affinity and content availability. — [IAMAI-Kantar 2024 PDF](https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf) (via search snippet; the PDF text could not be extracted)
- Lack of local-language content was cited by 13% of non-users as a reason for being offline (2024 edition), behind lack of awareness (25%) and affordability (16%). — [Business Standard](https://www.business-standard.com/industry/news/india-to-exceed-900mn-internet-users-by-2025-125011600669_1.html%20)
- Kerala literacy is 96.2% (NSO survey, July 2017 to June 2018), the highest of any state: 97.4% male, 95.2% female. The all-India rate is 77.7%. This measures literacy in any language, not English. — [The Print](https://theprint.in/india/at-96-2-kerala-tops-indias-literacy-rate-chart-again-andhra-ranks-last-at-66-4/497749); [Scroll](https://scroll.in/latest/972540/scroll_in)

**Vernacular UI adoption in Indian apps (company sources)**
- Khatabook (January 2022 release): available in 13 regional languages, with "close to 25%" of users using the app in a regional language. Engagement comes mostly from tier II and III cities. — [IBS Intelligence](https://ibsintelligence.com/ibsi-news/3-fintech-start-ups-going-multilingual-to-cater-to-regional-india); [Entrepreneur](https://www.entrepreneur.com/article/344167)
- Khatabook's vernacular influencer campaign aimed at South India reported 60% incremental install growth and a 20% lower cost per install. This is an agency case study, self-reported. — [Influencer.in](https://www.influencer.in/blog/leveraged-vernacular-influencer-marketing-to-achieve-1-million-app-installs-for-khatabook/)
- Meesho: the Hindi UI reached 20% adoption in about a year. Meesho then added 8 more languages in August 2022 to "tap 377 mn potential user base". It says 70% of customers from tier 4+ regions prefer vernacular languages, and that vernacular use and voice search rose 162% and 40% (no baseline given). — [Business Standard](https://bsppd.business-standard.com/article/companies/meesho-adds-8-new-vernacular-languages-to-tap-377-mn-potential-user-base-122081200231_1.html); [Meesho blog](https://meesho.io/blog/meesho-adds-8-new-vernacular-languages-to-its-platform); [Outlook Startup](https://startup.outlookindia.com/sector/e-commerce/vocal-for-local-how-e-commerce-platforms-are-using-vernacular-languages-to-win-over-indian-consumers-news-8805)
- PhonePe's business app introduced voice notifications for payments in 9+ Indian languages (December 2020). — [YourStory](https://yourstory.com/2020/12/fintech-startup-phonepe-launches-vernacular-voice-notifications-business-app/amp)
- Meta's WhatsApp Business AI (May 2026) launched in "all native languages in India". — [Meta newsroom](https://about.fb.com/news/2026/05/introducing-business-ai-on-whatsapp-for-small-businesses-in-india/)

**Malayalam typography in UI**
- Material Design classifies Malayalam (ml) and Hindi (hi) as "Tall" scripts, whose line height is "slightly larger than Latin". Material advises adjusting the Latin type scale for sizes smaller than title styles. — [Material Design 2, Language support](https://m2.material.io/design/typography/language-support.html)
- India's government design system UX4G 3.0 uses Noto Sans (400/500/600/700) with a system-ui fallback. It sets body line-height at ≥1.5× and Hindi (Devanagari) at 1.8, a 16 px minimum body size with a 12 px absolute floor, and Body/M at 16/24 px. It has no Malayalam-specific guidance. — [UX4G Typography](https://www.ux4g.gov.in/foundations/typography)
- Malayalam's vertical stacking means the line-height to font-size ratio must keep stacked parts from being clipped. Noto's UI metrics follow a single set for all scripts, which Santhosh Thottingal says can make some Noto Indic fonts look awkward. — [Thottingal, Web Typography notes](https://docs.thottingal.in/web-typography)
- Malayalam's vertical conjuncts need space below the baseline. Squeezing them into Latin metrics would damage about 700 conjunct shapes (in the context of the Rachana typeface). — [TUGboat 41:2, Hussain et al.](https://TUG.org/TUGboat/tb41-2/tb128hussain-beyond.pdf)
- Noto Sans Malayalam is an unmodulated sans with 364 glyphs and multiple weights. — [Fontsource](https://fontsource.org/fonts/noto-sans-malayalam/about)
- Google Fonts' metrics guide warns that very tall bounding boxes in such scripts can produce very loose line heights if metrics are not managed. — [Google Fonts guide, metrics](https://googlefonts.github.io/gf-guide/metrics.html)

### Inferences
- Make it bilingual, not translated wholesale. With 20-25% opt-in rates for vernacular UIs in mass-market Indian apps, and a highly literate but mixed-English Kerala audience, keep English as the default and offer a one-tap "മലയാളം" toggle that remembers the choice. Put Malayalam where it pays most: explanations, help text, empty states, coach notes and reminder messages.
- Keep programme terms (Diamond, Strong, Meets standard, gate names) in English as proper nouns, because they are fixed product vocabulary that coaches use, and gloss them in Malayalam on first use. Indian bilingual apps commonly keep brand and product nouns in English (inference, not sourced).
- Typography:
  - Use Noto Sans Malayalam (or Anek Malayalam, Manjari or Gayathri) loaded only when Malayalam is selected, with `unicode-range` subsetting so English users never download it.
  - Set Malayalam body line-height at about 1.7-1.8, by analogy with UX4G's Devanagari 1.8.
  - Use a minimum body size of 16 px.
  - Never fix the height of buttons or chips holding Malayalam text. Let them wrap, and test for clipped conjuncts.
- Malayalam words are long (agglutinative). Design buttons and table headers to wrap to two lines rather than truncate.
- For a small team: keep strings in one JSON per locale and have a native-speaking coach review them in context (screenshots), not as a spreadsheet. Machine translation is fine as a first draft only (inference, no source found).

### Gaps
- No Kerala-specific figure was found for the share of smartphone users who prefer a Malayalam UI over English.
- No published English-to-Malayalam text-expansion percentage was found for UI strings.
- No current (2025-2026) vernacular-UI adoption figures were found for PhonePe, Google Pay, Khatabook, OkCredit or Vyapar. No company source was found describing Malayalam-specific design or translation workflow at these firms.
- Noto Sans Malayalam's actual ascent and descent values, and file size per weight, were not retrieved.
- No Census 2011 figure on English bilingualism in Kerala was retrieved.

## 3. Low-literacy and low-English-confidence design: icons, voice, plain language, numbers and dates, errors, and study evidence

### Takeaway
Microsoft Research India's decade of fieldwork (570 participants, 700+ hours) found non-text designs (graphics, photos, voice) strongly preferred by low-literate users. Its CHI 2013 work found that deep menu hierarchies defeat novice users even when the UI is text-free, so shallow navigation matters as much as wording. Google's Next Billion Users research says to put voice in one tap with standard icons and to expect code-switching. It also warns that users blame themselves when voice fails and avoid speaking in crowded places, so voice should be optional, never required. Merchants often rely on helpers to operate payment apps.

### Cited Findings
- MSR India "UIs for low-literate users": more than 700 hours in the field and 570 participants from low-income, low-literate communities in India, the Philippines and South Africa. "Non-textual designs were strongly preferred over standard text-based interfaces." First-time non-literate users could navigate meaningfully "with minimal or no external assistance". Applications built covered informal job search, health information, and mobile banking and payments. — [Microsoft Research project page](https://www.microsoft.com/en-us/research/project/uis-low-literate-users/)
- Medhi, Sagar and Toyama (2007, ITID): text-free UIs make "liberal use of graphics and photographs" and use voice for information normally given as text. They were designed ethnographically with domestic workers in Bangalore. — [Medhi et al. 2007 PDF](https://courses.cs.washington.edu/courses/cse490c/18au/readings/medhi-2007.pdf)
- CHI 2013 (MSR India, 60 participants from low-income Indian communities): textual literacy correlates with Raven's Progressive Matrices scores. Both predict performance navigating UI hierarchies, even text-free ones. — [Microsoft Research](https://www.microsoft.com/en-us/research/project/uis-low-literate-users/); [UW reading list, Medhi Thies 2015 review](https://courses.cs.washington.edu/courses/cse490c/18au/readings/medhi-thies-2015.pdf)
- Low-literacy users "avoid complex functions, and primarily use mobile phones for voice communication only." — [Microsoft Research](https://www.microsoft.com/en-us/research/project/uis-low-literate-users/)
- Google NBU Voice Playbook (2021):
  - Use simple, standard icons (not "'50s-style microphones") that take up more space and need "no more than one tap".
  - Split spoken output into shorter, simpler sentences.
  - Support pauses and users who "switch from one language to another".
  - New users blame themselves for misrecognition ("it couldn't understand my accent") and give up after a few failures.
  - Some fear speaking aloud makes them seem uneducated, and people avoid voice in crowded places for fear of being overheard. — [Google, "How to help people navigate the internet, voice-first"](https://blog.google/technology/next-billion-users/voice-users-playbook/)
- Google India (2019): for many Indians voice search is the first choice over text, and Hindi was the second-most-used Assistant language globally. — [Google India blog](https://blog.google/around-the-globe/google-asia/more-accessible-internet-india)
- COMPASS 2021 (Jain, Varanasi, Dell): 24 low-income merchants and 10 agents. Merchants' lack of training on digital payment apps led them to rely predominantly on others. — [Jain et al. 2021 PDF](https://merama.github.io/files/jain2021whois.pdf) (from search snippet; full text could not be extracted)
- Pal et al., "Digital Payment and its Discontents": 200 shopkeepers in Mumbai and Bengaluru. Digital adoption rose during the 2016 cash shortage and fell once new notes were available, framed around trust and control. — [Pal et al. PDF](https://prch.github.io/files/Digital_Payments_and_its_Discontents.pdf)
- De (arXiv 2025): 14 home-based small-business users in India adapted personal WhatsApp for business through their networks. Moving to the formal WhatsApp Business platform added complexity and cost. — [arXiv 2502.10913](https://arxiv.org/abs/2502.10913)
- Number format: JavaScript's `Intl.NumberFormat("en-IN")` uses Indian lakh and crore digit grouping (e.g. 1,23,456). — [MDN Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)
- UX4G sets a minimum body size of 16 px, body line-height ≥1.5× and a 12 px floor for captions. — [UX4G Typography](https://www.ux4g.gov.in/foundations/typography)

### Inferences
- **Navigation:** keep the owner's world to one home screen with at most two levels below. MSR's hierarchy finding suggests depth hurts low-literacy and novice users even with good icons. Use a bottom bar of 3-4 labelled icons, never icon-only.
- **Icons:** always pair an icon with a short text label in the chosen language. Use the same icon for the same concept everywhere (e.g. one icon for "submit for review").
- **Voice:** offer optional voice-to-text on long free-text fields (notes, reflections) using the device keyboard's built-in mic, which already supports Malayalam on Gboard (inference, not verified here). Do not build a custom voice UI. Owners in a busy shop will often avoid speaking aloud.
- **Numbers and money:** display ₹ with Indian grouping (`en-IN`) and abbreviate large figures as "₹12.5 L" or "₹1.2 Cr" in summaries, with the full figure on detail. Use digits, not words. Low-literate users are often numerate (inference from MSR's use of numbers in text-free UIs; not directly sourced).
- **Dates:** prefer "7 Dec" or "7 Dec 2026" over 07/12/2026, which is ambiguous with the US format. Add relative cues ("in 3 days", "due today") (inference).
- **Errors:** say what happened and what to do, in one short sentence, in the member's language. Never show codes alone. Keep the existing plain-language rule (CLAUDE.md) and add Malayalam versions of the top 20 error and toast strings first.
- **Help:** design for the helper. A family member, staff member or coach often operates or explains the app (COMPASS 2021). Read-only views that are easy to screen-share, and "send this to my coach on WhatsApp" links, fit how help actually happens.

### Gaps
- No source was found giving a specific target reading level (e.g. grade level) for Indian or Malayalam UI copy.
- No study was found specifically on Kerala small-business owners' digital literacy or English comfort.
- The detailed findings of Medhi et al. 2011 (TOCHI, "Designing mobile interfaces for novice and low-literacy users", on live operators, spoken output and hierarchy depth) were not retrieved.
- No source was found on Indian users' preferred date format in apps.
- Malayalam speech-recognition accuracy for Gboard and Chrome Web Speech was not sourced.

## 4. Design benchmarks: Groww, Zerodha Kite, Razorpay, Khatabook, Vyapar (home, progress, notifications, empty states, trust, onboarding, design systems)

### Takeaway
The public record supports three principles more than specific pixel values. Zerodha shows restraint: notifications only when important, no dark patterns or gamification, and a minimal UI that works on slow connections. Groww puts simplicity and safety first and runs a dedicated design team. Razorpay's Blade system shows separate mobile and desktop type scales, spacing tokens and light/dark themes. Published type scales and colour tokens for Groww, Kite, Khatabook and Vyapar were not found. India's UX4G system offers a usable, published Indian-context type scale.

### Cited Findings
- **Zerodha (company source):**
  - Its philosophy page states no incessant push notifications, no UI dark patterns or gimmicks, and no forced sign-up. — [Zerodha philosophy](https://zerodha.com/about/philosophy)
  - Zerodha sends an email or notification only when it is important, guided by "don't do unto others" (October 2024). — [Zerodha, "On user disengagement"](https://zerodha.com/z-connect/updates/on-user-disengagement); [Zerodha Tech blog](https://zerodha.tech/blog/user-disengagement/)
  - Nithin Kamath defines dark patterns in finance apps as pushy notifications, hidden charges and gamified interfaces that nudge users against their interests. — [Zerodha Z-Connect](https://zerodha.com/z-connect/subtext/dark-patterns-in-finance-apps)
  - Kite marries "speed with simplicity" to attract first-time traders (2020 review). — [YourStory App Fridays](https://yourstory.com/2020/11/app-kite-zerodha-speed-simplicity-first-time-stock-trader)
- **Groww (company and sponsored sources):**
  - A design team of 20+ designers works in pods, and it tripled since 2017.
  - "simplifying the user experience is our main value proposition". Design is the "core asset" for becoming "India's most trusted finance brand" (Adit Gupta, Senior Director of Product Design).
  - Users check the app daily. — [Figma customer story](https://www.figma.com/customers/figma-helps-groww-simplify-investing/)
  - The CTO says the focus is "simplicity and safety". The founders spent 2016-17 researching users, and say first-time investors can sign up and invest in minutes. — [YourStory 2020](https://yourstory.com/2020/06/product-roadmap-flipkart-mafia-groww-simpler-customisation); [YourStory 2019](https://yourstory.com/2019/05/first-time-investors-find-simplicity-of-groww)
- **Razorpay Blade (open source):**
  - A cross-platform design system for React Web, React Native and Svelte.
  - It has separate typography scales for desktop and mobile, and a fix to the desktop scale is recorded in the release notes.
  - Token categories include colour, typography, spacing, size and elevation. Light and dark modes are built in. — [GitHub razorpay/blade](https://www.github.com/razorpay/blade); [Blade tokens naming RFC](https://github.com/razorpay/blade/blob/master/rfcs/2021-01-04-tokens-naming-convention.md)
  - Spacing tokens are mapped to Figma variables. — [Figma blog](https://www.figma.com/blog/how-razorpay-sharpened-developer-workflows/)
- **UX4G (Government of India design system 3.0):**
  - Noto Sans is used throughout.
  - Body sizes: Body/L 18/24, Body/M 16/24, Body/S 14/20 and Body/XS 12/16.
  - Headings run from 40/44 down to 14/16. Labels are 16/20 down to 11/14.
  - On mobile (≤576 px), headings step down one size (e.g. 32 → 28 px).
  - Hindi line-height is 1.8. — [UX4G Typography](https://www.ux4g.gov.in/foundations/typography)
- **Khatabook:** available in 13 languages, with about 25% of users in a regional language (2022). No published design system or design blog content was found. — [IBS Intelligence](https://ibsintelligence.com/ibsi-news/3-fintech-start-ups-going-multilingual-to-cater-to-regional-india)

### Inferences
- **Notifications:** follow Zerodha. Send only notifications tied to an action the owner must take (review returned, gate due in 3 days), and none for "engagement". This fits short working-day sessions and builds trust.
- **Home screen:** use one "what to do next" card (the single next step on the ladder), then progress, then everything else. Groww's "simplicity is the value proposition" and Kite's minimal UI support a home that answers "what do I do now?" in one glance (inference).
- **Progress:** show it as a calculated ladder or stepper using the app's existing words (Not Yet, Meets standard, Strong), not percentages or points. Avoid gamified streaks, per Kamath's dark-pattern definition.
- **Empty states:** one sentence on what this section is for, plus one button that starts it. Use the member's terms (consistent with CLAUDE.md copy rules).
- **Type scale:** adopting UX4G's body 16/24 and label sizes is a defensible, citable Indian-context baseline. Add a Malayalam line-height override of about 1.7-1.8.
- **Density:** coaches on laptops can get a denser layout (Razorpay's separate desktop and mobile scales are a precedent). Owners on phones get larger touch targets and fewer items per screen.

### Gaps
- No published design tokens (type scale, colours, spacing values) were found for Groww, Zerodha Kite, Khatabook, Vyapar or OkCredit. Blade's actual numeric values were not retrieved.
- No company design-blog posts from Khatabook, Vyapar, OkCredit, PhonePe or Meesho on home screens, empty states or onboarding were retrieved.
- No independent (non-company) usability evaluation of these apps was found.

## 5. Trust and credibility signals for Indian SMB users of a new app

### Takeaway
Indian business communication runs on WhatsApp: Meta cites Kantar 2025 that 91% of online adults chat with a business weekly. The research shows small merchants lean on people they know (family, agents, helpers) to adopt and trust digital tools. Trust signals that fit this audience are human and local: a named coach, WhatsApp contact, plain statements about who sees what, and no manipulative patterns. Badges and security jargon matter less.

### Cited Findings
- 91% of online adults in India chat with businesses weekly (Kantar 2025, cited by Meta). Small businesses' biggest support challenge is handling high query volumes with limited staff (Meta). — [Meta newsroom, May 2026](https://about.fb.com/news/2026/05/introducing-business-ai-on-whatsapp-for-small-businesses-in-india/); [Meta newsroom, Sept 2025](https://about.fb.com/news/2025/09/bringing-new-tools-to-help-businesses-boost-engagement-customer-support-and-discoverability/)
- WhatsApp Business AI (May 2026) answers customer queries 24/7 in all Indian languages, and the owner can take over complex conversations. This is a company source. — [Meta newsroom](https://about.fb.com/news/2026/05/introducing-business-ai-on-whatsapp-for-small-businesses-in-india/)
- Low-income merchants rely predominantly on others to use payment apps because they lack training. The study is centred on trust, fraud and privacy. — [Jain, Varanasi, Dell, COMPASS 2021](https://merama.github.io/files/jain2021whois.pdf)
- Shopkeepers' digital payment adoption reversed when cash returned, a pattern framed around trust and control. — [Pal et al.](https://prch.github.io/files/Digital_Payments_and_its_Discontents.pdf)
- Home-business owners adapt WhatsApp via their personal networks. The formal WhatsApp Business platform added complexity and cost. — [De, arXiv 2025](https://arxiv.org/abs/2502.10913)
- Zerodha frames trust as restraint: no dark patterns, no hidden charges, no pushy notifications. Groww's CTO frames it as "simplicity and safety". — [Zerodha](https://zerodha.com/z-connect/subtext/dark-patterns-in-finance-apps); [YourStory](https://yourstory.com/2020/06/product-roadmap-flipkart-mafia-groww-simpler-customisation)
- Voice users fear being overheard in crowded settings, a privacy concern relevant to shop-floor use. — [Google NBU Voice Playbook](https://blog.google/technology/next-billion-users/voice-users-playbook/)

### Inferences
- **Show a human:** put the assigned coach's name and photo on the owner's home screen, with a "Message on WhatsApp" button (a `wa.me` link, no API needed). This is the strongest trust cue for this audience and matches how help already flows.
- **Say who sees what:** add a plain line on sensitive screens, e.g. "Only you and your coach can see this. Cluster partners see a summary." The app already enforces visibility tiers, so make them visible in words.
- **Show that nothing is lost:** the app keeps every version (nothing deleted). Surfacing "Saved. Your earlier version is kept." reassures owners worried about mistakes.
- **No surprises:** no auto-playing prompts, no streak pressure, and no notifications without an action. Use consistent verbs between button and toast (already a project rule).
- **Sign-in:** OTP or magic-link sign-in that works when the link opens from WhatsApp, with the programme's branding (logo, a programme name owners recognise). Show the coach and programme name on the sign-in screen so owners know it is legitimate (inference).
- **Security cues:** keep them light and factual ("Secured sign-in", "Your data stays in the programme"). No evidence was found that padlock badges move Indian SMB trust.

### Gaps
- No independent 2025-2026 survey was found on what makes Indian SMB owners trust a new app (security badges, brand, human contact). Meta's figures are self-reported and promotional.
- No Kerala-specific trust or WhatsApp-usage data was found.
- No study was found on how Indian SMB users react to coach or mentor presence inside apps.
