# Accessibility standards and Indian data-protection law for a Kerala small-business programme web app (as of December 2026)

Scope note: research done 7 December 2026. The DPDP Rules 2025 were read in full from the Gazette text (G.S.R. 846(E)). Where a finding rests on a secondary source (blog, vendor, law-firm summary), it is marked. Nothing here is legal advice; the plan should budget a short review by Indian counsel before 13 May 2027.

---

## 1. WCAG 2.2 (and WCAG 3.0 status): what the new success criteria mean for a mobile web app with forms, dialogs and a bottom tab bar

### Takeaway
WCAG 2.2 AA (W3C Recommendation, 5 October 2023) is the standard to build to. Six of its nine new criteria are at Level A or AA, and three of those bite directly on this app: the bottom tab bar must not hide focused fields (2.4.11), every tap target must be at least 24 by 24 CSS px or well spaced (2.5.8), and sign-in must not depend on memory or puzzles (3.3.8). WCAG 3.0 is still a Working Draft (September 2026) and W3C says it will not replace WCAG 2 for years.

### Cited Findings
**Status and versions**
- WCAG 2.2 was published as a W3C Recommendation on 5 October 2023. 4.1.1 Parsing is obsolete and removed. The 2.0 and 2.1 success criteria are otherwise essentially the same in 2.2, so meeting 2.2 AA also meets 2.1 AA — [W3C, What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- WCAG 3 is an "incomplete draft that will change". The latest Working Draft was published in September 2026. It is "not expected to be a completed W3C standard for a few more years". WCAG 3 "will not supersede WCAG 2", and WCAG 2 will not be deprecated until several years after WCAG 3 is final. W3C recommends meeting WCAG 2.2 now as the best preparation — [W3C, WCAG 3 Introduction (updated 16 Nov 2026)](https://www.w3.org/WAI/WCAG3)
- A WCAG 3.0 explainer dated 10 September 2026 accompanies the latest draft — [W3C, WCAG 3.0 Explainer, Sept 2026](https://www.w3.org/TR/2026/DNOTE-wcag-3.0-explainer-20260910/)
- AbilityNet (writing from February 2026 information) expected a Candidate Recommendation around Q4 2027 and a final Recommendation no earlier than 2028. These dates predate the September 2026 draft and are provisional — [AbilityNet](https://abilitynet.org.uk/resources/digital-accessibility/what-expect-wcag-30-web-content-accessibility-guidelines)

**The nine new criteria in 2.2 (level; requirement; exceptions)**
- **2.4.11 Focus Not Obscured (Minimum), AA:** a component that receives keyboard focus must not be entirely hidden by author-created content. Content the user opened does not count if the user can reveal the focused component without moving focus — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **2.4.12 Focus Not Obscured (Enhanced), AAA:** no part of the focused component may be hidden — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **2.4.13 Focus Appearance, AAA:** the focus indicator must be at least as large as a 2 CSS px perimeter of the component and have 3:1 contrast between focused and unfocused states — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **2.5.7 Dragging Movements, AA:** anything done by dragging must also be possible with a single pointer without dragging, unless dragging is essential or the browser controls it — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **2.5.8 Target Size (Minimum), AA:** pointer targets must be at least 24 by 24 CSS px. There are five exceptions. **Spacing:** smaller targets pass if a 24 px circle centred on each does not touch another target or circle. **Equivalent:** the same function is available from another control that conforms. **Inline:** the target sits in a sentence or is limited by line height. **User agent:** the browser sets the size. **Essential:** the presentation is essential or legally required — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **3.2.6 Consistent Help, A:** if help mechanisms repeat across pages, they appear in the same relative order. Covered mechanisms: human contact details, human contact mechanisms, self-help options, and fully automated contact — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **3.3.7 Redundant Entry, A:** information already entered in the same process must be auto-filled or offered for selection when it is needed again. Exceptions: re-entry is essential, it is needed for security, or the earlier entry is no longer valid — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **3.3.8 Accessible Authentication (Minimum), AA:** no authentication step may require a cognitive function test (remembering a password, solving a puzzle) unless the step offers one of these: another method with no such test, a mechanism that assists (password managers, copy and paste), an object recognition test, or a personal content test. Password manager support and copy and paste are the W3C's examples of assistance — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **3.3.9 Accessible Authentication (Enhanced), AAA:** the same rule, but object recognition and personal content tests no longer qualify — [W3C, New in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

**Focus Not Obscured and sticky bars**
- Fixed headers and footers fail 2.4.11 when they completely hide a focused item (failure F110). A sticky footer passes when CSS `scroll-padding` keeps the focused item in view (technique C43) — [W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- Cookie banners and notifications fail if they fully hide the focused component. They pass if they are modal (dismissed before moving on), if scroll padding stops the overlap, or if a notification that needs no action closes when it loses focus — [W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- A proper modal dialog passes because it takes focus. A non-modal overlay that neither takes focus, traps focus nor closes when focus leaves is at risk. Content that pushes other content aside or reflows it, rather than covering it, passes. Authors should check every responsive breakpoint. The criterion covers keyboard focus, including switch and voice input — [W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)

### Inferences
- **Bottom tab bar:** the fixed tab bar is the app's biggest 2.4.11 risk. When a form field near the bottom gets focus (from a keyboard, switch access, or the "next" key on Android's soft keyboard), the bar can cover it. Set `scroll-padding-bottom` on the scroll container to the tab bar height plus safe-area inset. Also check the soft keyboard: Android Chrome resizes the viewport, so a tab bar at `bottom: 0` can ride up above the keyboard and cover the field. Hiding the tab bar while an input has focus avoids this.
- **Tab bar targets:** each tab must be at least 24 by 24 CSS px under 2.5.8. Icon-only buttons in record lists (edit, note, download) are the usual failures. Larger targets help less confident users. WCAG's AAA 2.5.5 asks for 44 by 44 px (not re-verified in this pass; see Gaps).
- **Dialogs (confirm steps, erase-my-data warning):** they must be real modals. Move focus into the dialog, return it to the trigger on close, and close on Escape or the Android back gesture. The native `<dialog>` element with `showModal()` provides most of this.
- **Consistent Help:** put "Help" or the coach/admin contact in the same position on every screen, for example always last in the header or always in a "More" tab. Copy can be in English and Malayalam.
- **Redundant Entry:** weekly check-ins and scorecards should pre-fill business name, sector, last week's figures and similar fields rather than ask again. Re-asking CA-certified figures for verification is allowed (the "essential" or security exception), but the screen should say why.
- **Accessible Authentication:** the sign-in field must allow paste and autofill (`autocomplete="email"`, `autocomplete="one-time-code"`, `current-password`). Never block paste on OTP or password fields. A magic link or OTP sent to email, WhatsApp or SMS counts as an "alternative method" only if the code can be pasted or filled automatically.
- **Dragging:** any reorder or slider control (for example, ranking goals or a score slider) needs tap alternatives such as up and down buttons or a number input.

### Gaps
- I did not fetch the full Understanding documents for 2.5.8 or 3.3.8. The exact text of AAA 2.5.5 (44 by 44 px) is stated from the WCAG spec family without re-verification.
- I did not confirm whether WCAG 2.2 has been adopted as an ISO/IEC standard (ISO/IEC 40500 revision).
- No W3C-published WCAG 3 timeline was found. W3C points to the AG Working Group GitHub wiki, which I did not fetch.

---

## 2. India's accessibility requirements: RPwD Act 2016 and Rules, GIGW 3.0, IS 17802, and 2024–2026 court rulings and notices

### Takeaway
The binding technical reference for ICT under the RPwD Rules is IS 17802 (equivalent to EN 301 549, which embeds WCAG 2.1 AA), added in May 2023. Section 46 of the Act reaches service providers "whether Government or private". The Supreme Court has struck down the merely "recommendatory" character of Rule 15 (*Rajive Raturi*, November 2024). It has also held that inclusive digital access is part of the right to life under Article 21 (April 2025). As of late 2026, the mandatory replacement rules (draft RPwD (Amendment) Rules 2026, July 2026) are still a draft. A private programme app is therefore exposed under the law but is not yet under a dated, enforceable ICT mandate. Building to WCAG 2.2 AA covers WCAG 2.1 AA, GIGW 3.0 and IS 17802's web clauses.

### Cited Findings
**Statute and rules**
- G.S.R. 359(E), dated 10 May 2023, amended Rule 15(1)(c) of the RPwD Rules 2017 to add IS 17802 as the accessibility standard for ICT products and services, covering websites, apps and ICT-based services. Sources give the effective date as either 10 or 11 May 2023 — [CABE Foundation](https://www.cabefoundation.com/p/standards-for-accessibility-of-ict.html); [BarrierBreak](https://www.barrierbreak.com/rpwd-act/)
- Section 46 of the RPwD Act puts accessibility duties on service providers "whether Government or private" (secondary sources quoting the Act) — [Vervali](https://www.vervali.com/blog/rbi-guidelines-for-accessibility-testing/); [HalfAccessible](https://halfaccessible.com/why-india-is-embracing-digital-accessibility-compliance-in-2026-wcag-is-17802-rpwd-act-massive-opportunities-for-digital-agencies/)
- Section 89 penalties under the RPwD Act: up to ₹10,000 for a first contravention, and ₹50,000 to ₹5 lakh for later ones (secondary) — [accessibility.build, India compliance page (reviewed 19 Oct 2026)](https://accessibility.build/compliance/india)
- IS 17802 (Part 1):2021, "Accessibility for the ICT Products and Services Part 1: Requirements", is listed by BIS as technically equivalent to EN 301 549 — [BIS, Know Your Standards](https://www.services.bis.gov.in/php/BIS_2.0/bisconnect/knowyourstandards/Indian_standards/isdetails/MjY3NTI=)
- IS 17802 is described as the technical adoption of EN 301 549 V3.2.1, which includes WCAG 2.1 AA (secondary) — [accessibility.build](https://accessibility.build/compliance/india)
- GIGW 3.0 aims at conformity with WCAG 2.1 Level AA and applies to government websites and apps — [GIGW 3.0, Accessibility guidelines](https://guidelines.india.gov.in/accessibility-guidelines-and-attributes/)
- Deque describes GIGW as mandatory for public platforms, with private companies "strongly encouraged" to follow it. Some vendors instead call IS 17802 legally enforceable for the private sector, so its private-sector status is contested — [Deque (German)](https://www.deque.com/de/accessibility-compliance/apac/india/); contrasting view at [DigitalA11Y](https://www.digitala11y.com/indias-digital-accessibility-laws-and-overview/)

**Court rulings**
- ***Rajive Raturi v. Union of India*, 2024 INSC 858 (8 November 2024):** the Supreme Court held Rule 15(1) of the RPwD Rules ultra vires the Act because it set recommendatory guidelines, not mandatory standards. It gave the Union three months to notify mandatory rules, with NALSAR's Centre for Disability Studies assisting — [Verdictum](https://www.verdictum.in/court-updates/supreme-court/rajive-raturi-v-union-of-india-2024-insc-858-rule-15-rpwd-rules-ultra-vires-the-legislative-intent-of-rpwd-act-1557945); [Disability Rights India](https://www.disabilityrightsindia.com/2024/11/supreme-court-holds-recommendatory.html)
- **Compliance hearing, 11 February 2026:** the Centre had circulated draft sectoral rules from July 2025, about five months late. Petitioners said the drafts are silent on sectors that need no prior government clearance, such as websites, so withholding a completion certificate cannot enforce compliance. The Court gave the Centre four more months to report — [ThePrint, 20 Feb 2026](https://theprint.in/judiciary/has-landmark-sc-order-on-accessibility-for-disabled-translated-on-ground-compliance-hearing-bares-gaps/2859044/)
- **Digital KYC judgment, 30 April 2025:** the Supreme Court held that "inclusive and meaningful digital access" to e-governance and welfare systems is part of the right to life and personal liberty under Article 21. It directed regulated entities, public or private, to follow accessibility standards, appoint digital accessibility nodal officers, and undergo periodic audits by certified professionals. The case is reported as *Amar Jain v. Union of India*, heard with *Pragya Prasun v. Union of India* (acid-attack survivors) — [SCC Online blog, 1 May 2025](https://www.scconline.com/blog/post/2025/05/01/directives-issued-to-ease-digital-kyc-for-acid-attack-victims-visually-impaired-sc-legal-news/); [Disability Rights India](https://www.disabilityrightsindia.com/2025/05/supreme-court-issues-directions-to-make.html)

**2026 draft rules and regulator moves (secondary sources)**
- **Draft RPwD (Amendment) Rules 2026,** S.O. 3962(E), signed 16 July 2026 and gazetted 20 July 2026, with comments closed in August 2026. It replaces Rule 15(1)(c) with IS 17802 Parts 1 and 2 and requires a published Accessibility Conformance Report (ACR) per covered item. The ACR must be in human-readable and machine-readable formats, tested under IS 17802 Part 2, refreshed at least every two years, and signed at Director level. Proposed timelines from final notification: 1 year (turnover ₹500 crore or more) or 18 months (below that) for Schedules I and II, and 2 years for full IS 17802 compliance by every establishment. "Establishment" includes private companies, firms and trusts serving people in India. **No final notification was found as of 19 October 2026** — [accessibility.build](https://accessibility.build/compliance/india); also reported by [HalfAccessible](https://halfaccessible.com/why-india-is-embracing-digital-accessibility-compliance-in-2026-wcag-is-17802-rpwd-act-massive-opportunities-for-digital-agencies/)
- SEBI reportedly requires its regulated entities to have websites and apps audited by an IAAP-certified auditor, including usability testing with persons with disabilities, and to fix findings by 31 January 2027. The circular number and date were not confirmed — [accessibility.build](https://accessibility.build/compliance/india)

### Inferences
- A private coaching programme is not a SEBI or RBI regulated entity, and the 2026 draft rules are not final. So there is no dated, enforceable ICT accessibility mandate on this app today. The direction is clear, though: Article 21 framing, s.46 private service providers, and a draft that would cover private "establishments" of any size with a two-year full-compliance clock.
- If the programme is publicly funded or run with a Kerala government body (for example KSUM, KSIDC or Kudumbashree-type partners), GIGW 3.0 or contract terms may apply directly. The plan should check the funding and partnership agreements.
- Engineering target: WCAG 2.2 AA is a superset of WCAG 2.1 AA (Section 1). It therefore meets GIGW 3.0 and the web clauses of IS 17802 / EN 301 549. Cheap future-proofing: keep a simple ACR (a VPAT-style table of WCAG criteria and status) in the repo. If the 2026 draft is finalised, the app is then already close to the ACR requirement.

### Gaps
- I did not read the RPwD Act text for sections 40, 42, 45 and 46 or the time limits in them. Section 46 wording comes from secondary quotations.
- The final status of the draft RPwD (Amendment) Rules 2026 after October 2026 is unknown. No primary Gazette copy was fetched, and the secondary sources may be wrong on the details.
- The SEBI circular number and date were not verified. Whether the April 2025 directions reach unregulated private apps is unsettled.
- IS 17802 Part 2 (the conformance-testing part) was not found on the BIS site.

---

## 3. Practical accessibility for forms on phones: labels, errors, autosave messages, touch targets, zoom and reflow, TalkBack with Indian languages, colour contrast

### Takeaway
For Android users who are less confident with apps and with English, the criteria that matter most are older WCAG ones, plus 2.2's target size. They are: visible persistent labels with programmatic names, specific error text tied to the field, announced status messages ("Saved"), reflow at 320 CSS px (400% zoom) without sideways scrolling, 4.5:1 text contrast, adjustable timeouts, and a confirmation or undo step before any submission or erasure. TalkBack speaks Malayalam through Google Text-to-Speech, so Malayalam copy must be tagged `lang="ml"` to be read properly.

### Cited Findings
**WCAG 2.2 criteria (all carried over from 2.0/2.1 unless noted) — [W3C, WCAG 2.2](https://www.w3.org/TR/WCAG22/)**
- **1.3.1 Info and Relationships (A)** and **4.1.2 Name, Role, Value (A):** labels, groups (fieldset/legend) and states must be exposed in code, not only shown visually.
- **1.3.5 Identify Input Purpose (AA):** fields that collect the user's own data must declare their purpose (`autocomplete` tokens such as `name`, `email`, `tel`, `organization`).
- **3.3.2 Labels or Instructions (A):** a label or instruction is given when input is needed.
- **3.3.1 Error Identification (A):** a detected input error is identified and described in text.
- **3.3.3 Error Suggestion (AA):** a correction is suggested when one is known.
- **3.3.4 Error Prevention (Legal, Financial, Data) (AA):** when a page causes legal commitments or financial transactions, changes or deletes user data, or submits test responses, the submission must be reversible, checked, or confirmed.
- **4.1.3 Status Messages (AA):** status messages such as "Saved" or "3 errors" must be announced by assistive technology without moving focus.
- **2.2.1 Timing Adjustable (A):** if there is a time limit (for example, session expiry during a long form), the user can turn it off, adjust it, or extend it. Extension means a warning plus at least 20 seconds to extend with a simple action, at least 10 times. A 20-hour exception applies.
- **1.4.4 Resize Text (AA):** text can be resized to 200% without loss of content or function.
- **1.4.10 Reflow (AA):** content reflows at 320 CSS px wide (400% zoom of a 1280 px viewport) with no two-dimensional scrolling, except for content that needs it, such as data tables.
- **1.4.12 Text Spacing (AA):** no loss of content when line height, paragraph, letter and word spacing are increased.
- **1.4.3 Contrast (Minimum) (AA):** 4.5:1 for normal text and 3:1 for large text.
- **1.4.11 Non-text Contrast (AA):** 3:1 for UI component boundaries (input borders, checkboxes, icons) and focus indicators.
- **1.3.4 Orientation (AA):** content is not locked to portrait or landscape.
- **3.1.1 Language of Page (A)** and **3.1.2 Language of Parts (AA):** the page language, and any passage in a different language, must be identified in code.
- **2.5.8 Target Size (Minimum) (AA, new in 2.2):** 24 by 24 CSS px, or spaced (see Section 1).

**TalkBack and Indian languages**
- Google's list of languages TalkBack supports through Google Text-to-Speech includes Malayalam, as well as Bangla (India), Gujarati, Hindi, Kannada, Marathi, Punjabi, Tamil and Telugu. English (India) is listed. Odia is not listed. Google notes that "Some devices may not support all languages in all regions" — [Google Accessibility Help, Languages supported by TalkBack](https://support.google.com/accessibility/android/answer/11101402?hl=en)
- Hear2Read (Carnegie Mellon, free and open-source) provides Indian-language text-to-speech for Android that works with TalkBack — [CMU](https://www.cs.cmu.edu/news/android-app-lets-visually-impaired-india-listen-texts-native-languages)
- One user on Samsung's forum reports that Indian languages in Samsung's TTS engine have only one voice, with poor clarity and accent (anecdotal) — [Samsung Community](https://r2.community.samsung.com/t5/Tech-Talk/Samsung-Text-To-Speech-Engine-InnovationLab/m-p/14083691)

### Inferences (practical checklist for this app)
- **Labels:** always use a visible `<label for>` above the field. Never use placeholder-only labels, because they vanish on typing and fail many low-literacy users. Item forms are generated from `ITEM_TYPES`, so a single fix in the generator (label, `aria-describedby` for help text and errors, `autocomplete`, `inputmode="numeric"` for money) fixes every form.
- **Money fields:** use `inputmode="decimal"` with the ₹ sign as a visible prefix outside the input. Accept "1,20,000" and "120000" and show the parsed value back in Indian grouping. The existing `parseRupees`/`fmtRupees` helpers fit this. Error text should be specific: "Enter the amount in rupees, for example 1,20,000", not "Invalid input".
- **Errors:** on submit, show an error summary at the top that receives focus, with in-page links to each field. Also put inline error text linked to the field with `aria-describedby` and set `aria-invalid="true"`. Don't rely on red colour alone (1.4.1).
- **Autosave:** announce "Saved" or "Saving…" or "Not saved, no connection" through a single `role="status"` live region (4.1.3). Show the same text visibly near the form title with a time ("Saved 10:42"). Don't move focus. The CLAUDE.md copy rule (toast verb matches button verb) fits this. Toasts must persist long enough to read, or also appear in the status line, because a disappearing toast can fail 2.2.1 for slow readers.
- **Confirm steps (3.3.4):** "Submit for review", CA-figure submission, withdrawal and "Ask to erase my data" all change or delete data. They need a confirm screen or an undo window. The app's 30-day erasure window with a 48-hour warning already satisfies "reversible".
- **Reflow and zoom:** test at 320 CSS px and at Android's largest font size plus display size. Scorecards and ledger tables may scroll sideways (two-dimensional content is excepted), but forms, tab bar labels and dialogs must not. Never set `maximum-scale=1` or `user-scalable=no` in the viewport meta. Use `rem` units so Android's font scaling applies.
- **Contrast:** check the brand palette against the standard. Coral on ivory and amber on white usually fall below 4.5:1 for text. Keep coral as a non-text accent, or darken it for text. Status colours (green, red, amber, gold) need a text label or icon as well (1.4.1).
- **Languages:** set `<html lang="en">` (or `ml` when the user picks Malayalam). Wrap mixed-language strings such as a Malayalam business name in an English screen in `<span lang="ml">`. TalkBack can then switch to the Malayalam voice where the device has it. Untagged Malayalam may be read by the English voice or spelled out. Avoid images of text, and avoid mixing Latin-script Malayalam ("Manglish") into labels that screen readers will read.
- **Plain language:** short sentences, one instruction per line, and icons with text labels. This supports less confident users and is also what Rule 3 of the DPDP Rules asks of notices ("clear and plain language"; see Section 4).
- **Testing:** test on a mid-range Android phone with TalkBack on, Malayalam TTS installed, and font size at maximum. Automated checks (axe) catch about a third of issues at most. Manual TalkBack passes over sign-in, one item form, the tab bar and one dialog cover the riskiest paths.

### Gaps
- I did not verify whether Chrome on Android plus TalkBack switches voice automatically on `lang` attributes for Malayalam on all devices. This should be tested on a real device.
- I found no data on Malayalam TTS quality in Google's engine or on TalkBack use among small-business owners in Kerala.
- I found no Indian-language-specific WCAG guidance (for example, on line height for Malayalam script). This should be tested visually, because Malayalam glyphs are tall and clip easily with tight `line-height`.

---

## 4. Digital Personal Data Protection Act 2023 and DPDP Rules 2025: timelines, notices, consent managers, rights, grievances, breaches, retention, children, cross-border transfers and penalties

### Takeaway
The Act (11 August 2023) and Rules (Gazette dated 13 November 2025, G.S.R. 846(E)) are phased in. Board provisions have been live since 13 November 2025, Consent Manager registration since 13 November 2026, and **almost every duty that touches this app (notice, consent, security, breach intimation, erasure, rights, grievance, cross-border) starts on 13 May 2027** (18 months after publication; some sources compute 14 May 2027). Key numbers: breach report to the Board within 72 hours; rights and grievances answered within at most 90 days; logs and personal data kept for at least one year; penalties up to ₹250 crore. Transfers to Japan (the Tokyo database) are allowed unless the government restricts that country, and no restriction was found.

### Cited Findings
**Dates and what is in force**
- The Act was enacted on 11 August 2023 — [PIB backgrounder, 17 Nov 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)
- The Rules notification is dated 13 November 2025 (G.S.R. 846(E)) — [Gazette text, DPDP Rules 2025](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf) (official copy: [MeitY PDF](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)). PIB gives 14 November 2025 as the notification date — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf). Lexology says it was notified on 13 November and published on 14 November — [Lexology](https://www.lexology.com/library/detail.aspx?g=7e3af947-10aa-4712-bc1e-54179a613409)
- **Rule 1 (commencement, primary):** Rules 1, 2 and 17–21 apply from publication. Rule 4 (Consent Managers) applies one year after publication. **Rules 3, 5–16, 22 and 23 apply eighteen months after publication** — [Gazette, Rule 1](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **Act sections (commencement notification G.S.R. 843(E), secondary):** in force from 13 November 2025 are s.1(2), s.2, ss.18–26 (Board), s.35, ss.38–43 and s.44(1),(3). s.6(9) and s.27(1)(d) (Consent Managers) follow from 13 November 2026. **ss.3–5, most of 6, 7–17, most of 27, 28–34, 36, 37 and 44(2) follow from 13 May 2027** — [dpdprules.org (updated 24 Nov 2026)](https://dpdprules.org/blog/dpdp-act-rules-what-is-in-force-2026)
- **No 2026 change to the timeline.** A January 2026 report of a proposal to cut 18 months to 12 was never confirmed by any instrument. The only 2026 instrument found is a Removal of Difficulties Order, S.O. 5458(E) (6 Oct 2026), which substitutes words in s.9(1) and s.10(2)(c)(ii) and leaves dates unchanged. A corrigendum, G.S.R. 892(E) (December 2025), corrected 8 points of the Rules text (secondary) — [dpdprules.org](https://dpdprules.org/blog/dpdp-act-rules-what-is-in-force-2026)
- **Data Protection Board:** established by G.S.R. 844(E) with four members (G.S.R. 845(E)), both 13 November 2025. No Chairperson or Member appointment was found. On 7 October 2026 the Kerala High Court recorded the Union's statement that the Board "has yet to be made functional" (secondary) — [dpdprules.org](https://dpdprules.org/blog/dpdp-act-rules-what-is-in-force-2026). The Board is to be a fully digital office with online complaints and a mobile app — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf); [Gazette, Rule 20](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf). A Board inquiry must finish within six months, extendable by three months at a time — [Gazette, Rule 19(9)](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Notice and consent**
- **Act s.5(1):** each consent request must come with or after a notice that states the personal data and purpose, how to exercise rights under s.6(4) and s.13, and how to complain to the Board. **s.5(2):** for consent given before commencement, notice must be given "as soon as it is reasonably practicable", and processing may continue until consent is withdrawn. **s.5(3):** the Data Fiduciary "shall give the Data Principal the option to access the contents of the notice... in English or any language specified in the Eighth Schedule to the Constitution" — [PrivacyLawHub, s.5](https://privacylawhub.com/bare-acts/dpdpa-2023/section-5-notice)
- **Rule 3 (primary):** the notice must (a) be understandable on its own, independent of other information. It must (b) give, "in clear and plain language", a fair account including at minimum (i) "an itemised description of such personal data" and (ii) the specified purposes and a specific description of the goods, services or uses enabled. It must (c) give a link to the website or app, plus other means, for the person to withdraw consent ("with the ease of doing so being comparable to that with which such consent was given"), exercise rights, and complain to the Board — [Gazette, Rule 3](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- PIB: "Every Data Fiduciary must issue a separate consent notice that is clear and easy to understand" — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)
- A law-firm view (KNM & Partners): notices should be stand-alone and purpose-specific, not buried in long documents or bundled; withdrawal should be as easy as giving consent — [Bar & Bench, 24 Nov 2025](https://www.barandbench.com/law-firms/view-point/digital-personal-data-protection-rules-2025-a-practical-roadmap-for-data-fiduciaries-preparing-for-a-new-compliance-era)

**Consent managers**
- Rule 4 has been in force since 13 November 2026. Conditions: a company incorporated in India, net worth of at least ₹2 crore, and independent certification of its platform. Obligations: data passing through it must not be readable by it; it must record consents given, denied or withdrawn and the notices shown, keep those records for at least seven years, and act in a fiduciary capacity — [Gazette, Rule 4 and First Schedule](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- Applications go to the Board via dpbi.gov.in (PIB release 2336151, 14 Nov 2026). No registered Consent Manager was confirmed (secondary) — [dpdprules.org](https://dpdprules.org/blog/dpdp-act-rules-what-is-in-force-2026)

**Security safeguards (Rule 6, primary)** — minimum measures — [Gazette, Rule 6](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf):
- (a) encryption, obfuscation, masking or virtual tokens
- (b) access control on computer resources
- (c) "visibility on the accessing of such personal data, through appropriate logs, monitoring and review" to detect, investigate and remediate unauthorised access
- (d) continuity measures such as data backups
- (e) **retain such logs and personal data for one year** unless another law requires otherwise
- (f) security clauses in Data Processor contracts
- (g) technical and organisational measures for effective observance

**Breach intimation (Rule 7, primary)** — [Gazette, Rule 7](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **To each affected person:** "without delay", "in a concise, clear and plain manner", through the user account or a registered mode of contact. It must give: a description of the breach (nature, extent, timing); the likely consequences for her; the mitigation measures taken; the safety measures she can take; and business contact details of someone who can answer queries.
- **To the Board:** (a) "without delay", a description (nature, extent, timing, location, likely impact). (b) **Within 72 hours** of becoming aware, or longer if the Board allows it on written request: updated details; the facts, circumstances and reasons; mitigation; any findings about who caused it; remedial measures; and a report on the notices sent to affected persons.
- The CERT-In cyber-incident reporting duty (6 hours, under IT Act directions) is a separate clock to a different body (secondary) — [dcomply DPDP Rules page](https://dpdpa.dcomply.in/rules/); [Counsel & Machine](https://counselandmachine.substack.com/p/30-the-72-hour-clock-is-coming-dpdp)

**Retention and erasure**
- **Act s.8(7):** unless retention is needed to comply with law, the fiduciary must erase personal data when consent is withdrawn or when the specified purpose is no longer served, whichever is earlier, and must have its processors erase it too. **s.8(8):** a purpose is deemed no longer served if the person does not approach the fiduciary within a prescribed period. **s.8(9):** publish DPO or contact details. **s.8(10):** an "effective mechanism" for grievances. **s.8(1):** the fiduciary stays responsible for processing by its processors. **s.8(3):** data used for decisions about the person must be complete, accurate and consistent — [PrivacyLawHub, s.8](https://privacylawhub.com/bare-acts/dpdpa-2023/section-8-general-obligations-of-data-fiduciary)
- **Rule 8(1)–(2) and Third Schedule (primary):** fixed erasure periods (three years from last contact) and the **48-hour pre-erasure notice apply only to** e-commerce entities with ≥2 crore registered users, online gaming intermediaries with ≥50 lakh users, and social media intermediaries with ≥2 crore users — [Gazette, Rule 8 and Third Schedule](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **Rule 8(3) (primary):** every fiduciary "shall retain... such personal data, associated traffic data and other logs of the processing for a minimum period of one year from the date of such processing" for Seventh Schedule purposes (state use for security, legal functions, SDF assessment), and then erase them unless another law requires longer. Illustration: an e-book platform must keep order details and logs for a year "even if X deletes her account", and a cloud processor must do the same — [Gazette, Rule 8(3)](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Rights and grievances**
- **Rule 14 (primary):** the fiduciary must publish on its website or app how to make rights requests and what identifier is needed (for example, enrolment ID, email or mobile). It must publish the period for responding to grievances, which may not exceed **ninety days**, and put measures in place to meet it. People may **nominate** one or more individuals to exercise their rights — [Gazette, Rule 14](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- PIB: "Data Fiduciaries are required to address all requests related to access, correction, updating or erasure within a maximum of ninety days". The rights listed are: give or refuse consent and withdraw it at any time; know what data is collected, why and how it is used; get a copy; correct; update; erase "in certain situations"; and nominate — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)
- **Rule 9 (primary):** prominently publish on the website or app the business contact of the DPO, or a person able to answer questions about processing, and include it "in every response" to a rights request — [Gazette, Rule 9](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Children and persons with disabilities**
- **Rule 10 (primary):** obtain verifiable parental consent before processing a child's data. Check that the parent is an identifiable adult (18 or over) using identity and age details already held, or details or virtual tokens from an authorised entity such as DigiLocker — [Gazette, Rule 10](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **Fourth Schedule Part B item 6 (primary):** processing to confirm that a person is *not* a child is exempt from s.9(1) and (3) to the extent necessary. Educational institutions are exempt for tracking and behavioural monitoring for educational activities or child safety (Part A item 3) — [Gazette, Fourth Schedule](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **Rule 11 (primary):** for a person with a disability who has a lawful guardian, verify that the guardian was appointed by a court, a designated authority under s.15 of the RPwD Act, or a National Trust local level committee — [Gazette, Rule 11](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Cross-border transfer**
- **Act s.16(1):** the Central Government "may, by notification, restrict the transfer of personal data... to such country or territory outside India as may be so notified". **s.16(2):** any Indian law giving higher protection or restricting transfers still applies — [PrivacyLawHub, s.16](https://privacylawhub.com/bare-acts/dpdpa-2023/section-16-processing-of-personal-data-outside-india)
- **Rule 15 (primary):** personal data may be transferred abroad, provided the fiduciary meets any requirements the Central Government sets by general or special order about making the data available to a foreign State or entities under its control — [Gazette, Rule 15](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- **Rule 13(4)** (Significant Data Fiduciaries only): specified data and its traffic data must not leave India — [Gazette, Rule 13](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Significant Data Fiduciaries (not this app, for completeness)**
- Annual DPIA and audit reported to the Board, algorithmic due diligence, and localisation of specified data — [Gazette, Rule 13](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

**Penalties**
- Up to **₹250 crore** for failing to maintain reasonable security safeguards. Up to **₹200 crore** for failing to notify the Board or affected individuals of a breach, and for violating children's obligations. Up to **₹50 crore** for any other violation of the Act or Rules — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)

**Start-up relief**
- PIB (3 December 2025) announced a "simplified compliance framework for start-ups and certain data fiduciaries" under the Act and Rules — [Digital India / PIB release](https://www.digitalindia.gov.in/press_release/simplified-compliance-framework-for-start-ups-and-certain-data-fiduciaries-under-dpdp-act-and-rules/)
- s.17(3) lets the government exempt notified fiduciaries, including start-ups, from only s.5 (notice), s.8(3), s.8(7) (erasure), s.10 and s.11 (access). The exemption is not automatic — [TaxClue](https://taxclue.in/blog/section-17-dpdp-act-2023-startups-and-notified-data-fiduciaries/). One firm says no such exemption has been notified (page undated) — [King Stubb & Kasiva](https://ksandk.com/data-protection-and-data-privacy/dpdp-compliance-for-startups-msmes/). Exemptions apply from 13 May 2027 — [Taxmann](https://www.taxmann.com/post/blog/exemptions-under-dpdp-act)

### Inferences
- **Not yet in force, but close:** nothing in the notice, consent, security, breach or rights chapters binds the app until 13 May 2027, about five months away. The work should be planned now, because s.5(2) requires notices to existing users "as soon as reasonably practicable" after that date, and members' existing acknowledgements will need re-papering against Rule 3.
- **Languages:** s.5(3) is an *option for the person* to read the notice in English or any of the 22 Eighth Schedule languages. For a Kerala programme the defensible minimum is English plus Malayalam built in. A mechanism (for example, "Ask for this notice in another language") covers the other 20 on request. This is an interpretation; the Act does not say "on request".
- **The 48-hour warning is voluntary** for this app, because it is not a Third Schedule class. It is still good practice and can stay.
- **"Nothing is deleted" vs s.8(7):** the app's add-only invariant (superseded rows stay, no delete method) clashes with the statutory duty to erase personal data once consent is withdrawn or the purpose ends. Rule 6(1)(e) and Rule 8(3) set a *floor* of one year for logs and the related personal data, not a ceiling. After that floor, and any longer legal hold such as tax or audit retention for financial figures, the personal data must actually go. That includes data held by processors (Supabase, Vercel) and, practically, backups. Options that keep the audit-trail idea: (i) a redaction or tombstone operation that replaces personal fields with a marker but keeps row structure and hashes; (ii) per-member encryption keys, with erasure done by destroying the key (crypto-shredding). The latter also satisfies Rule 6(1)(a).
- **Business data vs personal data:** the Act covers digital personal data of individuals. CA-certified figures for a sole proprietorship or a one-person business are likely personal data, because they relate to an identifiable owner. Figures for an incorporated company may not be. The safe course is to treat all member records as personal data.
- **Tokyo database:** lawful today. No s.16(1) notification restricting Japan or any country was found, and Rule 15 adds only a duty to follow any future government order about foreign-State access. Watch for notifications. Keeping the data layer portable (the store interface is already abstracted) keeps an India-region move cheap if rules or partners demand it.
- **The Board is not yet functional** (October 2026). Enforcement risk before May 2027 is low, but complaints can be filed once it is staffed. Kerala High Court has already been asked about it.

### Gaps
- I did not read Act s.6 (consent elements; burden of proof on the fiduciary), s.7 (legitimate uses), s.9 (children; definition of child), s.11–s.14 or the Schedule of penalties in primary text. Penalty amounts come from PIB. Whether s.13 requires people to exhaust the fiduciary's grievance process before going to the Board was not verified.
- The text of commencement notification G.S.R. 843(E) and of the Removal of Difficulties Order S.O. 5458(E) was not seen first-hand; both come from dpdprules.org.
- No s.16 negative-list notification, and no Rule 15 general order, was searched for in the Gazette directly. "None found" rests on secondary trackers.
- Whether a s.17(3) start-up exemption was actually notified, and its conditions, is unconfirmed.
- I did not check interaction with sector laws that may require *longer* retention of financial records (Income Tax Act, Companies Act, GST). Counsel or the CA should confirm the retention period for CA-certified figures.

---

## 5. What a small data fiduciary running a programme like this must put in place, with concrete examples

### Takeaway
By 13 May 2027 the programme needs nine things. (1) A Rule 3 notice per purpose, in English and Malayalam, with a withdraw-consent control as easy as the acknowledgement. (2) A published contact person and a rights and grievance channel with a published response time of 90 days or less. (3) Breach runbooks for the 72-hour Board report and plain-language notices to members. (4) Rule 6 security controls, including access logs kept at least one year. (5) Processor contracts with Supabase and Vercel. (6) A retention schedule that ends in real erasure. (7) A nominee feature. (8) A not-a-child check. (9) A consent record. Much of the base is already built (download my data, erase request, view log, audit log). The main redesign is reconciling "nothing is deleted" with erasure.

### Cited Findings
- Practical steps recommended by KNM & Partners: rework consent notices and flows; strengthen security and monitoring; build data inventories; set up deletion and retention mechanisms; verify child data; review processor contracts; assess Significant Data Fiduciary status; prepare for digital dealings with the Board, including producing electronic records and logs at short notice — [Bar & Bench, 24 Nov 2025](https://www.barandbench.com/law-firms/view-point/digital-personal-data-protection-rules-2025-a-practical-roadmap-for-data-fiduciaries-preparing-for-a-new-compliance-era)
- The Rules' own illustration: a fiduciary using a cloud processor "is required to ensure that the C also retains the data and associated logs for at least one year before erasure" — [Gazette, Rule 8(3) illustration](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- A breach notice to members must be plain language and must explain what happened, the possible impact, the steps taken, and contact details for help — [PIB backgrounder](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf); [Gazette, Rule 7(1)](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)
- The contact person must be published on the website or app and named in every rights response — [Gazette, Rule 9](https://www.dpdpa.com/DPDP_Rules_2025_English_only.pdf)

### Inferences (concrete checklist mapped to the app's existing features)
**Notice and consent (Rule 3, s.5, s.6)**
- Replace the single privacy acknowledgement with a stand-alone notice screen. Make it an itemised table: *what we collect*, then *why*, then *who sees it*. Rows: contact details; business records (with "private" fields flagged); coach reviews; weekly check-ins; scorecards; CA-certified financial figures; points ledger; sign-in and access logs.
- Example row: "Your monthly sales and profit figures, certified by your CA. Why: to calculate your Diamond result and points. Who sees it: you, your coach and the programme admin. Cluster partners see a summary only."
- Visibility tiers already exist in `config/items.js` and can generate this table automatically.
- Version every notice, and store `{memberId, noticeVersion, language, timestamp, action: given|withdrawn}` as add-only rows. This fits the "points are add-only" style and gives evidence of consent.
- Add a "Withdraw consent" control on the same screen as "Download my data". Explain the consequence: "You will leave the programme; we keep X for one year because the law requires it".
- Language: a toggle for English and Malayalam on the notice, plus an "Ask for this notice in another Indian language" link. Re-show the notice to existing members on or soon after 13 May 2027 (s.5(2)).

**Rights and grievances (Rule 14, Rule 9, s.11–14)**
- **Access:** "Download my data" already covers the copy. It should also include a plain summary of the processing and who the data was shared with (coaches, cluster partners, processors).
- **Correction:** the app's notes and replacements already support correction. Expose a "Something is wrong, ask to correct it" link next to each record that a member cannot edit.
- **Erasure:** keep the 30-day window, which is well inside the 90-day maximum. Keep the 48-hour warning, which is voluntary.
- **Nominee:** add "Name someone who can act for you" (name, relationship, contact), stored as an add-only row.
- **Grievances:** a "Raise a concern" form, a published response period (for example, "We reply within 30 days; the law allows up to 90"), and the named contact person's email and phone on a "Your data" page. Include that contact in every reply.
- **Help placement:** put "Your data" and help links in the same place on every screen. That one change also satisfies WCAG 3.2.6 Consistent Help.

**Security (Rule 6)**
- **(a) Encryption:** Supabase encrypts at rest and in transit. Add field-level encryption or masking for "private" fields and CA figures, and mask them in admin lists by default (show on click, with the click logged).
- **(b) Access control:** the existing role and reach checks in `backend.call` (checks 2 and 3) cover this.
- **(c) Visibility:** the existing admin view log and audit log. Extend them to every read of private fields by any staff role, and review them monthly.
- **(d) Backups:** confirm Supabase point-in-time recovery or backups, and test a restore.
- **(e) Log retention:** keep access logs and related data for at least one year. Logs are add-only already, so set a purge job for after the retention period.
- **(f) Processor contracts:** sign or accept the data processing agreements of Supabase and Vercel and file copies. Check that they cover security, breach notice to the programme, erasure on instruction, and log retention.
- **(g) Organisational measures:** a one-page security policy, staff access reviews each quarter, and MFA for admin accounts.

**Breach (Rule 7, CERT-In)**
- Write a runbook covering: who decides that a breach has happened; the Board intimation "without delay" and the detailed report within 72 hours; CERT-In within 6 hours for cyber incidents; and templates in English and Malayalam with the five Rule 7(1) elements.
- Send member notices through the in-app inbox (the "user account") plus registered email or phone.
- Example member text: "On 3 June someone got into one coach account and could see 14 members' weekly check-ins. Your sales figures were not seen. We have locked the account and reset all coach passwords. You do not need to do anything, but tell us if you get unexpected calls asking about your business. Questions: [name], [phone], [email]."

**Retention and erasure (s.8(7), Rule 6(1)(e), Rule 8(3))**
- Write a retention schedule per item type, for example:
  - Check-ins and coach reviews: programme duration plus 1 year.
  - CA-certified figures: programme duration plus the period the CA or counsel confirms for tax or audit.
  - Access logs: at least 1 year.
- At the end of retention, run a redaction job that replaces personal fields with a tombstone (or destroys a per-member key), keeping row IDs and hashes so the add-only ledger still balances.
- Ask processors to delete from backups on their normal rotation.
- Note that this needs a deliberate, narrow exception to the CLAUDE.md "Nothing is deleted" invariant, limited to legally required erasure.

**Children and guardians (Rule 10, Rule 11, Fourth Schedule)**
- Members should be adult business owners. Add a sign-up confirmation ("I am 18 or older"), which the Fourth Schedule Part B item 6 permits. If a minor family member's data ever enters records (for example, a 17-year-old helper's name in a staff list), avoid storing it or get verifiable parental consent.
- If a member acts through a court-appointed or designated guardian, record the appointment proof (Rule 11).

**Cross-border (s.16, Rule 15)**
- Record in the notice that data is stored in Japan (Tokyo) with Supabase and served via Vercel. This is not strictly required by Rule 3's minimum list, but supports a "fair account" and member trust.
- Track Gazette notifications under s.16. Keep the store abstraction so a move to an India region is a configuration change.

**Accessibility of the privacy features themselves**
- The notice, consent toggle, download, erase and grievance screens must meet WCAG 2.2 AA (Section 3): plain language, Malayalam `lang` tagging, confirm steps (3.3.4), and announced status ("Your request is sent"). A notice a TalkBack user cannot read is arguably not "understandable".

### Gaps
- I did not check whether the programme, as a non-profit, cohort or government-linked scheme, could use s.7 legitimate uses or the s.17 exemptions instead of consent. This needs counsel.
- I did not verify that Supabase's and Vercel's standard DPAs cover the specific Rule 6 and Rule 8(3) needs, such as one-year log retention and erasure from backups.
- I did not verify the statutory retention period for CA-certified financial figures under tax and company law.
- No Indian regulator guidance or Board FAQ on how to write a Rule 3 notice was found. The Board is not yet functional, so none may exist yet.
