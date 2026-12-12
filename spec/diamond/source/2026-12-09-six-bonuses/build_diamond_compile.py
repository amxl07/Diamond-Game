#!/usr/bin/env python3
"""Diamond Game compiled into six Bonuses, built on the Hackathon records.
Sources: Diamond Specification (Stages 1-8), Diamond Development document, Chat 1 change log, the two build documents,
the Hackathon spec files (D1-D6), Mission 1-9 files, Bonus 1-6 scripts, Codex R1. Usage: python3 build_diamond_compile.py <out_dir>
"""
import sys, os, json
OUT = sys.argv[1] if len(sys.argv) > 1 else "/mnt/user-data/outputs"

BONUS = [
    dict(no=1, bonus="Anchor Discovery Blueprint", pillar="Find Your Anchor", seal="Anchor Locked", earliest="Month 2", codex_gate="Seer",
         hackathon=["M1 Mirror", "M2 Anchor"], screens=["Log interviews", "Contradictions and issues", "Lock the Anchor"],
         lessons="L1 symptoms mislead; L2 Person Register and boundary; L3 Pain Scan; L4 verbatim logging, contradictions, Emotional Cost; L5 Anchor workshop, 5-Why Ladder",
         ready_when="All logs locked; 6 to 10 interviews across 3+ functions; each issue has 3+ contradictions from 2+ people; word check passed"),
    dict(no=2, bonus="Minimum Workflow Formula", pillar="Fix the Flow", seal="Flow Frozen", earliest="Month 4", codex_gate="Seer",
         hackathon=["M3 Trace", "M4 Prove"], screens=["Map the real flow", "Design and run the fix", "Freeze"],
         lessons="L1 observe before you fix; L2 reality map, Execution Event; L3 real bottleneck (Failure Group); L4 five handover questions, Version B; L5 stable versus falsely stable, test and freeze",
         ready_when="2 full cycles and 10 working days witnessed; events per transaction down; no unwitnessed founder rescue"),
    dict(no=3, bonus="Authority Seat Blueprint", pillar="Seat the Authority", seal="Seats Certified", earliest="Month 6", codex_gate="Seer",
         hackathon=["M5 Chair"], screens=["Decision cards", "Override log and weekly check"],
         lessons="L1 seats are permanent; L2 one step one owner, boundaries; L3 decision-maker owns the outcome; L4 escalation as a rule; L5 Founder Override log",
         ready_when="Every step has a seat and a limit; clean 10-working-day window; 3+ observed decisions for each decision"),
    dict(no=4, bonus="Profit Truth Formula", pillar="Know Your Number", seal="Number Explained", earliest="Month 7", codex_gate="Knower",
         hackathon=["M6 Truth", "M7 Freeze"], screens=["Pick one order", "Costs, decisions, report gaps", "Leaks and baseline"],
         lessons="L1 one flow one truth; L2 genuine revenue moment; L3 hidden costs, Business Energy Audit; L4 reports versus reality (Visibility Distortion Record); L5 freeze the baseline",
         ready_when="Order costed; exclusions evidenced; leaks graded; flow NPR calculated"),
    dict(no=5, bonus="Operating Rhythm Blueprint", pillar="Keep the Rhythm", seal="Rhythm Running", earliest="Month 9", codex_gate="Mover",
         hackathon=["M8 Cadence"], screens=["Set up to 3 loops", "Log deviations"],
         lessons="L1 discipline is a rhythm; L2 six parts of a Loop Control Record; L3 deviations as facts; L4 Rhythm Observation Cycle; L5 review overload, Founder Dependence Profile",
         ready_when="Up to 3 loops, 2 cycles each, summaries reviewed"),
    dict(no=6, bonus="Governed Growth Launchpad", pillar="Grow Without Breaking", seal="Cycle Closed", earliest="Month 12", codex_gate="Mover",
         hackathon=["M9 Climb"], screens=["Readiness check", "One initiative", "Strain, containment, gate"],
         lessons="L1 why growth breaks things; L2 the gate; L3 lock Performance, Health, Learning numbers; L4 Progress and Strain logs; L5 rollback logic",
         ready_when="Readiness passed; hypothesis locked before launch; duration longer than the lag; no open containment"),
]
FRAME = [
    dict(item="Goal Card", when="Month 1, year 1 only (carried forward read-only)", seal="Number Declared (with the next row)", hackathon="Day 1 Goal Card (no Mission record)", note="One freedom outcome in the member's words; quarterly checkpoints; coach confirms."),
    dict(item="Business NPR Reading", when="Month 1 baseline; each year-end reading", seal="Number Declared (CA statement due by month 3)", hackathon="None. The Hackathon NPR is flow-level (M6/M7). Keep the two names distinct.", note="Whole business, financial year, after tax, owner pay at an agreed rate, one-offs excluded. Adjusted after-tax profit / revenue (ex GST) x 100, truncated toward zero to 2 decimals, whole paise. Improved +1.00 or more; Held 0.00 to under +1.00; Declined below 0.00."),
    dict(item="Weekly rhythm", when="Every week", seal="None", hackathon="None", note="Monday: bandwidth check and one if-then plan. Tuesday to Thursday: one tiny action. Friday: upload the week's evidence and answer one retrieval question. Weekly Council session. Up to 3 pause weeks a year."),
    dict(item="Evidence and review", when="Throughout", seal="All seals", hackathon="Status ladder, locks, flags, privacy rules (app rules M1-M4, M5-M9)", note="One Evidence Ledger per member per year, written by the Bonus units. Coach rates four checks (Traceable, Honest, Real, Plain) plus a Strong box."),
]
ARTEFACTS = [
    ("Goal Card", "Frame", "Day 1 Goal Card", "", "One outcome in the member's words, with quarterly checkpoints", "Each checkpoint can be evidenced from the platform", "Member, coach"),
    ("Business NPR Reading", "Frame", "none", "", "Method correct, one-offs evidenced, owner pay consistent", "Every exclusion explained so the CA needed no query", "Figures: member and coach only. Status words: cohort"),
    ("Interview logs", 1, "M1-C, M1-E, M1-D1, M1-D2", "M1-F: notes_verbatim; three_layers_present; consent_complete; rules_kept (flag)", "6 to 10 interviews, 3+ functions, verbatim, consent recorded", "At least one interview with a Cluster partner or coach present", "Raw logs: member, coach, co-interviewer"),
    ("Contradictions and issues", 1, "M2-A, M2-B, M2-C", "M2-G: contradictions_genuine; emotional_cost_scored; issues_recur; chain_complete", "3+ linked contradictions from 2+ people per issue; at most 6 issues", "Member overrode a system default with a reason that held up", "Member, coach, Cluster partner (summary)"),
    ("Anchor", 1, "M2-D, M2-E, M2-F", "M2-G: first_principle_and_5_why_done; four_question_test_q1 to q4; anchor_is_owners_words", "Structural noun phrase explaining 2+ issues; passes the word check", "Traces to a statement from each function without gaps", "Member, coach, Cluster partner (summary)"),
    ("Flow map", 2, "M3-A, M3-B, M3-C, M3-D, M3-E, M3-F", "M3-H: flow_matches_anchor; map_is_real; orders_traced; events_are_facts; bottleneck_backed; bottleneck_links_to_anchor; no_fixes_proposed", "3+ events per Failure Group over different days; a workflow cycle of 2 weeks or less", "The real flow differs from the documented one, and the member showed where", "Member, coach, Cluster partner (summary)"),
    ("Fix and run", 2, "M4-A, M4-B, M4-C, M4-D, M4-E, M4-F, M4-G", "M4-H: version_b_traceable; five_questions_complete; handovers_defined; seat_told_before_test; rescue_log_honest; runs_were_real; four_questions_answered; result_matches_log; freeze_or_failure_valid", "2 full cycles and 10 working days, witnessed", "A failed version 2 was logged honestly before it passed", "Member, coach, Cluster partner (witness)"),
    ("Decision cards", 3, "M5-A, M5-B, M5-C, M5-D", "M5-I: seats_are_roles; one_owner_per_step; limits_clear_and_measurable; escalation_is_a_condition; outcome_owner_on_each_card; handover_chosen_well; seat_told_out_loud", "One seat per step; number-plus-condition limits", "Limits tested against a real decision", "Member, coach, Cluster partner (summary)"),
    ("Override log and weekly check", 3, "M5-E, M5-F, M5-G, M5-H", "M5-I: seat_decided_without_owner; overrides_logged_as_facts; result_matches_log", "Same-day logs, clean 10-working-day window, 3+ observed decisions per decision", "Overrides logged that the coach found independently", "Member, coach"),
    ("One order and its costs", 4, "M6-A to M6-H", "M6-J: flow_passes_three_tests; timeline_matches_records; dates_honest; moment_chosen_with_reason; recorded_before_earned_documented; five_hidden_costs_dated; energy_audit_complete; commercial_decision_linked; nothing_calculated_or_fixed", "Revenue proved, hidden costs found, exclusions declared", "A report gap found and explained", "Financial: member and coach only"),
    ("Leaks and baseline", 4, "M7-A to M7-H", "M7-J: baseline_set_valid; proofs_match_records; exclusions_correct; costs_evidenced_not_guessed; distortions_complete; leak_counts_backed; impact_ranked_by_threat; calculation_correct; evidence_stack_complete; freeze_in_owners_words; nothing_fixed_changed_or_targeted", "Leaks grouped, sensitivity assigned by the table", "A leak was linked to a decision card", "Financial: member and coach only"),
    ("Loop setup", 5, "M8-A, M8-B, M8-C, M8-D", "M8-H: numbers_replace_vague_words; one_seat_per_loop; escalation_is_number_and_condition; evidence_is_observable; stranger_test_credible; presented_to_team", "Up to 3 loops, each tied to a locked leak and a seat; load cap respected", "Lag and correction window agreed with the loop owner", "Member, coach, Cluster partner (summary)"),
    ("Deviation log", 5, "M8-E, M8-F, M8-G", "M8-H: log_is_facts; corrections_closed_on_time_by_loop_owner; owner_involvement_honest; quiet_loops_checked; summary_has_counts; profile_evidence_backed", "2+ cycles per loop, summaries reviewed", "A recurring deviation resolved", "Member, coach, Cluster partner (summary)"),
    ("Initiative", 6, "M9-A, M9-B, M9-C, M9-D, M9-E", "M9-N: initiative_is_action_one_driver; gate_evidence_honest; numbers_locked_before_start; foundation_cited; rollback_trigger_checkable", "One change, locked hypothesis, lag of 8 weeks or less, rollback defined", "Rollback rehearsed before launch", "Member, coach"),
    ("Strain and containment log", 6, "M9-F, M9-G, M9-H, M9-I, M9-J", "M9-N: logs_are_facts; strain_logged_honestly; nothing_rewritten; pace_decision_matches_logs; result_matches_locked_numbers; unexpected_learning_separate", "Weekly entries, buffer updated", "A strain signal raised before results looked good", "Member, coach"),
]
DEPTH = [
    ("Interviews", "3 Pain Scans; register of 8; consent via Scan Plan", "6 to 10 interviews across 3+ functions; consent recorded; co-interview optional (Strong)"),
    ("Contradictions", "3 or more, from 2+ people (chain complete)", "Each issue has 3+ linked contradictions from 2+ people; at most 6 issues"),
    ("Anchor", "One sentence, owner-typed, four-question test", "One structural noun phrase explaining 2+ issues; word check; coach review; owner presses lock"),
    ("Bottleneck", "One bottleneck with 2+ incidents", "3+ events per Failure Group, logged across different days (5 to 10 live runs)"),
    ("Fix test", "Default 7 days (up to 10), 3+ real runs, Mission four-count rule", "2 full cycles and 10 working days, witnessed; same four-count rule; events per transaction reduced"),
    ("Seats", "Three Seat Cards; one handover; 3+ observed decisions in a week", "Every step has one seat and every decision a limit; clean 10-working-day window; 3+ observed decisions each"),
    ("Know Your Number", "One flow; last five instances frozen as the flow NPR baseline", "One order or batch with one invoice; every cost evidenced; flow NPR calculated. A member with a frozen Hackathon baseline can import it"),
    ("Rhythm", "Three Loop Control Records; 3+ planned runs per loop; one window", "Up to 3 loops tied to a locked leak and a seat; at least 2 cycles per loop; load cap 3 reviews a week, 30 minutes each, 1 escalation"),
    ("Growth", "One initiative; five-question gate; three locked numbers; 7-day window", "Auto readiness check; one change, one profit driver (a leak), one leading indicator with a lag of 8 weeks or less, rollback plan; duration longer than the lag"),
    ("Witness and files", "Typed records only; no files", "Evidence files (photo, PDF, screenshot); witness by coach or Cluster partner where required"),
    ("Time", "No fixed dates; windows start when the owner starts", "Earliest dates for each seal, counted from the engagement start (not calendar dates); a seal cannot be earned early"),
]
SEALS = [
    ("Number Declared", "Goal Card done; Business NPR reading submitted; CA statement uploaded", "Month 3", "Frame", "Year 1 only"),
    ("Anchor Locked", "Anchor certified", "Month 2", "Seer", "Each year"),
    ("Flow Frozen", "Fix certified, clean window", "Month 4", "Seer", "Each year"),
    ("Seats Certified", "Decision cards and override window certified", "Month 6", "Seer", "Each year"),
    ("Number Explained", "Leaks and flow NPR baseline certified", "Month 7", "Knower", "Each year"),
    ("Rhythm Running", "Up to 3 loops, 2 cycles each, certified", "Month 9", "Mover", "Each year"),
    ("Cycle Closed", "Initiative gate PASS", "Month 12", "Mover", "Each year"),
]
REUSE = [
    ("Status ladder, one coach decision per submission", "Hackathon: Draft, Submitted, Confirmed, Needs resubmission. Diamond: In progress, Ready for review, Certified, Superseded, with review result Not Yet, Meets standard or Strong.", "Same server-written ladder; Diamond words are the Diamond names. 'Certified' is Diamond only, as you decided."),
    ("Locks and versions", "Hackathon app rules L2 to L17, A2", "Same: typed declaration, no signature; read-only after lock or freeze; later change is a dated note or a new version; nothing deleted."),
    ("Flags warn, never block", "Hackathon app rules F1 to F17", "Same. Diamond adds the word check for the Anchor and for limits ('as required', 'if unsure')."),
    ("Privacy", "Hackathon app rules V1 to V20", "Same base. Diamond adds the financial wall and the Cluster partner and CA roles."),
    ("Owner types the Anchor", "Hackathon app rules F10, V6", "Same. AI never selects or writes the Anchor."),
    ("Evidence records", "Hackathon record tables M1 to M9", "The same records. Diamond sets higher minimums (Depth tab), adds witness and evidence files, and time-locks seals."),
    ("Coach checks", "Hackathon coach confirmation checks", "Seed the 'Meets standard' criteria for each artefact (Artefacts tab)."),
    ("Scorecard and outcome measures", "Deliverable 3 scorecard; owner-only fires and overrides per week", "Shown on the member home as progress. Not a gate and not ranked."),
]
DECISIONS = [
    ("DG-1", "One record library", "Diamond uses the Hackathon records and rules. No second set of forms.", "Your instruction: build on the Hackathon", "Applied"),
    ("DG-2", "Structure", "The six Bonuses are the six pillars. Goal Card and Business NPR form the year frame, not a seventh Bonus.", "Your instruction; Specification Stage 3", "Applied"),
    ("DG-3", "Rubric", "Four checks (Traceable, Honest, Real, Plain) plus Strong, for every Diamond artefact. The 'three-check rule' in the Catalyst guide is dropped.", "Specification Stage 5; build document", "Applied"),
    ("DG-4", "Points and leaderboard", "Not in the first Diamond release. The Specification and Component 9 rules stay unchanged for a later module. Nothing in the core reads points.", "Specification Stage 1 rule 16; Stage 5", "Default applied (needs your approval)"),
    ("DG-5", "NPR names", "'Business NPR Reading' is the award metric. 'Flow NPR' is the Hackathon's flow-level Net Profit Ratio, which the earlier Diamond documents call the Flow Profit Ratio. It never counts toward the award.", "Specification rule 8; Development gaps", "Default applied"),
    ("DG-6", "Admin access", "Admin sees setup and counts only, not owner content or private names, all logged. The Specification says Admin sees everything with an audit log.", "Specification Stage 7; Hackathon rule D5-4", "Default applied (needs your approval)"),
    ("DG-7", "AI", "AI never selects or writes the Anchor. An AI suggestion is not evidence until the owner restates it in their own words; suggestions carry a marker. Silver stays manual. The Mission Diamond notes said AI 'proposes'; the Specification limits it to structure and wording checks.", "Specification rule 14; Mission 1 to 9 Diamond notes", "Default applied (needs your approval)"),
    ("DG-8", "The word 'gate'", "'The gate' stays the Bonus 6 initiative gate. The coach's certification step is called a 'seal review' in member text. Developer names (Gate, Gate Decision) can stay.", "Hackathon rule; Specification Stage 3", "Default applied (needs your approval)"),
    ("DG-9", "Witness Leader", "Three things carry the name: the Hackathon 'Witness Leader Laureate' award (12 to 18 months), the Diamond three-year Witness Leader (baseline plus three improvements, three Cycle Closed seals), and the Year 3 Mastery Certificate in the Codex. They need distinct names.", "Codex section 10 and 11; Specification rule 9", "Open: needs your decision"),
    ("DG-10", "Cluster partner", "The Cluster partner is the member's assigned witness and co-interviewer (non-financial). Codex peer pods of 4 to 6 owners are not part of the game.", "Change log decision 1; Codex section 11", "Default applied"),
    ("DG-11", "Weekly rhythm", "Pause weeks 3 a year; one retrieval question on Friday; three bandwidth questions on Monday. With points deferred, the five self-marked habit tasks are dropped; the screen keeps the plan, the tiny action and the Friday upload.", "Specification Stage 6 (unconfirmed items)", "Default applied (needs your approval)"),
    ("DG-12", "Year gates", "The seven seals are the gates. The Codex year gates (all six scores at 3 or more, total 20 or more) are not used. The scorecard shows as progress.", "Specification Stage 2; Codex section 11", "Default applied (needs your approval)"),
    ("DG-13", "Releases", "D1 core (frame, six Bonuses, review, seals, home). D2 money module (Business NPR chain, CA upload, financial wall, Cluster partner views). D3 later (points, retrieval bank, dashboard extras, renewal, Witness Leader). D2 must be live before the first cohort's month 3.", "Development order; Specification Stage 3 and 7", "Default applied (needs your approval)"),
    ("DG-14", "Know Your Number depth", "Diamond keeps the lighter 'one order' method. The Hackathon's five-instance baseline can be imported. The flow NPR formula is the Hackathon's confirmed one.", "Specification Stage 3; Mission 7", "Default applied"),
    ("DG-15", "Bonus 6 numbers", "The Hackathon's Performance, Health and Learning numbers map to the profit driver, the strain signal and the leading indicator with its lag. A 'rollback trigger' covers 'containment'.", "Specification Stage 3; Mission 9", "Default applied"),
    ("DG-16", "Time-locks", "Seal earliest dates are counted from the engagement start. The Hackathon's 'no fixed dates' is unaffected: no calendar date is used.", "Specification Stage 2", "Default applied"),
]
CHECKS = [
    ("Screens", "The Specification says '16 guided screens'. The tables list 18 (2 orientation plus 16 pillar screens)."),
    ("Artefacts", "The 270-point ceiling implies 18 artefacts; the table lists 15. Bonus content with no artefact type: Business Energy Audit (Bonus 4), Founder Dependence Profile (Bonus 5), Result record (Bonus 6). These may be the missing three."),
    ("Codex gates", "The Codex has three Year 1 gate sign-offs (Seer, Knower, Mover). The seven seals group into them: Seer = Anchor Locked, Flow Frozen, Seats Certified; Knower = Number Explained; Mover = Rhythm Running, Cycle Closed."),
    ("CA step", "CA statement required for the baseline, a reset baseline and the chain-completing reading. The CA sees an upload link only."),
    ("Spec decisions", "Change-log decisions stand: Held or Declined resets the chain; Improved without a certified Cycle Closed seal also resets; a not-renewed year or falsified evidence ends the chain."),
    ("Not seen", "The P1 to P6 Zoho form documents and the Stage 8 pilot data are not in the project. Platform choices (Zoho Creator, Catalyst) are not carried over."),
]
spec = dict(version="1.0", scope="Diamond Game compiled into six Bonuses, built on the Hackathon records",
            frame=FRAME, bonuses=BONUS,
            artefacts=[dict(artefact=a, bonus=b, hackathon_records=c, hackathon_checks_reused=d, meets_standard=e, strong_marker=f, visibility=g) for a, b, c, d, e, f, g in ARTEFACTS],
            depth_minimums=[dict(parameter=a, hackathon=b, diamond=c) for a, b, c in DEPTH],
            seals=[dict(seal=a, earned_when=b, earliest=c, codex_gate=d, years=e) for a, b, c, d, e in SEALS],
            reuse=[dict(need=a, hackathon=b, diamond=c) for a, b, c in REUSE],
            decisions=[dict(id=a, topic=b, decision=c, source=d, status=e) for a, b, c, d, e in DECISIONS],
            checks=[dict(topic=a, note=b) for a, b in CHECKS])
os.makedirs(OUT, exist_ok=True)
json.dump(spec, open(os.path.join(OUT, "diamond_game_six_bonuses.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
F = 'Arial'; HF = Font(name=F, bold=True, color='FFFFFF', size=10); HFILL = PatternFill('solid', fgColor='3F42C9')
BF = Font(name=F, size=10); thin = Side(style='thin', color='C9D1E0'); BR = Border(top=thin, bottom=thin, left=thin, right=thin)
wb = Workbook()
def sheet(name, headers, rows, widths):
    ws = wb.create_sheet(name); ws.append(headers)
    for x in ws[1]: x.font = HF; x.fill = HFILL; x.alignment = Alignment(wrap_text=True, vertical='center'); x.border = BR
    for r in rows: ws.append(["" if v is None else v for v in r])
    for row in ws.iter_rows(min_row=2):
        for x in row: x.font = BF; x.alignment = Alignment(wrap_text=True, vertical='top'); x.border = BR
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'; ws.auto_filter.ref = ws.dimensions
sheet('Six Bonuses', ['Bonus', 'Bonus course', 'Pillar (step)', 'Seal', 'Earliest', 'Codex gate', 'Hackathon missions', 'Diamond screens', 'Bonus lessons covered', 'Seal review: ready when'],
      [[b['no'], b['bonus'], b['pillar'], b['seal'], b['earliest'], b['codex_gate'], ", ".join(b['hackathon']), "; ".join(b['screens']), b['lessons'], b['ready_when']] for b in BONUS], [7, 28, 22, 18, 10, 10, 20, 44, 70, 60])
sheet('Year frame', ['item', 'when', 'seal', 'Hackathon equivalent', 'note'], [[f['item'], f['when'], f['seal'], f['hackathon'], f['note']] for f in FRAME], [24, 34, 28, 44, 100])
sheet('Artefacts', ['artefact', 'bonus', 'Hackathon records reused', 'Hackathon coach checks reused', 'Meets standard (Diamond)', 'Strong marker', 'visibility'], [[a, b, c, d, e, f, g] for a, b, c, d, e, f, g in ARTEFACTS], [26, 7, 30, 70, 50, 50, 40])
sheet('Depth minimums', ['parameter', 'Hackathon', 'Diamond'], [list(x) for x in DEPTH], [24, 60, 90])
sheet('Seals', ['seal', 'earned when', 'earliest (from start)', 'Codex gate', 'years'], [list(x) for x in SEALS], [20, 60, 16, 12, 14])
sheet('Reuse from Hackathon', ['need', 'Hackathon source', 'Diamond'], [list(x) for x in REUSE], [40, 60, 90])
sheet('Decisions', ['id', 'topic', 'decision applied', 'source', 'status'], [list(x) for x in DECISIONS], [8, 28, 110, 44, 30])
sheet('Checks and gaps', ['topic', 'note'], [list(x) for x in CHECKS], [20, 130])
ws = wb['Sheet']; ws.title = 'README'
ws['A1'] = 'Diamond Game compiled into six Bonuses'; ws['A1'].font = Font(name=F, bold=True, size=14)
ws['A3'] = 'Bonuses'; ws['B3'] = "=COUNTA('Six Bonuses'!A2:A10)"
ws['A4'] = 'Artefacts'; ws['B4'] = "=COUNTA(Artefacts!A2:A30)"
ws['A5'] = 'Seals'; ws['B5'] = "=COUNTA(Seals!A2:A20)"
ws['A6'] = 'Decisions applied or open'; ws['B6'] = "=COUNTA(Decisions!A2:A40)"
ws['A7'] = 'Open for you (status starts "Open")'; ws['B7'] = '=COUNTIF(Decisions!E2:E40,"Open*")'
ws['A8'] = 'Needing your approval'; ws['B8'] = '=COUNTIF(Decisions!E2:E40,"*needs your approval*")'
for i, t in enumerate(['Built on the Hackathon records and rules. Platform-neutral: no Zoho Creator or Catalyst terms.', 'JSON is the source of truth. This workbook is a view of it.', 'Hackathon record IDs refer to the Mission 1 to 9 files and the M1-M4 and M5-M9 specs.'], 10): ws.cell(i, 1, t)
for row in ws.iter_rows():
    for x in row:
        if x.row > 1: x.font = Font(name=F, size=10, bold=(x.column == 1 and 3 <= x.row <= 8))
ws.column_dimensions['A'].width = 70; ws.column_dimensions['B'].width = 10
wb._sheets = [wb[k] for k in ['README', 'Six Bonuses', 'Year frame', 'Artefacts', 'Depth minimums', 'Seals', 'Reuse from Hackathon', 'Decisions', 'Checks and gaps']]
wb.save(os.path.join(OUT, "diamond_game_six_bonuses.xlsx"))
print("bonuses", len(BONUS), "artefacts", len(ARTEFACTS), "seals", len(SEALS), "decisions", len(DECISIONS))
