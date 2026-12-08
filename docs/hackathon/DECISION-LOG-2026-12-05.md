# Decision log, 5 December 2026

Every open item in `DECISIONS.md` was decided today by the build team, so the build no longer waits on answers. This file gives the reasons and the research. Any decision can change later: change the setting, its row in `DECISIONS.md`, and add a line to the change log there.

This is a product decision record, not legal advice. Have a lawyer read the privacy notice (below) before 13 May 2027, when the DPDP Rules' notice and erasure provisions start to apply.

## What changed from the earlier defaults

Most defaults were already sound and are now simply Decided. These are the real changes:

| ID | Before | Now | Why |
| --- | --- | --- | --- |
| D4-2 | After the one resubmission, nothing more | The admin may grant one extra attempt per mission, with a written reason | A paid programme should not have a dead end. One logged exception keeps the rule honest and still rare. Standards-based grading works the same way: one revision as of right, then a limited extra chance |
| D5-1 | Standby in Missions 3 and 4 | Missions 3, 4 and 5 | Mission 5's handover test is a real-world window like Mission 4's, and can be starved by a quiet week |
| D5-4 | Logged admin view, no deletion, needs the client | A full privacy set: notice, self-export, erasure on request, a retention period | India's DPDP Rules will require notice, erasure and a 48-hour warning before erasure. Building it now costs little; retrofitting after a cohort has data costs more |
| D5-5 | Plain link, needs the client | A stable `/hackathon` link, emailed invites, email and password | The Community platform is not known, and no signed-link work pays off for a pilot |
| D5-6 | Not designed | Device dictation, WCAG 2.2 AA, extended time through existing tools | Covers voice and time needs without storing audio or building a scribe feature |
| HK-5 | Email, provider open | Resend's API through an outbox, ZeptoMail as the fallback | Free for the pilot, no new package, and the outbox gives a log and retries |
| HK-8, HK-37 | Proposed, needs your OK | Both approved: the only two Diamond changes | Copy follows the client's own rule U1; hiding Hackathon-only accounts keeps Diamond's admin list clean |
| HK-35 to HK-44 | Not in the register | Added | The review fixes and the privacy and release decisions now have IDs |
| M5-Q1 to Q12 | Open | Approved as drafted | You approved the draft |

## The reasoning, item by item

### Programme rules

- **D3-1 Declined scans kept.** A decline is information for the coach ("three people would not talk") and costs the owner nothing. No reason is asked, so consent stays free.
- **D3-2 Who needs a reason for a 4.** The agreed score is the one that counts, so it carries the burden of proof. Asking owners to justify a self-rating only teaches them to under-rate.
- **D3-3 Baseline is the owner's alone.** It is a "before" picture. A coach's view would anchor it, and the later checkpoints are where the coach agrees scores.
- **D3-4 Checkpoint 1 above baseline: a warning.** A real early gain should not be blocked. The warning makes the owner look again.
- **D4-1 Seven days to resubmit.** It matches the programme's weekly rhythm and the 13-week calendar.
- **D4-2 One extra attempt, granted by the admin.** Without it, an owner who misses by one fix, or is ill for the 7 days, is locked out of the remaining missions of a paid programme. The grant is once per mission, needs a written reason, is logged and is visible to the coach. It is a human decision, never automatic.
- **D4-3 One note to the coach per submission.** It gives the owner a voice ("I think this case was misclassified") without opening a chat.
- **D4-4 What the owner sees of the coach record.** Status, feedback and which checks were fix or flag tell the owner what to do. The hints are the coach's tools and would turn the checks into a checklist to game.
- **D5-1 Standby in Missions 3 to 5.** These three depend on real events (orders, runs, decisions) that a quiet week may not bring. Missions 6 to 9 are decided when their files show whether they have a real-world window.
- **S9 Standby does not extend the resubmission window.** Two separate clocks are easy to explain. D4-2 covers the rare case where both run out.
- **D5-2 and D5-3.** Already in the client's spirit (nothing overwritten, review is read-only). Kept.

### Privacy (D5-4, HK-40 to HK-43)

What the research says:

- The DPDP Rules were notified on 13 November 2025, and the retention and erasure provisions come into force on 13 May 2027 ([Mondaq](https://www.mondaq.com/data-retention-and-deletion-under-the-dpdp-act-how-long-can-businesses-retain-personal-data-in-india/1844062)).
- Rule 8(3) requires personal data, traffic data and processing logs to be kept for at least one year ([ThePrint](https://theprint.in/india/india-activates-its-first-privacy-law-what-new-dpdp-rules-mean-for-protection-of-your-digital-data/2785348)). Commentators read this as tied to specified purposes, not a licence to keep everything for a year ([Mondaq](https://www.mondaq.com/data-retention-and-deletion-under-the-dpdp-act-how-long-can-businesses-retain-personal-data-in-india/1844062)).
- Rule 8(2): the person must be told at least 48 hours before their data is erased ([dpdpa.com](https://dpdpa.com/dpdparules/rule8.html)).
- The three-year inactivity erasure applies to specified large platforms only, not to every organisation ([miniOrange](https://www.miniorange.com/blog/data-retention-policy-dpdp-act/)). The Hackathon is not one of them.

What we decided, and why:

- **Who sees what (D5-4).** Unchanged from the build: the owner and their coach see the work; the admin sees statuses and counts and opens content only through a logged view without staff names. It is the smallest access that still lets the programme run.
- **Notice (HK-40).** Shown once at first sign-in, and again when its version changes. Plain words, text below.
- **Self-export (HK-41).** Owners can download everything they wrote. It is their work, it answers an access request without staff effort, and it makes the retention period fair.
- **Erasure on request (HK-42).** Done within 30 days, after a 48-hour emailed warning. Erasure **redacts**: each row keeps its id, dates and state, and loses all content and history. That keeps the build's "nothing is deleted" rule for the programme's own records, and the counts and audit trail stay whole. The account itself is redacted only if the person has no Diamond role. Audit rows hold who, what and when but no content, and are kept one year (Rule 8(3)).
- **Retention (HK-43).** 12 months after the cohort ends. Long enough for alumni to come back and for the Diamond step (M9-M) to use the work; short enough to be defensible. The daily job only **lists** cohorts that are due; a person runs the erasure. Nothing irreversible runs unattended.
- **Backups.** Supabase's own backups roll off on its schedule. The notice says data is stored with the hosting providers.

### Sign-in and the Community (D5-5)

- The Community platform is not named, so a signed link (single sign-on) can't be planned, and for a pilot it is not worth its cost.
- A stable `/hackathon` link is placed once in the Community and never changes. It shows the Hackathon's name and opens the Hackathon after sign-in, even for people who also have a Diamond role.
- Invites are emailed one-time links (7 days) to set a password. "Email me a sign-in link" on the `/hackathon` page covers forgotten passwords, so the admin is not a password desk. It answers the same way whether or not the email is enrolled, and only Hackathon people get a link, so Diamond's own sign-in does not change.

### Accessibility (D5-6)

- Voice: every phone and laptop has dictation in the keyboard, in Indian languages too. It needs no build and stores no audio, which keeps the privacy story simple.
- Scribe: a helper typing for an owner who is present needs nothing special.
- Extended time: the standby week (D5-1) and the admin's extra attempt (D4-2).
- Screens: WCAG 2.2 AA for the Hackathon screens. Keyboard use, visible focus, a label on every field, contrast, and a layout that holds at 200% zoom.

### Notices (HK-5)

What the research says:

- Resend's free plan sends 3,000 emails a month, capped at 100 a day ([Resend](https://resend.com/pricing.md)). Pro is $20 a month for 50,000 emails with no daily cap ([WP Mail SMTP](https://wpmailsmtp.com/it/resend-review.md)). On the free plan, sending pauses at the cap; there is no surprise bill ([WP Mail SMTP](https://wpmailsmtp.com/it/resend-review.md)).
- ZeptoMail (Zoho) is pay-as-you-go: one credit is 10,000 emails and lasts 6 months ([Zoho](https://www.zoho.com/zeptomail/pricing.html)), about $2.50 a credit ([Capterra](https://www.capterra.co.uk/software/1018886/zeptomail)).

What we decided, and why:

- **Resend for the pilot.** A cohort of 30 owners sends a few hundred emails a month, and the busiest day (the weekly check-in reminder) stays well under 100. It costs nothing, and its HTTP API needs only `fetch`, so no package is added.
- **When to move.** When a day's planned sends pass 80, the admin page warns. Then either upgrade to Pro, or switch the mailer to ZeptoMail, which is cheaper at volume. The mailer sits behind one interface, so the switch is configuration.
- **An outbox.** Every notice is an `hk_outbox` row before it is sent: a log of what went to whom, retries by the daily job, and a "held" state while no key is set (previews and tests send nothing).
- **The sender.** `notices@mail.<client domain>`. A subdomain keeps the client's main domain reputation safe. SPF, DKIM and DMARC records are set at the client's DNS.
- **Coaches get one daily digest** instead of an email per event. Fewer emails, and the daily job already runs at 01:30 IST, so it arrives before the working day.
- **Content.** No owner content in any email, beyond the mission's number and name. Owners can turn reminders off; service notices (feedback ready, next mission open, invites, erasure) always go.
- **WhatsApp** only if the pilot shows emails are missed.

### Build and release

- **HK-35 Labels.** The 27 proposed labels in the review. Raw field names never reach a screen.
- **HK-36 Own audit tables.** Diamond's admin log stays Diamond's.
- **HK-37 and HK-8, the two Diamond changes.** Hiding Hackathon-only accounts (with a "Show all accounts" switch) and saying "Community" instead of "Hub" on screens. Hackathon people see the shared sign-in and set-password pages, so "Hub" there breaks the client's rule U1. Both are small. No other Diamond change.
- **HK-38 No rule IDs for owners.** They mean nothing to an owner. Coaches and admins keep them.
- **HK-39 Branches and previews.** One branch per phase, checked on its Vercel preview, then merged. Previews use a second Supabase project, so test cohorts never touch production data.
- **HK-44 Demo dates relative to today.** So the demo never looks stale.

### Mission 5 (M5-Q1 to M5-Q12)

Approved as drafted. The three with real trade-offs:

- **M5-Q4 Money in limits.** A limit like "up to Rs 5,000 without asking me" is the point of the exercise, so the money flag would fire on correct work. Limit fields skip it. The amounts stay private to the owner and coach (V4). The Bonus 3 worksheets in the worksheet engine (Phase 6a) keep the flag exactly as the client's worksheet has it; only the Mission 5 records skip it.
- **M5-Q7 Typed declaration.** The same act as the Mission 4 freeze (DEC-3), so owners meet one pattern.
- **M5-Q11 Seat holder from the Person Register.** It keeps names in one private place (V2). "Add a person" inline stops the owner leaving the page.

## Privacy notice (HK-40), version 1

Use this text as written. `{support}` is the `HK_SUPPORT_EMAIL` value.

> **Your data in the Be The Rod Hackathon**
>
> **What we keep.** What you write in your missions, check-ins and scorecards, and the names you add to your Person Register. It is stored with this app's hosting providers.
>
> **Who sees it.** You, and the coach assigned to you. The programme admin sees your progress. If the admin opens your work, the app records it, and staff names stay hidden from them. Other owners never see your work.
>
> **What we never do.** No AI reads your work, and nothing you write is sent anywhere else. Our emails only name the mission.
>
> **How long.** Until 12 months after your cohort ends. Then it is erased, and we email you 48 hours before.
>
> **Your choices.** Download everything you wrote at any time ("Download my data" in your account). Ask us to erase it ("Ask to erase my data", or email {support}). We do it within 30 days and email you 48 hours before. A short record that something happened (who, what and when, with none of your words) is kept for one year.
>
> **Staff names.** Write them only in the fields marked private.
>
> Button: **I've read this**

## Email notices (HK-5)

Plain text. Sign off "TFS Team" (until 8 December 2026: "The Be The Rod team"). Footer: "Questions? Reply to this email or write to {support}." Reminders also carry: "You can turn reminders off in your account."

| Notice | To | When | Subject | Body |
| --- | --- | --- | --- | --- |
| Invite | Owner, coach | Enrolment | Your place in the Be The Rod Hackathon | You have been enrolled in the Be The Rod Hackathon. Set your password with this link. It works once, for 7 days: {link}. After that, sign in at {app}/hackathon. |
| Sign-in link | A Hackathon person | "Email me a sign-in link" on `/hackathon` | Your sign-in link | Choose a new password with this link. It works once, for 1 hour: {link}. If you did not ask for it, ignore this email. |
| Feedback ready | Owner | Coach saves the record | Your coach has reviewed Mission {n} | Your coach's feedback on Mission {n}, {name}, is ready: {link} |
| Resubmission due | Owner | 2 days before the window closes (reminder) | Mission {n}: 2 days left to resubmit | Your window to resubmit Mission {n} closes on {date}. Fix what your coach marked, then resubmit: {link} |
| Next mission open | Owner | Coach confirms | Mission {n} is open | Your coach confirmed Mission {n-1}. Mission {n}, {name}, is open: {link} |
| Check-in | Owner | Last day of a programme week with no check-in (reminder) | Your weekly check-in | This week's check-in takes two minutes: {link} |
| Extra attempt | Owner, coach | Admin grants D4-2 | Mission {n}: one more attempt | The programme team has given one more attempt at Mission {n}. The new window closes on {date}: {link} |
| Erasure warning | Owner | 48 hours before erasure | Your Hackathon data will be erased on {date} | As you asked, your Hackathon data will be erased on {date} at {time} IST. To keep a copy, download it first: {link}. If this is a mistake, reply to this email. (For the retention erasure: "Your cohort ended 12 months ago, so your Hackathon data will be erased…") |
| Daily digest | Coach | Daily job, when there is something | Today in the Hackathon: {k} to review | New submissions, owners with two missed check-ins, and resubmissions due in 2 days, each as "{owner name}, Mission {n}", with a link to the queue. |

## Inputs still needed (facts, not decisions)

| What | From | Needed for |
| --- | --- | --- |
| A domain for the sender, and access to its DNS (for `mail.<domain>`) | The client, or a domain you own for testing | Real emails (Phase 6b) |
| A Resend account and API key | You | Real emails |
| A support address (`HK_SUPPORT_EMAIL`) | The client | Notice text, reply-to |
| A second Supabase project for previews | You (free plan) | Safe preview testing (HK-39) |
| Placing the `/hackathon` link in the Community | The client | Owner entry (D5-5) |
| The Mission 5 Diamond line wording | The client | Optional: hidden until given (M5-Q12) |
| Mission 6 to 9 files | The client | Phase 7 for each |
| A lawyer's read of the privacy notice | The client | Before 13 May 2027 |
