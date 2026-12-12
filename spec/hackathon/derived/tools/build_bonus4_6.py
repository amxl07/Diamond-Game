# Rebuilds spec/hackathon/derived/bonus4_6_worksheet_spec.derived.json from the client's Bonus 4, 5 and 6 HTML files.
#   python3 spec/hackathon/derived/tools/build_bonus4_6.py
# Run it again whenever the client sends a revised worksheet, then run npm run hk:import.
# Calculation formulas are left for Phase 8a to write from each worksheet's code (custom_logic_source, CALC.<id>),
# as was done by hand for Bonus 3.
import json, sys, hashlib
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import html2spec
from html2spec import convert
HERE = __file__.rsplit('/', 1)[0]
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
out = []
for sid, (path, scope) in SRC.items():
    html2spec.AUX_IDS.clear()
    e = convert(SRC_DIR + path, None, sid, path.split('/')[-1], scope)
    e['source_sha256'] = hashlib.sha256(open(SRC_DIR + path, 'rb').read()).hexdigest()
    out.append(e)
doc = {
  'spec_version': 'derived-1',
  'generated_at': '2026-12-12',
  'generated_from': 'Bonus 4 - Profit Truth Formula, Bonus 5 - Operating Rhythm Blueprint and Bonus 6 - Governed Growth Launchpad: fifteen HTML worksheets the client added to the Hackathon Drive folder between 5 and 7 December 2026.',
  'derived_by': "Not the client's file. Read mechanically from each worksheet's own FIELDS data and JavaScript by the same reader as Bonus 3 (html2spec.py), which now also keeps the engine's new 'info' blocks (guidance text) under info_blocks. Calculation formulas are null: Phase 8a writes them from custom_logic_source. Replace this file with the client's own Deliverable 1 update when it arrives.",
  'scope': '15 worksheets. Mission scope follows the Master Worksheet List and the client\'s app_rules_M5-M9.json (8 December 2026). B4_D3V1, B5_D3V2 and B6_D3V3 export as D3V1, D3V2 and D3V3, the same IDs as the flagship Day 3 worksheets in Deliverable 1: tell them apart by level, as with B3_D2V4.',
  'worksheets': out,
}
json.dump(doc, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for e in out:
    print(e['spec_id'], e['export_worksheet_id'], 'fields', len(e['fields']), 'info', len(e.get('info_blocks', [])), 'flags', len(e['custom_flags']), 'calcs', [c['id'] for c in e['calculations']], 'collision', e['id_collision'])
