# Rebuilds spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json from the client's Bonus 4, 5 and 6 HTML files.
#   python3 spec/hackathon/derived/tools/build_bonus4_6.py
# Run it again whenever the client sends a revised worksheet, then run npm run hk:import.
# Calculation formulas were written by hand from each worksheet's code (custom_logic_source, CALC.<id>) in Phase 8a,
# as for Bonus 3, and the outputs the reader guessed were corrected from it.
import json, os, sys, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import html2spec
from html2spec import convert
HERE = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = HERE + '/../../source/'
OUT = HERE + '/../bonus4_6_worksheet_spec.derived.json'
SRC = {
  # Bonus 4, Profit Truth Formula: Missions 6 (Truth) and 7 (Freeze)
  'B4L1': ('bonus4/B4L1_One-Flow-One-Truth.html', 'M6: M6-A Flow Candidates; the quiet expectation is M6-B Expected Figure (sealed, L25, V15)'),
  'B4_D3V1': ('bonus4/B4_D3V1_Know-Your-Number.html', 'M6: M6-C Revenue Timeline Header, M6-D Timeline Points, M6-E Revenue Moment Decision'),
  'B4L3': ('bonus4/B4L3_Hidden-Costs-and-Energy-Audit.html', 'M6: M6-F Hidden Cost Records, M6-G Business Energy Audit and Red Flags, M6-H Commercial Decision Record'),
  'B4L4': ('bonus4/B4L4_Reports-Versus-Reality.html', 'M7: M7-B Visibility Distortion, M7-C Leakage, M7-D Impact Trace'),
  'B4L5': ('bonus4/B4L5_Freeze-the-Baseline.html', 'M7: M7-A Baseline Set, M7-E NPR Calculation, M7-F Three Figures and Gap, M7-G Evidence Stack Review, M7-H Baseline Freeze Record, M7-I Trusted Person Share'),
  # Bonus 5, Operating Rhythm Blueprint: Mission 8 (Cadence)
  'B5L1': ('bonus5/B5L1_Activity-Inventory-and-Loop-Choice.html', 'M8: M8-A Activity Inventory'),
  'B5_D3V2': ('bonus5/B5_D3V2_Keep-the-Rhythm.html', 'M8: M8-B Loop Control Records'),
  'B5L3': ('bonus5/B5L3_Deviation-Log.html', 'M8: M8-D Observation Rules, M8-E Deviation Log'),
  'B5L4': ('bonus5/B5L4_Rhythm-Observation-Cycle.html', 'M8: M8-F Observation Cycle Summary; its optional section 5 is M8-C Team Presentation'),
  'B5L5': ('bonus5/B5L5_Founder-Dependence-Profile.html', 'M8: M8-G Founder Dependence Profile'),
  # Bonus 6, Governed Growth Launchpad: Mission 9 (Climb)
  'B6L1': ('bonus6/B6L1_Ideas-Alive-and-the-Three-Principles.html', 'M9: M9-A Ideas and Principle Check'),
  'B6L2': ('bonus6/B6L2_Initiative-Statement-and-the-Gate.html', 'M9: M9-B Initiative Statement, M9-C the gate'),
  'B6_D3V3': ('bonus6/B6_D3V3_Initiative-Lock-Sheet.html', 'M9: M9-D Initiative Lock Sheet, M9-E Rollback Trigger Card'),
  'B6L4': ('bonus6/B6L4_Progress-Log-and-Strain-Log.html', 'M9: M9-F Window Rules, M9-G Progress Log, M9-H Strain Log'),
  'B6L5': ('bonus6/B6L5_Pace-Review-and-Result-Record.html', 'M9: M9-I Pace Review, M9-J Result Record'),
}
# Row ID and calculated columns, read from each worksheet's fillIds() and CALC code (written by hand, as for Bonus 3).
AUX = {
 'B4L1': {'candidate_no': 'F{n}, in row order'},
 'B4_D3V1': {'point': 'Order comes in, Invoice goes out, Payment lands, Work is delivered, Recorded in my books, in row order'},
 'B4L3': {'cost_id': 'H{n}, in row order', 'activity_no': 'A{n}, in row order', 'decision_id': 'CD{n}, in row order',
          'total': 'calculated (audit)', 'fatigue_alert': 'calculated (audit)', 'rf_count': 'calculated (audit)'},
 'B4L4': {'vd_id': 'VD{n}, in row order', 'leak_id': 'LP{n}, in row order', 'incident_or_pattern': 'calculated (leaks)',
          'impact_score': 'calculated (leaks)', 'frequency_rank': 'calculated (leaks)'},
 'B4L5': {'instance_no': 'I{n}, in row order', 'included': 'calculated (npr)',
          'record_type': 'Revenue Timeline (Lesson 2), Hidden Cost Record (Lesson 3), Commercial Decision Record (Lesson 3), Visibility Distortion Record (Lesson 4), Leakage Record (Lesson 4), Impact Trace (Lesson 4), in row order'},
 'B5L1': {'activity_no': 'A{n}, in row order', 'earns_loop': 'calculated (loops)'},
 'B5_D3V2': {'loop_id': 'L{n}, in row order'},
 'B5L3': {'deviation_id': 'DV{n}, in row order', 'within_agreed_time': 'calculated (log)', 'closed': 'calculated (log)'},
 'B5L4': {'loop_id': 'Loop {n}, in row order', 'quiet': 'calculated (cycle)'},
 'B5L5': {'touchpoint_id': 'T{n}, in row order', 'recurs': 'calculated (profile)', 'total_load': 'calculated (profile)'},
 'B6L1': {'idea_no': 'I{n}, in row order'},
 'B6L4': {'entry_id': 'P{n}, in row order', 'strain_id': 'S{n}, in row order', 'occurrence_count': 'calculated (logs)', 'once_or_pattern': 'calculated (logs)'},
 'B6L5': {'kind': 'Performance, Health, Learning, in row order', 'observed_direction': 'calculated (result)'},
}

def C(sid, cid, inputs, outputs, formula, guards, trigger=None, note=None):
    return {'spec_id': sid, 'id': cid, 'inputs': inputs, 'outputs': outputs, 'trigger': trigger, 'formula': formula, 'guards': guards,
            'stale_check': None if trigger and not trigger.startswith('button') else 'Not used: the app always recalculates (WS_CALC).', 'note': note}

STAMP = 'on change, as the worksheet stamps it'
CALCS = {
 'B4L1': [C('B4L1', 'paper_date', ['expected_on_paper'], ['expected_written_date'],
   "expected_written_date = today's date while expected_on_paper is ticked; otherwise empty", None, STAMP,
   'Not a button in the worksheet: its code stamps the date when the box is ticked.')],
 'B4_D3V1': [C('B4_D3V1', 'revgap', ['chosen_moment', 'order_date', 'invoice_date', 'payment_date', 'delivery_date', 'books_date', 'proofs[].date_proven'],
   ['recorded_before_earned', 'gap_days'],
   "The earned date is the date of the chosen moment (order, invoice, payment or delivery); the books date is books_date. "
   "'Cannot compute' (gap empty) when either date is empty or 'not proven', when the proof row of the chosen moment or of the books (row 5) is not date_proven Yes, "
   "or when a date cannot be read (d/m/yyyy, yyyy-mm-dd, or '12 March 2026'). Otherwise gap_days = earned date minus books date in whole days; "
   "recorded_before_earned = 'Yes' if gap_days > 0, else 'No'.",
   'chosen_moment answered (else nothing is calculated)', 'button: Calculate recorded versus earned')],
 'B4L3': [C('B4L3', 'hidden', ['hidden_costs[]'],
   ['hidden_cost_count', 'hidden_hours_total', 'hidden_hours_estimate', 'hidden_rupees_total', 'hidden_rupees_estimate', 'hidden_not_in_accounts'],
   "Over hidden cost rows with every required box: hidden_cost_count = rows; hours and rupees summed, and summed again over rows with is_estimate Yes; "
   "hidden_not_in_accounts = rows with where_in_accounts 'Nowhere'. Totals are written rounded to two decimals with no trailing zeros. In the app rupees are whole paise (HK-74).",
   'every row complete; every row has hours, rupees or both; nothing negative; at least five rows', 'button: Calculate my hidden cost summary'),
  C('B4L3', 'audit', ['energy_audit[].mental', 'energy_audit[].operational', 'energy_audit[].emotional', 'energy_audit[].rf_*'],
   ['audit_alert_count', 'energy_audit[].total', 'energy_audit[].fatigue_alert', 'energy_audit[].rf_count'],
   "Per activity: total = mental + operational + emotional; fatigue_alert = 'Yes' when total >= 9, else 'No'; rf_count = the Red Flag answers that are Yes, "
   "only when the activity is an alert and all four are answered (else empty). audit_alert_count = activities with an alert.",
   'all three zones scored for all three activities', 'button: Calculate my audit totals')],
 'B4L4': [C('B4L4', 'leaks', ['instances_looked_at', 'leaks[]'],
   ['leak_pattern_count', 'leak_incident_count', 'leaks[].incident_or_pattern', 'leaks[].impact_score', 'leaks[].frequency_rank'],
   "A leak is a 'Pattern' when instances_affected >= 2, else 'Incident (not ranked)'. impact_score = the five Impact Trace answers that are Yes (patterns only); "
   "frequency_rank = 1 + the patterns with a higher leak_count (ties share a rank; patterns only). leak_pattern_count and leak_incident_count count them.",
   'instances_looked_at a whole number from 1 to 5; every leak complete; counts and instances whole numbers of 1 or more; instances no more than instances_looked_at; '
   'leak_count no lower than instances_affected; all five Impact Trace questions answered for every pattern', 'button: Calculate patterns and impact')],
 'B4L5': [C('B4L5', 'npr', ['instances[]', 'hidden_costs_priced_total', 'hidden_costs_estimate_part'],
   ['included_instances', 'total_revenue_earned', 'total_direct_costs', 'net_kept', 'npr_percent', 'estimate_share_percent', 'excluded_note', 'instances[].included'],
   "An instance is included when completed is Yes and chosen_moment_proven is Yes; one not proven is excluded with its reason. "
   "net_kept = revenue earned - direct costs - hidden costs; npr_percent = net_kept / revenue earned x 100, one decimal, may be negative (L31); "
   "estimate_share_percent = estimate part / (direct costs + hidden costs) x 100, one decimal, '0.0' when that is 0; "
   "excluded_note = 'Left outside for now: ref (reason); ...' or 'None excluded'. Rounding as the worksheet: half up (Math.round); in the app in whole paise and integers (HK-74).",
   'every instance complete and completed Yes; an included one has revenue and direct cost (0 or more), its cost papers and cost_complete; an excluded one its reason; '
   'hidden figures 0 or more, the estimate part no more than the total; at least one instance included; revenue above 0', 'button: Calculate my Net Profit Ratio'),
  C('B4L5', 'gap', ['npr_percent', 'reported_npr', 'expected_npr'], ['verified_npr', 'gap_reported_verified', 'gap_expected_verified'],
   'verified_npr = npr_percent; gap_reported_verified = reported_npr - verified_npr; gap_expected_verified = expected_npr - verified_npr; one decimal, half up.',
   'npr calculated; both figures typed', 'button: Calculate the three figures'),
  C('B4L5', 'stack', ['stack_review[]'], ['stack_all_pass'],
   "stack_all_pass = 'Yes' when all three answers of all six records are Yes, else 'No'.", 'every answer given', 'button: Check my evidence stack'),
  C('B4L5', 'freeze', ['npr_percent', 'verified_npr', 'stack_all_pass', 'set_rule_confirmed', 'set_size_reason', 'arithmetic_checked', 'expected_on_paper', 'freeze_declaration'],
   ['freeze_timestamp'],
   "freeze_timestamp = today's date when the number and the three figures are calculated, the stack passes, the set rule is confirmed, a set of fewer than five has its reason, "
   "the arithmetic is checked, the expected figure is on paper and the declaration is ticked; otherwise empty.", None, 'button: Freeze my baseline',
   'The worksheet also locks the page; in the app the freeze of Mission 7 does that (L33, L34).')],
 'B5L1': [C('B5L1', 'loops', ['activities[]'], ['kept_count', 'cut_count', 'chosen_count', 'activities[].earns_loop'],
   "earns_loop = 'Leave it alone' when moves is 'None of these', else 'Earns a loop'; kept_count and cut_count count them; chosen_count = rows with selected Yes.",
   'every activity has its text, repeats, moves and selected', 'button: Calculate my ten')],
 'B5L3': [C('B5L3', 'log', ['any_deviation', 'deviation_log[]'],
   ['deviations_logged', 'deviations_by_loop', 'closed_on_time_count', 'closed_on_time_rate', 'noticed_first_loop_owner_count', 'noticed_first_owner_count',
    'owner_involved_count', 'owner_outside_condition_count', 'deviation_log[].within_agreed_time', 'deviation_log[].closed'],
   "Only when any_deviation is Yes. Per entry: within_agreed_time = 'No' when time taken > agreed time, else 'Yes'; closed = 'Yes' when within time and evidence_refs is given. "
   "deviations_by_loop = 'Loop 1: n; Loop 2: n; Loop 3: n'; closed_on_time_rate = closed / logged x 100, toFixed(1) + '%', or 'n/a'; noticed first by the loop owner and by the owner; "
   "owner involved, and of those, with owner_reason other than 'Condition met'.",
   'any_deviation answered; No with no entries, Yes with at least one; every entry complete, both times numbers above 0, a reason when the owner was involved', 'button: Calculate my log')],
 'B5L4': [C('B5L4', 'cycle', ['loops[]', 'day1_override_count', 'bonus3_override_count'],
   ['deviations_total', 'closed_on_time_total', 'closed_on_time_rate', 'noticed_first_loop_owner_total', 'noticed_first_owner_total', 'owner_involved_total',
    'owner_outside_total', 'loops_with_repeats', 'quiet_loops', 'compared_with_baseline', 'loops[].quiet'],
   "Totals of the seven counts over the three loops; closed_on_time_rate = closed / deviations x 100, toFixed(1) + '%', or 'n/a'; loops_with_repeats = loops with 2 or more deviations "
   "('Loop 1 and Loop 3', or 'None'); quiet = 'Yes, quiet: check it' (no deviations, runs > 0), 'Did not run' (both 0) or 'No'; quiet_loops lists the quiet loops or 'None', "
   "then '. Did not run: ...'; compared_with_baseline = 'Outside the escalation condition in this window: n. Bonus 3 test: b (lower than/higher than/the same as the Bonus 3 test). Day 1: d (... Day 1).'",
   'every count a whole number; deviations <= runs; closed <= deviations; the two noticed-first counts together <= deviations; involved <= deviations; outside <= involved; '
   'Day 1 and Bonus 3 counts whole numbers', 'button: Calculate my cycle')],
 'B5L5': [C('B5L5', 'profile', ['touchpoints[]', 'seat_loads[]'],
   ['touchpoints_total', 'count_strategic', 'count_governance', 'count_operational', 'operational_share', 'top_recurring_category', 'recurring_categories',
    'work_waited_count', 'manager_bypassed_count', 'decision_delayed_count', 'highest_load_seat', 'touchpoints[].recurs', 'seat_loads[].total_load'],
   "Counts by work_class; operational_share = operational / total x 100, toFixed(1) + '%'. Operational categories match ignoring case and punctuation; recurs = 'Yes, n times' (2 or more), "
   "'Once so far' or 'Not operational'; top_recurring_category = the most frequent category (2 or more) with its count, ties joined with ' and ', or 'None recurs yet'; "
   "recurring_categories = every category seen twice or more, most first, 'label (n)' joined with '; ', or 'None'. The three cost answers count Yes over operational touchpoints. "
   "total_load = reviews + approvals + escalation triggers, with ' (highest)' on the highest; highest_load_seat = the highest seat(s) with the load, or 'None'.",
   'at least one touchpoint, every one complete (an operational one also with category, seat and the three cost answers); at least two seats, counts whole numbers',
   'button: Calculate my profile')],
 'B6_D3V3': [C('B6_D3V3', 'locked_on', ['locked'], ['locked_on'], "locked_on = today's date while locked is ticked; otherwise empty", None, STAMP,
   'Not a button in the worksheet: its code stamps the date when the box is ticked.')],
 'B6L4': [C('B6L4', 'logs', ['progress_log[]', 'any_strain', 'strain_log[]'],
   ['progress_entries', 'progress_by_number', 'strain_entries', 'strain_by_category', 'strain_patterns', 'strain_log[].occurrence_count', 'strain_log[].once_or_pattern'],
   "progress_by_number = 'Performance: n; Health: n; Learning: n; None of the three: n'. Strain counts only when any_strain is Yes: occurrence_count = the running count of the "
   "entry's category; once_or_pattern = 'Pattern' from the third, else 'Once'; strain_by_category lists the categories logged ('category: n', or 'None logged'); "
   "strain_patterns = the categories with 3 or more ('category (n)', or 'None').",
   'any_strain answered; at least one progress entry; No with no strain entries, Yes with at least one; every entry complete', 'button: Calculate my logs')],
 'B6L5': [C('B6L5', 'result', ['results[]'], ['reads_as_expected', 'reads_not_as_expected', 'reads_too_early', 'observed_directions', 'results[].observed_direction'],
   "observed_direction = 'Up', 'Down' or 'Same' (observed value against the locked start); the three reads counted; observed_directions = 'Performance: d; Health: d; Learning: d'.",
   'every box in all three rows; both values numbers', 'button: Calculate my result')],
}

out = []
for sid, (path, scope) in SRC.items():
    html2spec.AUX_IDS.clear(); html2spec.AUX_IDS.update(AUX.get(sid, {}))
    e = convert(SRC_DIR + path, None, sid, path.split('/')[-1], scope)
    e['calculations'] = CALCS.get(sid, [])
    e['source_sha256'] = hashlib.sha256(open(SRC_DIR + path, 'rb').read().replace(b'\r\n', b'\n')).hexdigest()  # LF, as git stores it
    out.append(e)
doc = {
  'spec_version': 'derived-1',
  'generated_at': '2026-12-12',
  'generated_from': 'Bonus 4 - Profit Truth Formula, Bonus 5 - Operating Rhythm Blueprint and Bonus 6 - Governed Growth Launchpad: fifteen HTML worksheets the client added to the Hackathon Drive folder between 5 and 7 December 2026.',
  'derived_by': "Not the client's file. Read mechanically from each worksheet's own FIELDS data and JavaScript by the same reader as Bonus 3 (html2spec.py), which now also keeps the engine's new 'info' blocks (guidance text) under info_blocks. Calculation formulas, inputs and outputs were written by hand from custom_logic_source (Phase 8a), and so were the row ID columns' wording; two calculations (B4L1 paper_date, B6_D3V3 locked_on) are the dates the code stamps when a box is ticked. Replace this file with the client's own Deliverable 1 update when it arrives.",
  'scope': '15 worksheets. Mission scope follows the Master Worksheet List and the client\'s app_rules_M5-M9.json (8 December 2026). B4_D3V1, B5_D3V2 and B6_D3V3 export as D3V1, D3V2 and D3V3, the same IDs as the flagship Day 3 worksheets in Deliverable 1: tell them apart by level, as with B3_D2V4.',
  'worksheets': out,
}
json.dump(doc, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for e in out:
    print(e['spec_id'], e['export_worksheet_id'], 'fields', len(e['fields']), 'info', len(e.get('info_blocks', [])), 'flags', len(e['custom_flags']), 'calcs', [c['id'] for c in e['calculations']], 'collision', e['id_collision'])
