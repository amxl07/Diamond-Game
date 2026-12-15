# Rebuilds spec/hackathon/derived/bonus3_worksheet_spec.derived.json from the client's Bonus 3 HTML files.
#   python3 spec/hackathon/derived/tools/build_bonus3.py
# Run it again whenever the client sends a revised Bonus 3 worksheet, then run npm run hk:import.
import json, os, re, sys, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import html2spec
from html2spec import convert
HERE = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = HERE + '/../../source/bonus3/'
OUT = HERE + '/../bonus3_worksheet_spec.derived.json'
SRC = {
  'B3L1': ('B3L1_Decision-Inventory-and-Seat-Choice.html', 'B3L1.html', 'M5 (proposed): M5-A Decision Inventory and M5-D Seat Holder and People Role Map, per the Master Worksheet List'),
  'B3L2': ('B3L2_Step-Owners-and-Limits.html', 'B3L2.html', 'M5 (proposed): M5-B Step Ownership, per the Master Worksheet List'),
  'B3L3': ('B3L3_Honest-Audit-and-Outcome-Owner.html', 'B3L3.html', 'M5 (not in the Master Worksheet List; the client to say which record)'),
  'B3_D2V4': ('B3_D2V4_Seat-the-Authority.html', 'B3_D2V4.html', 'M5 (proposed): M5-C Seat Cards, per the Master Worksheet List'),
  'B3L5': ('B3L5_Handover-Override-Log-and-Result.html', 'B3L5.html', 'M5 (proposed): M5-E Handover Rules, M5-F Founder Override Log, M5-G Observed Decisions and M5-H Result and Seat Status, per the Master Worksheet List'),
}
AUX = {'B3L1': {'decision_no': 'D{n}, in row order'}, 'B3L5': {'override_id': 'O{n}, in row order', 'obs_id': 'D{n}, in row order'}}
CALCS = {
 'B3L1': [{'spec_id': 'B3L1', 'id': 'holdrole', 'inputs': ['power_over_outcome', 'willingness'], 'outputs': ['holder_role'],
   'trigger': 'button: Calculate my role result',
   'formula': 'holder_role = Amplifier if power High and willingness High; Blocker if power High and willingness Low; Anchor if power Low and willingness High; Neutral if both Low',
   'guards': 'both answers needed',
   'stale_check': 'Blocking if holder_role is empty or no longer matches the two answers. Cleared when power or willingness changes.',
   'note': 'Also shows advice text per role (ADV in custom_logic_source).'}],
 'B3L5': [{'spec_id': 'B3L5', 'id': 'result', 'inputs': ['any_override', 'day1_override_baseline', 'override_log[]', 'observed_decisions[]'],
   'outputs': ['decisions_observed', 'decided_without_owner', 'inside_limit_count', 'escalated_by_condition', 'correct_escalations', 'overrides_logged', 'overrides_by_reason', 'most_common_reason', 'seat_result'],
   'trigger': 'button: Calculate my result',
   'formula': "decisions_observed = observed decision rows with content; decided_without_owner = rows with decided_by 'Seat decided without me'; inside_limit_count = rows with inside_limit Yes; escalated_by_condition = rows whose decided_by starts 'Escalated to me'; correct_escalations = rows with escalated_correctly Yes; overrides_logged = override rows with content, counted only when any_override = Yes; overrides_by_reason = count per reason in the order Boundary unclear, Low confidence in the person, Habit, Genuine exception, written 'reason: n' joined with '; '; most_common_reason = the reason(s) with the highest count joined with ' and ', or 'None'; seat_result = 'Too few decisions to say' if decisions_observed < 3, else 'Seat decided without me' if decided_without_owner >= 1, else 'Seat did not decide without me'",
   'guards': 'any_override and day1_override_baseline answered; at least one observed decision; every question answered on every decision and override; overrides logged if any_override = Yes; no override rows if any_override = No',
   'stale_check': 'Blocking if any output no longer matches the logs. Outputs are cleared when a log row, any_override or day1_override_baseline changes.',
   'note': 'Message warns when decisions where the owner stepped in (Seat decided, then I changed it; I decided) outnumber logged overrides, and when no overrides are logged.'},
  {'spec_id': 'B3L5', 'id': 'official_timestamp', 'inputs': ['card_status', 'official_declaration', 'seat_result'], 'outputs': ['official_timestamp'],
   'trigger': 'on change of card_status or official_declaration, and after Calculate',
   'formula': "official_timestamp = today's date (en-GB, for example 4 December 2026) when card_status starts 'Official', official_declaration is ticked and seat_result = 'Seat decided without me'; otherwise empty",
   'guards': None, 'stale_check': "Blocking: Official needs seat_result 'Seat decided without me' and the declaration; Adjusted needs adjusted_change.", 'note': None}],
}
out = []
for sid, (orig, local, scope) in SRC.items():
    html2spec.AUX_IDS.clear(); html2spec.AUX_IDS.update(AUX.get(sid, {}))
    e = convert(SRC_DIR + orig, None, sid, orig, scope)
    if sid in CALCS: e['calculations'] = CALCS[sid]
    e['source_sha256'] = hashlib.sha256(open(SRC_DIR + orig, 'rb').read().replace(b'\r\n', b'\n')).hexdigest()  # LF, as git stores it
    out.append(e)
doc = {
  'spec_version': 'derived-1',
  'generated_at': '2026-12-04',
  'generated_from': "Bonus 3 - Authority Seat Blueprint (five HTML worksheets the client added to the Hackathon Drive folder on 4 December 2026)",
  'derived_by': 'Not the client\'s file. Read mechanically from each worksheet\'s own FIELDS data and JavaScript, in the same shape as the worksheets in freedom_sequence_worksheet_spec.json (Deliverable 1). The same reader reproduces the client\'s Deliverable 1 entries for D2V4, B2L2, B2L3, B2L5, B2_D2V3 and D1V3 field for field (fields, columns, flags, row limits, blocking rules, custom flag messages and custom_logic_source); the only differences are prose the HTML does not hold (row ID wording, calculation ids, and messages the code builds at run time). Calculation formulas for B3L1 and B3L5 were written by hand from the code. custom_flags categories are left empty: they are the client\'s own labels. Replace this file with the client\'s own Deliverable 1 update when it arrives.',
  'scope': '5 worksheets: Bonus 3 lessons 1 to 5 (lesson 4 is B3_D2V4, which exports as D2V4 like B1_D2V2 and B2_D2V3). Mission 5 scope is proposed from the Master Worksheet List and is not confirmed by the client.',
  'worksheets': out,
}
json.dump(doc, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for e in out:
    print(e['spec_id'], e['export_worksheet_id'], 'fields', len(e['fields']), 'flags', [f['key'] for f in e['custom_flags']], 'calcs', [c['id'] for c in e['calculations']], 'custom msgs', len(e['blocking_rules']['custom_messages']), 'collision', e['id_collision'])
