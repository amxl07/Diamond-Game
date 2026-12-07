# Guiding users to the next action and keeping them engaged: coaching, habit and structured-programme apps (research notes, December 2026)

Scope: behavioural-science evidence, product write-ups and UX guidance, applied to a mobile-first React web app. Owners in Kerala work through missions, log evidence, fill worksheets and do weekly check-ins. A coach reviews and confirms each submission before the next mission opens, coaches have about five owners each, and an admin watches the cohort.

Source labels: [peer-reviewed], [working paper], [company source], [practitioner/vendor], [UX research firm]. Anything published before 2020 is marked (older).

---

## 1. Habit formation and adherence: which mechanisms help adult professionals and which backfire?

### Takeaway
If-then plans ("When X happens, I will do Y"), low-effort daily actions and making it easy to come back after a miss have the strongest evidence. Streaks raise engagement but turn negative once a streak breaks. Points and badges have small effects, and a leaderboard can lower motivation for the people near the bottom. Loss-framed wording showed no advantage in a large field test.

### Cited Findings
**Implementation intentions (if-then planning)**
- Gollwitzer and Sheeran's 2006 meta-analysis (older) found that if-then plans add a medium-to-large effect on goal attainment beyond the goal alone: d = 0.65 across 94 tests. — [Wang et al. 2021, Frontiers in Psychology, citing Gollwitzer & Sheeran 2006](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full) [peer-reviewed]
- Mental contrasting plus implementation intentions (MCII) gave a smaller pooled effect: g = 0.336 across 21 studies and 24 effect sizes. Intervention style was the main moderator, and the authors warn that publication bias may mean the true effect is smaller. — [Wang et al. 2021](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full) [peer-reviewed]
- In mental-health populations, implementation intentions had a large effect on goal attainment: d+ = 0.99, k = 28, N = 1,636. — [Toli, Webb & Hardy (White Rose eprint)](https://eprints.whiterose.ac.uk/id/eprint/94825/3/WRRO_94825.pdf) [peer-reviewed]
- In health reviews, effects appear smaller when the target is stopping an unhealthy behaviour than when it is starting a healthy one. — [Wang et al. 2021, reviewing the literature](https://www.frontiersin.org/articles/10.3389/fpsyg.2021.565202/full)

**How long habits take**
- Lally et al. (2009, older) found a mean of 66 days to reach automaticity among participants whose data fitted the model. Missing a single opportunity did not significantly harm habit formation, but very inconsistent participants did not form habits. — [UCL news, 2009](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit) [peer-reviewed study, university summary]
- A 2024 systematic review and meta-analysis by Singh et al. reported median times to habit formation of 59–66 days and means of 106–154 days, with individual variation from 4 to 335 days. It describes the "21 days" figure as not evidence-based. — [Singh et al. 2024, Healthcare (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/) [peer-reviewed]

**Prompts, ability, motivation (Fogg Behavior Model)**
- The Fogg Behavior Model says a behaviour happens when Motivation, Ability and a Prompt are present at the same moment (B = MAP). If ability is low (the task is hard), more motivation or a better-timed prompt is needed. — [behaviormodel.org (BJ Fogg)](https://behaviormodel.org/) [practitioner model; widely used, not a meta-analytic finding]

**Rewarding the return after a miss (megastudy evidence)**
- Milkman et al. (Nature, December 2021) ran 54 four-week digital programmes with 61,293 gym members. About 45% of the interventions significantly raised weekly gym visits, by 9% to 27%. — [Milkman et al. 2021, Nature](https://media.nature.com/original/magazine-assets/d41586-021-03400-x/d41586-021-03400-x.pdf) [peer-reviewed]
- The base programme combined planning prompts, reminders and a micro-incentive of about 20 cents per visit, and it raised attendance by 9%. The best arm added 9 cents for returning after a missed workout. — [WEF summary of the megastudy](https://www.weforum.org/stories/health-and-healthcare-systems/science-fitness-goal-motivation/); [CMU news](https://www.cmu.edu/dietrich/news/news-stories/2021/megastudy-exercise.html)

**Fresh starts**
- Dai, Milkman and Riis (Management Science, 2014, older) found that searches for "diet", gym visits and goal commitments all rise after temporal landmarks such as a new week, a new month, a new semester or a birthday. — [Dai, Milkman & Riis 2014 (PDF)](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf) [peer-reviewed]

**Streaks**
- Learners with a 7-day streak were 2.4 times more likely to use Duolingo the next day than learners without a streak. — [Duolingo blog, "Improving the streak"](https://blog.duolingo.com/improving-the-streak/) [company source]
- Duolingo changed the rule so that one lesson extends the streak instead of the full daily goal. The results were day-14 retention +3.3%, daily active learners +1%, daily learners on a streak +10.5% within 20 days, and +19% for new learners. Fewer learners hit their daily goal, but more built a daily habit. A year later, "just over half" of daily learners had a streak of 7 days or more, up from about a third. — [Duolingo blog, "Improving the streak"](https://blog.duolingo.com/improving-the-streak/) [company source]
- Duolingo's engineering blog reports significant gains in day-1, day-7 and day-14 retention from streak changes. Day-7 improved most, by +14%. — [Duolingo engineering blog](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals) [company source]
- A Streak Freeze lets a learner miss a day without losing the streak, and learners can now hold up to two at once. — [Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit) [company source]. A claim that freezes cut churn by 21% appears only in an unsourced portfolio case study, so treat it as unverified.
- Silverman and Barasch (Journal of Consumer Research, 2023; seven studies) found that an intact streak drives more follow-on engagement than a highlighted broken one. The drop is larger when people blame themselves for the break and smaller when they can repair it. The authors advise firms not to alert users to broken streaks. — [CU Boulder summary](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions); [INSEAD Knowledge](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive) [peer-reviewed]

**Gamification and leaderboards**
- Sailer and Homner (Educational Psychology Review, 2020) found small positive effects of gamification on cognitive, motivational and behavioural learning outcomes. Only the cognitive effect held up in methodologically rigorous studies. The abstract's figures are g ≈ .49 (cognitive), .36 (motivational) and .25 (behavioural); the full text could not be retrieved in this session, so verify them. The authors suggest that competition paired with collaboration may work best. — [Springer](https://link.springer.com/article/10.1007/s10648-019-09498-w) [peer-reviewed]
- Hanus and Fox (Computers & Education, 2015, older) compared two sections of one course over 16 weeks, one with a leaderboard and badges and one without. Students in the gamified course reported lower intrinsic motivation, satisfaction and empowerment, and scored lower on the final exam. The proposed causes are lost autonomy and leaderboard pressure, and a related review suggests students at the bottom gave up. — [Hanus & Fox, dblp record](https://dblp.org/rec/journals/ce/HanusF15); [review discussing it (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916940) [peer-reviewed]

**Loss framing and specific reminders**
- Karlan, McConnell, Mullainathan and Zinman (older) found that savings reminders raised savings by 6% and made reaching the savings goal 3 percentage points more likely. Gain-framed and loss-framed messages worked equally well. Reminders that named the client's own goal raised savings by 16% in Peru, while generic reminders had no significant effect. Early Bolivia data suggested reminders lose effect over time. — [NBER digest](https://www.nber.org/bah/2010no3/do-reminders-increase-saving); [J-PAL evaluation](https://www.povertyactionlab.org/print/pdf/node/1542?lang=id) [working paper and evaluation]

### Inferences
- **Adopt: owner-written if-then plans.** At enrolment and at the start of each mission, ask the owner to choose a moment, for example: "When I close the shutter at night, I will photo today's bill book." Show that sentence on the home screen and use its wording in reminders, since goal-specific reminders beat generic ones in the Karlan data. This is the cheapest high-evidence pattern available.
- **Adopt: make "tiny" the unit that counts.** The Duolingo result (one lesson keeps the streak) suggests the habit unit should be the smallest meaningful action, such as one evidence log or one check-in answer, not "finish the mission".
- **Adopt: weekly consistency instead of a daily streak.** The programme's rhythm is weekly check-ins, so track "weeks checked in" and allow one grace or repair per month. Never send "you broke your streak" messages (Silverman & Barasch). Habit research says one miss does not matter, so the interface should not treat it as if it does.
- **Adopt: reward the return.** In the Milkman megastudy, the best arm rewarded coming back after a miss. A warm "welcome back" path should lead straight to the next step, with no guilt screen and no backlog wall.
- **Adopt: fresh-start moments.** Programme-month boundaries and the start of each mission are natural landmarks for a new plan or goal prompt. The codebase already has an `endOfProgrammeMonth` helper.
- **Avoid: owner-facing leaderboards and points-as-status.** Hanus & Fox and the meta-analysis suggest competitive mechanics help little and can hurt the bottom half. The project's "points are add-only" rule fits private progress (you compared with your own past) better than ranking. If social features are wanted, collaborative ones fit the evidence better, such as cluster partners and peer pairs.
- **Avoid: expecting habits in 3 weeks.** Plan for about 2–5 months of support for each new routine (59–66-day median, long tail). The 90-day hackathon variant is about one median habit cycle, so expect only one or two routines to stick in it.

### Gaps
- No rigorous evidence was found on variable rewards (random bonuses) for adult professionals in programmes. Treat it as untested, and as ethically risky.
- No peer-reviewed studies were found on "streak anxiety" itself. The evidence above is about engagement after a streak breaks, not wellbeing.
- The goal-gradient effect (effort speeds up near a reward) was not re-verified in this pass.

---

## 2. "Next best action" home screens and how progress is structured

### Takeaway
The leading consumer apps have moved toward a single guided path that always shows the next step. A first-step head start ("endowed progress") roughly doubled completion in the best-known field test. Taking away choice can annoy experienced users. Human-coached apps report better retention when the coach acts proactively.

### Cited Findings
- Duolingo's November 2022 redesign replaced its skill tree with a single path "you'll follow step by step", with review mixed into the path using spaced repetition. — [Duolingo blog, "New home screen design"](https://blog.duolingo.com/new-duolingo-home-screen-design) [company source]
- The redesign drew backlash because learners could no longer choose which new lesson to take next. — [PiunikaWeb, Dec 2022](https://piunikaweb.com/2022/12/16/duolingo-app-update-with-path-ui-faces-backlash-from-users/) [news]
- Nunes and Drèze (2006, older; car-wash loyalty field experiment with 300 cards): a 10-stamp card with 2 stamps pre-filled reached 34% completion, against 19% for an empty 8-stamp card. Both needed 8 purchases. The pre-stamped group also completed faster. The effect depends on giving a reason for the head start and on the unit progress is counted in. — [Nunes & Drèze paper (USC)](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf); [Wharton Knowledge](https://knowledge.wharton.upenn.edu/?p=5630) [peer-reviewed]
- Omada says timely, proactive coach feedback increased meal-tracking retention by 10–15% against a reactive-coaching control. It also says it moved away from mainly automated nudges toward relationship-driven interaction. — [Omada, "Insights vs industry beliefs"](https://www.omadahealth.com/industry-beliefs-omada-insights) [company source, not peer-reviewed]
- Noom reports that coached users lost 13 lb in 15 weeks, against 9 lb in a digital-only programme. — [Noom business blog](https://www.noom.com/business-blog/this-one-change-keeps-users-3x-as-engaged/) [company source]
- A company-funded randomised trial of Noom (427 adults) reported 4.05% weight loss at 68 weeks against a 1.46% gain for controls. Retention was 86.7% against 86.6%. — [Noom news release](https://www.noom.com/in-the-news/noom-members-kept-losing-weight-a-full-year-after-the-program-ended-largest-ever-noom-randomized-clinical-trial-shows/) [company source]
- A 2025 systematic review of 35 digital-health coaching studies found a pooled dropout rate of about 43%, and said differing engagement metrics limit comparison between studies. — [as reported in search results; JMIR Formative 2025](https://formative.jmir.org/2025/1/e64553/PDF) [peer-reviewed; figure from search summary, verify]
- Planning prompts plus reminders were part of the base package that lifted gym attendance by 9% in the Milkman megastudy. — [WEF summary](https://www.weforum.org/stories/health-and-healthcare-systems/science-fitness-goal-motivation/)

### Inferences
- **Adopt: a "Today" card at the top of home showing exactly one next action.** For example: "Log this week's sales for Mission 3 (about 3 min)", with one primary button. Where the next action is someone else's ("Waiting for your coach – usually 2 working days"), say so plainly and offer a useful side task, such as the next worksheet's reading or a weekly check-in, so the owner never hits a dead end. The mission gate makes this especially important, because owners will often be blocked on the coach.
- **Adopt: a linear mission path with the current mission expanded and later ones collapsed** (Duolingo path pattern). Completed missions stay viewable read-only. Because the gate is a programme rule, losing free choice is less of an issue than it was for Duolingo, but owners should still be able to look ahead to see what is coming.
- **Adopt: a checklist inside each mission ("3 of 5 steps done") with endowed progress.** Count steps the owner has truly already done, such as enrolment, profile and first check-in, and give the reason ("You've already done 2 steps by joining"). The Nunes & Drèze moderators say an unexplained head start works less well.
- **Adopt: milestones at mission confirmations.** A short celebration fits best when the coach confirms a mission, because that is the real achievement under this programme's rules.
- **Avoid: dashboards of many equal-weight tiles on the owner home screen.** Owners open the app in short moments on a phone, so one primary call to action beats a menu.

### Gaps
- No primary sources were found for the home-screen logic of Headspace, Fitbod or MyFitnessPal, or for "next best action" engines in fintech. These were not retrievable in this pass.
- No controlled evidence was found comparing a single-CTA home with a multi-option home.

---

## 3. Onboarding, progressive disclosure, contextual help and form completion in rule-heavy workflows

### Takeaway
Up-front tutorials give little benefit. Help placed where the user needs it, progressive disclosure, and empty states that explain the next action work better. For forms: validate inline after the field is finished, give specific error messages, accept the formats people actually type, and autosave with a visible "Saved" status. Text-heavy interfaces fail novice and low-literacy users. Icons, voice and human help close much of that gap.

### Cited Findings
- In an NN/g quantitative study of 70 users across 4 apps, people who read "deck-of-cards" onboarding tutorials found tasks harder and were no faster or more successful than people who skipped them. NN/g recommends avoiding onboarding where possible, investing in a more usable interface, and using contextual help when guidance is needed. — [NN/g, "Mobile tutorials"](https://www.nngroup.com/articles/mobile-tutorials/); [NN/g, "Mobile app onboarding"](https://www.nngroup.com/articles/mobile-app-onboarding/) [UX research firm]
- NN/g advises progressive disclosure within help content: make it clear that help exists, but don't show the detail until the user asks. — [NN/g, "Onboarding tutorials"](https://www.nngroup.com/articles/onboarding-tutorials/) [UX research firm]
- Apple's Human Interface Guidelines say that if you offer a tutorial, people must be able to skip it. — [Apple HIG, Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) [platform guidance]
- In complex applications, empty screens during first use leave users unsure whether the system works. Good empty states show system status, help learning and give a direct path into key tasks. — [NN/g, empty states](https://nngroup.com/articles/empty-state-interface-design); [NN/g video, 3 guidelines](https://www.nngroup.com/videos/empty-states-in-application-design-guidelines/) [UX research firm]
- Progressive disclosure moves advanced or rarely used features to a secondary screen, which makes an application easier to learn and less error-prone. — [IxDF, quoting NN/g](https://ixdf.org/encyclopedia/progressive_disclosure.html); [NN/g, complex applications](https://www.nngroup.com/articles/complex-application-design/)
- Baymard: 31% of e-commerce sites have no inline validation. Validation that fires before the user has finished typing frustrated participants. Users expect the error to disappear as soon as the field is fixed. Inline validation does not remove the need for submit-time error handling. — [Baymard, inline form validation](https://baymard.com/blog/inline-form-validation) [UX research firm]
- Baymard: most sites have only one or two generic error messages per field, and some test participants were badly delayed or stuck as a result. Baymard recommends adaptive messages that name the specific problem. — [Baymard, adaptive validation error messages](https://baymard.com/research-articles/adaptive-validation-error-messages) [UX research firm]
- Baymard: 89% of users typed phone numbers and other restricted fields in several formats, even when a format example was shown, so forms should accept all of them. — [Baymard, input fields](https://baymard.com/blog/input-fields) [UX research firm]
- Design systems on autosave:
  - Grafana limits autosave to low-impact areas, requires inline validation and a loading state, and confirms each save with an inline toast. — [Grafana Saga, Save pattern](https://grafana.com/developers/saga/patterns/save/) [practitioner design system]
  - GitLab's design discussion proposes "Saved just now" / "Saved x minutes ago" status text and a retry prompt when a save fails. — [GitLab design issue #121](https://gitlab.com/gitlab-org/gitlab-design/issues/121) [practitioner]
  - The US VA design system has an autosave component but notes that "testing has revealed issues". — [VA design system, autosave](https://design.va.gov/components/form/autosave) [government design system]
- Saving a draft usually skips required-field validation, which runs on final submit instead. — [form.io](https://form.io/?p=318); [Oracle docs](https://docs.oracle.com/en/cloud/saas/public-sector-compliance-regulation-common/25a/permi/considering-user-experience.html) [vendor docs]
- Medhi et al. (ACM TOCHI 2011, older) studied 90 low-literacy users ethnographically in India, Kenya, the Philippines and South Africa, plus two quantitative studies with more than 70 users in India. Text interfaces were unusable for first-time low-literacy users and error-prone for literate novices. In a health-data task, a live operator was up to 10 times more accurate than text interfaces. Spoken dialogue had lower completion than some alternatives. — [Medhi et al., Microsoft Research](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf) [peer-reviewed]
- The same group found that text-free designs were strongly preferred over text-based ones by semi-literate users in India (2007, older). — [Medhi, Sagar & Toyama, Microsoft Research](https://www.microsoft.com/en-us/research/?p=160568) [peer-reviewed]
- In business training, "heuristics" (simple rules of thumb) are one of five approaches that improved on traditional training content. — [McKenzie 2021, World Bank blog summary](https://blogs.worldbank.org/en/impactevaluations/reassessing-evidence-business-training-doesnt-work) [peer-reviewed review]

### Inferences
- **Adopt: no up-front tour.** Each mission and worksheet opens with a two-line "Why this step matters" and a collapsed "See an example" that shows a filled-in worksheet from a fictional Kerala shop. Worked examples belong behind a tap (progressive disclosure), not in a carousel.
- **Adopt: empty states that act as instructions.** For example: "No evidence yet. Add a photo of this week's bill book → [Add photo]". Each empty list should name the single action that fills it.
- **Adopt: autosave drafts per field on blur, with a visible "Saved" and "Couldn't save – retry".** Run required-field validation only on "Submit for review". Mobile sessions are short and get interrupted, so losing data is the worst failure. Show the draft state on the home "Today" card ("Draft started – continue").
- **Adopt: rule-specific, plain-language errors** that say what to do. For example: "Enter the amount in rupees, like 1,250". Accept "1250", "1,250", "₹1250" and "Rs 1250"; this fits the existing `parseRupees` helper.
- **Adopt: low-literacy supports.** Use icon plus short label, Malayalam strings where possible, photo or voice-note evidence instead of long text, and a "Call my coach" path. The Medhi results favour a human operator for accuracy.
- **Avoid: front-loading every programme rule** (gates, tiers, Strong criteria) before first use. Reveal each rule at the moment it matters ("Your coach confirms this before Mission 4 opens").

### Gaps
- No primary source was retrieved on worked-example effects in adult workplace training (cognitive-load theory); this needs checking separately.
- Material Design guidance on onboarding and forms was not retrieved.
- No study was found testing autosave or save-on-blur against manual save on completion rates. The guidance is from design systems, not experiments.

---

## 4. Coach and learner feedback loops, resubmission, and reminders: timing, frequency and fatigue

### Takeaway
Feedback helps on average, but more than a third of feedback interventions in one classic meta-analysis made performance worse, mostly when the feedback was about the person rather than the task. Human guidance raises completion modestly. Notifications produce a reliable short-term bump but wear off over weeks and do not, alone, prevent long-term drop-off. No study links a specific coach turnaround time to retention.

### Cited Findings
**Feedback quality**
- Kluger and DeNisi (1996, older; 607 effect sizes, 23,663 observations) found that feedback interventions improved performance on average (d = .41), but more than a third decreased it. Effectiveness falls as feedback directs attention away from the task and toward the self. — [Kluger & DeNisi abstract (HUJI)](https://cris.huji.ac.il/en/publications/the-effects-of-feedback-interventions-on-performance-a-historical/) [peer-reviewed]
- Wisniewski, Zierer and Hattie (2020; 435 studies, 994 effect sizes, more than 61,000 participants) found an overall feedback effect of d = 0.48, with high variation between studies. The more information the feedback carried, the larger its effect. Effects were larger on cognitive and motor outcomes than on motivational and behavioural ones. — [Frontiers in Psychology](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.03087/full) [peer-reviewed]

**Human guidance and accountability**
- A meta-analysis in Psychological Medicine (Musiat et al.; 22 studies) found that guidance significantly increases both average completion and the share of completers in computerised mental-health interventions, though the effects were small. — [Cambridge Core](https://www.cambridge.org/core/journals/psychological-medicine/article/impact-of-guidance-on-intervention-adherence-in-computerised-interventions-for-mental-health-problems-a-metaanalysis/02990B48E8FEB565569640C54BF8E9F1) [peer-reviewed]
- Guidance from non-clinicians pooled across only 3 studies gave OR 1.58 (95% CI 0.51–4.92), which is not significant. — [Leung et al. 2022, JMIR](https://www.jmir.org/2022/6/e36004) [peer-reviewed]
- One review proposes that guidance works through accountability, the sense of being held to account by a coach. — [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9244656) [peer-reviewed]
- Brooks, Donovan and Johnson (AEJ: Applied, 2018, older) ran a trial with 372 women microentrepreneurs in Nairobi. One-to-one mentoring by a successful local businesswoman raised weekly profits by 20%, while classroom training had no effect. The mentoring effect faded over time. — [AEA](https://www.aeaweb.org/doi/10.1257/app.20170042); [VoxDev](https://voxdev.org/topic/firms/mentorship-helps-kenyan-microenterprises-profit) [peer-reviewed]
- Omada reports that proactive coach feedback raised tracking retention by 10–15% against reactive coaching. — [Omada](https://www.omadahealth.com/industry-beliefs-omada-insights) [company source]
- A 2025 observational study of AI-assisted text coaching reported a median coach response time of 132 seconds, but did not link speed to retention. — [JMIR Formative 2025](https://formative.jmir.org/2025//e64553) [peer-reviewed, observational]

**Reminders: effect size, timing, wear-off**
- Thakkar et al. (JAMA Internal Medicine, 2016, older; 16 RCTs, 2,742 patients) found that text messages roughly doubled the odds of medication adherence (OR 2.11, 95% CI 1.52–2.93). That is about 50% → 67.8% adherence. Adjusted for study quality, OR 1.67; adjusted for publication bias, OR 1.68. The effect did not differ by personalisation, two-way messaging or daily frequency. Adherence was mostly self-reported and trials were short. — [AJMC summary](https://www.ajmc.com/view/review-of-trials-finds-text-messages-boost-adherence); [Thakkar 2016 PDF](https://www.ehidc.org/sites/default/files/resources/files/Thakkar%202016%20JAMA%20text%20messaging%20meta%20analysis.pdf) [peer-reviewed]
- Bidargaddi et al. (JMIR mHealth, 2018, older) ran a micro-randomised trial with 1,255 users of a workplace wellbeing app over 89 days, at 6 possible send times. Sending a notification made app engagement in the next 24 hours 3.9% more likely. The effect looked largest at 12:30 pm on weekends, but the weekend–weekday difference was not significant, so treat the timing finding as exploratory. Users receive about 50 notifications a day from all apps. — [Bidargaddi et al. 2018 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6293241) [peer-reviewed]
- The Drink Less micro-randomised trial found that a notification made opening the app within the next hour 3.5 times more likely, but did not change time to disengagement. — [JMIR mHealth 2023, e38342](https://mhealth.jmir.org/2023/1/e38342/PDF) [peer-reviewed]
- HeartSteps (micro-randomised trial, 44 adults, 6 weeks): activity suggestions first raised 30-minute step counts by about 66% (167 steps; another analysis reports 107%, 271 steps), but the effect shrank over time. The walking-suggestion effect could not be detected by day 29. The designers capped sends at about 2 a day to limit burden and habituation. — [Klasnja et al. 2019 (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6401341); [PubMed](https://pubmed.ncbi.nlm.nih.gov/30192907/) [peer-reviewed]
- Duolingo uses a "sleeping, recovering" bandit to choose reminder templates. It demotes recently seen templates on a forgetting curve because novelty wears off, and some templates are only eligible under certain conditions (for example, a streak reminder needs a 3-day streak). The dataset covered about 200 million reminders. No percentage lift is published in the blog. — [Duolingo blog](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/); [Yancey & Settles, KDD 2020](https://research.Duolingo.com/papers/yancey.kdd20.pdf) [company research]
- Reminders that named the client's own goal worked, while generic ones did not; reminder effects may fade over time. — [J-PAL](https://www.povertyactionlab.org/print/pdf/node/1542?lang=id) [evaluation]
- Do not send broken-streak alerts. — [Silverman & Barasch summary](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions) [peer-reviewed]

### Inferences
- **Adopt: task-level, specific coach feedback templates.** Structure each review as "What's working / What to change / Next step", tied to the four checks. Avoid praise or criticism of the person ("you're careless"), following Kluger & DeNisi.
- **Adopt: "Changes asked" as a first-class state with one-tap resubmit.** Show the coach's note pinned above the form, keep the previous version visible as history (this fits "nothing is deleted"), and send one notification: "Your coach asked for 2 changes."
- **Adopt: a stated turnaround promise** ("Your coach usually replies within 2 working days") with the clock on the coach dashboard. The evidence favours proactive, timely coaching but sets no number, so the programme should choose one and measure it. The `backWorkingDays` helper fits this.
- **Adopt: a reminder budget** of at most 1 nudge a day and about 3–4 a week per owner. Rotate the wording, name the owner's own goal or plan, and back off after several ignored nudges. Event notifications (coach replied, mission unlocked) take priority over generic "come back" nudges.
- **Adopt: let the owner choose reminder time and day.** Midday has only exploratory support. The owner's own if-then moment is better grounded.
- **Avoid: relying on reminders to carry long-term engagement.** The trials show the effect is short-term and wears off. The coach relationship and visible progress have to do the long-term work.
- **Channel:** Indian micro-entrepreneurs widely run their business on WhatsApp (see section 6). A WhatsApp or SMS deep link to the exact next step is likely to beat email or web push, but this has not been tested here. Web push on iOS needs the site added to the home screen (not sourced here; verify).

### Gaps
- No study was found that varies coach turnaround time (for example 24 hours against 72 hours) and measures learner retention or resubmission quality.
- No clean dose-response trial was found that varies reminder frequency and measures fatigue or opt-out. The fatigue evidence is indirect (habituation in HeartSteps, wear-off in Karlan, Duolingo's template novelty).
- No evidence was found on the best time of day for reminders to Indian shop owners specifically.

---

## 5. Coach and practitioner dashboards: triage, urgency, risk flags and at-a-glance status

### Takeaway
Mature tools in customer success and care management roll several signals into a red/yellow/green status with explicit rules, rank within each colour, and require follow-up actions on red. In education, "at-risk" dashboards can flag students, but the evidence that flags improve outcomes is weak. Well-known retention claims (Purdue Course Signals) were found to be confounded. Simple, transparent, rule-based flags are the defensible choice.

### Cited Findings
- Gainsight supports numeric (0–100), letter (A–F) and red/yellow/green scoring, with weighted measures rolled into an overall scorecard. — [Gainsight, scorecards](https://www.gainsight.com/customer-success-best-practices/how-gainsight-uses-scorecards-and-calls-to-action/) [company source]
- Gainsight example rule: Support is red if an open support call-to-action has been flagged by the CSM, yellow if one is open but not flagged, and green if none is open. — [Gainsight](https://www.gainsight.com/customer-success-best-practices/how-gainsight-uses-scorecards-and-calls-to-action/) [company source]
- Gainsight suggests different inputs by stage. New accounts use onboarding-milestone completion and activation; high-touch accounts use CSM sentiment and engagement. — [Gainsight, health scores guide](https://www.gainsight.com/guides/customer-health-scores/) [company source]
- GitLab's CSM handbook bands scores at Green 75–100, Yellow 50–74 and Red 0–49. Red or at-risk accounts need weekly health-timeline updates, others monthly. — [GitLab handbook, health score triage](https://handbook.gitlab.com/handbook/customer-success/csm/health-score-triage) [practitioner]
- A numeric score can rank accounts within each colour band. — [Freshworks guide](https://freshworks.com/explore-cx/customer-health-scoring-a-practical-guide) [vendor]
- AHRQ: Medicaid programmes stratify members into high, medium and low risk. A model built on the local population usually predicts better than a generic one. North Carolina's CCNC reports separate members already enrolled, members who keep reappearing and new members, and care managers set outreach priorities from them. — [AHRQ, Identifying and stratifying members](https://www.ahrq.gov/patient-safety/settings/long-term-care/resource/hcbs/medicaidmgmt/mm3a.html) [government guidance]
- NACHC suggests an RN care manager caseload of about 50–150 high-risk patients, depending on complexity. — [NACHC, models of care](https://nachc.org/action-guide_models-of-care) [practitioner guidance]
- A vendor recommends that care-coordinator dashboards surface, by default, patients nearing a monthly threshold with no contact, patients meeting risk criteria and overdue care-plan updates, with documentation on the same screen. This is opinion, not evidence. — [Mindbowser](https://www.mindbowser.com/ccm-care-coordinator-dashboard/) [vendor opinion]
- Purdue's Course Signals used traffic-light flags. Purdue reported 87.42% retention for students who took at least one Signals course, against 69.40% for those who didn't (2012, older). Later analyses argued this was confounded: students who stay take more courses and therefore more Signals courses, and a simulation that swapped in "received a chocolate" produced the same pattern. Purdue's claimed 21% lift was called "a significant stretch at best". — [EDUCAUSE Review 2012](https://er.educause.edu/articles/2012/7/signals-using-academic-analytics-to-promote-student-success); [Times Higher Education / Inside Higher Ed 2013](https://www.timeshighereducation.com/news/student-retention-software-comes-under-microscope/2008904.article) [mixed]
- A 2023 review of 38 learning-analytics dashboard studies found limited evidence of impact on learning outcomes. Predictive dashboards tend to stop at identifying at-risk students, without explaining why or suggesting what to do. — [Springer, Technology Knowledge and Learning](https://link.springer.com/10.1007/s10758-022-09613-x); [Springer, Educ. Inf. Technol.](https://link.springer.com/article/10.1007/s10639-023-12401-4) [peer-reviewed; details from search summaries, verify]
- A systematic review of learning-analytics interventions in higher education found it unclear whether the evidence supports investing in interventions based on predictive models. — [Springer, IJETHE](https://link.springer.com/10.1186/s41239-023-00394-6) [peer-reviewed; verify]

### Inferences
- **Coach home = one queue sorted by urgency.**
  1. Submissions waiting for review, oldest first, each with a turnaround chip ("Waiting 3 working days", amber at the promise and red beyond it).
  2. Owners flagged at risk.
  3. Everything else.

  With about five owners per coach, a ranked list with reasons beats a heatmap.
- **Rule-based, explained risk flags, not predictive scores.** Examples: "Missed 2 weekly check-ins", "No activity for 10 days", "Asked for changes twice on the same step", "Mission open 3+ weeks". Each flag shows its reason and a suggested action, such as "Call" or "Send note". This avoids the "identify but not explain" failure and the Course Signals confounding problem.
- **Red/amber/green per owner with an override.** Let the coach mark a sentiment flag, like Gainsight's flagged call-to-action, because coaches know context the data lacks. Red should require a follow-up note within a week, as in GitLab's cadence. That note can be an `addNote`, which fits "nothing is deleted".
- **Admin cohort view: owners × weeks heatmap** (check-in done, missed, late) plus per-coach turnaround times. This is where a heatmap fits, at about 50–100 owners, not on the coach view.
- **Avoid:** composite "health scores" whose maths the coach can't explain, colour without a text reason (accessibility and trust), and alert floods. Cap the flags shown and roll older ones into a count.

### Gaps
- Intercom and Zendesk SLA and inbox-breach patterns were not retrieved in this pass. The inference rests on general practice and the GitLab cadence.
- No controlled evidence was found that any coach-dashboard design improves client outcomes. The patterns are practitioner convention.

---

## 6. Evidence from micro and small business training in India and other emerging markets

### Takeaway
Business training raises profits and sales by about 5–10% on average. Versions built on psychology or mindset, mentoring, peer support and simple rules of thumb do better. Remotely delivered content (SMS, voice/IVR, Zoom, an AI mentor on WhatsApp) consistently shows low or fading engagement and effects that vanish within 6–12 months. Human mentors and peers appear to be the active ingredient, which supports this product's coach-confirms-each-mission design.

### Cited Findings
- McKenzie (Oxford Review of Economic Policy, 2021) found that business training raises profits and sales by 5–10% on average, effects too small for most single trials to detect. The working-paper pooled estimates are profits +10.1% (95% CI +4.1 to +16.1) and sales +4.7% (+0.2 to +9.2). Five improvements beat traditional training on average: a gender lens, kaizen methods, localisation and mentoring, heuristics, and psychology. Scale options include markets, technology, and targeting/funnelling. — [OUP abstract](https://academic.oup.com/oxrep/article-abstract/37/2/276/6311332); [World Bank blog](https://blogs.worldbank.org/en/impactevaluations/reassessing-evidence-business-training-doesnt-work) [peer-reviewed]
- Campos et al. (Science, 2017, older; 1,500 microentrepreneurs, Lomé, Togo): personal-initiative (mindset) training raised profits by 30% over 2 years, against an insignificant 11% for traditional business training. For women the gains were +40% against +5%. The training paid for itself within a year, and a 7-year follow-up found profits about $91 a month higher. — [World Bank press release](https://www.worldbank.org/en/news/press-release/2017/09/22/world-bank-study-entrepreneur-training-focused-on-mindset-proves-more-effective-than-traditional-business-skills-in-west-africa); [UK R4D summary](https://www.gov.uk/research-for-development-outputs/teaching-personal-initiative-beats-traditional-training-in-boosting-small-business-in-west-africa) [peer-reviewed]
- **India:** Field, Jayachandran, Pande and Rigol (older; SEWA Bank, Ahmedabad; 636 women) found 70% take-up of the training. Women trained alongside a friend doubled their demand for loans and were 7 percentage points (117%) more likely to take a loan within 4 months. Training alone had no significant effect. Effects were concentrated among women facing tighter social restrictions. — [J-PAL summary](https://www.povertyactionlab.org/print/pdf/node/1512?lang=en) [peer-reviewed]
- **India:** IPA's "Rules of Thumb" study (2014–2016; Bangalore and Indore; 2,391 Janalakshmi microfinance clients) sent weekly IVR voice messages for 41 weeks. 83% picked up, but those who did heard only 48% of the messages on average. There was no overall effect on practices, sales or profits. Highly engaged listeners (more than half the content heard) increased sales. — [IPA study page](https://poverty-action.org/study/rules-thumb-providing-timely-useful-financial-management-advice-scale-india) [evaluation, preliminary]
- **Kenya, SMS training** (Mehmood, 2024 working paper; about 4,700 micro-entrepreneurs): knowledge and practices improved at 3 months. At 12 months there were no effects on knowledge, adoption, sales, profits or survival. Effects were stronger for younger owners, owners would pay a small amount for more training, and predictions had overstated engagement. — [IGC](https://www.theigc.org/publications/short-messages-fall-short-micro-entrepreneurs-experimental-evidence-kenya); [CEGA](https://cega.berkeley.edu/article/short-messages-fall-short-for-micro-entrepreneurs-experimental-evidence-from-kenya/) [working paper]
- **Mexico, Zoom training** (Davies, Deffebach, Iacovone & McKenzie, 2023): 80% of women microentrepreneurs offered the training started a session and 61% completed all sessions, against about 65% average take-up for in-person training. Cost was $50 per participant against $62 in person. Practice and performance gains at 2 months had disappeared by 6 months. — [World Bank blog](https://blogs.worldbank.org/en/impactevaluations/training-microentrepreneurs-zoom-mexico-and-guatemala); [Working paper](https://openknowledge.worldbank.org/entities/publication/42073674-f05a-4ae9-9726-db55139742b8/full) [working paper]
- **Kenya, AI mentor on WhatsApp** (Otis et al.; 640 entrepreneurs; GPT-4 mentor against a standard business guide): no average effect on business performance; the title reports uneven effects. — [Otis et al. (Columbia)](https://business.columbia.edu/sites/default/files-efs/citation_file_upload/Otis_et_al_2023_UnevenImpactOfAI%20(10).pdf) [working paper]
- **Kenya, mentoring:** a local mentor raised profits by 20% where classes did nothing, and the effect faded. — [VoxDev](https://voxdev.org/topic/firms/mentorship-helps-kenyan-microenterprises-profit) [peer-reviewed]
- **India, WhatsApp as business infrastructure:** an HCI study of home-based women business owners in India documents WhatsApp's shift from personal to professional tool. Moving to WhatsApp Business brought interface changes and new costs, with pricing changing from per-conversation to per-message. — [De 2025, arXiv](https://arxiv.org/abs/2502.10913); [CHI '24 companion paper](https://arxiv.org/html/2404.16124v1) [peer-reviewed / preprint]
- **India, low-literacy design:** textual interfaces fail first-time low-literacy users, and live operators are far more accurate. — [Medhi et al. 2011](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf) [peer-reviewed]

### Inferences
- **The human coach is the asset; the app should make the coach faster, not replace them.** Every remote-content-only channel faded or failed (SMS, IVR, Zoom-only, AI mentor). The mentoring and peer arms worked. The app's job is to cut coach admin (queue, templates, flags) and keep owners moving between coach touchpoints.
- **Engagement is the binding constraint.** In the IVR study, people who engaged saw benefits and the average person barely listened. Instrument engagement per owner (opened, step started, step submitted) and surface drop-off to coaches early.
- **Build in peer support.** The "bring a friend" effect in Ahmedabad suggests using cluster partners or peer pairs as an accountability feature, with collaborative rather than competitive framing. Respect the existing visibility tiers: partners see only the summary tier.
- **Favour mindset and rules-of-thumb content over accounting theory** in worksheets. Personal-initiative training and heuristics beat traditional curricula.
- **Plan for fade-out.** Effects in several trials vanished by 6–12 months. The 12-month programme, and especially the post-hackathon period, should include maintenance check-ins after the main missions end.
- **Meet owners where they are.** WhatsApp is how Indian micro-businesses already operate, so WhatsApp deep links to the next step are a promising reminder channel. Photo and voice evidence suits owners less confident in written English.

### Gaps
- No Kerala-specific or Kudumbashree app-based programme evaluation was found in this pass.
- No randomised trial of WhatsApp-delivered human coaching for Indian micro-entrepreneurs was found. Related trials were SMS (Kenya), IVR (India), Zoom (Mexico) and an AI mentor on WhatsApp (Kenya).
- No completion-rate benchmarks were found for app-based, coach-gated programmes like this one. The closest are Zoom training (61% completed all sessions) and IVR (48% of content heard).
- The Otis et al. heterogeneity details (who benefited and who was harmed) were not re-verified here.
