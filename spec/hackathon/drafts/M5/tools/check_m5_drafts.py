# Checks the Mission 5 draft specs: every worksheet target resolves, every type is readable by import-spec,
# every coach check cites a real field, every Bonus 3 field is carried or listed as worksheet-only, and no rule ID
# collides with Missions 1 to 4.   python3 spec/hackathon/drafts/M5/tools/check_m5_drafts.py
import json, re, sys
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '../../../../..'))
OUT = os.path.join(HERE, '..')
SRC = os.path.join(ROOT, 'spec/hackathon/source/')
X = json.load(open(OUT + '/mission_worksheet_crosswalk_M5.draft.json'))
C = json.load(open(OUT + '/coach_confirmation_record_M5.draft.json'))
R = json.load(open(OUT + '/app_rules_M5.draft.json'))
B3 = json.load(open(os.path.join(ROOT, 'spec/hackathon/derived/bonus3_worksheet_spec.derived.json')))['worksheets']
D1 = json.load(open(SRC + 'freedom_sequence_worksheet_spec.json'))['worksheets']
W = {w['spec_id']: w for w in B3 + D1}
problems = []
def target(t):
    sid, path = t.split(':'); name, _, col = path.partition('.')
    f = next((x for x in W.get(sid, {}).get('fields', []) if x['name'] == name), None)
    if not f: return None
    if not col: return f
    return next((c for c in f.get('columns', []) if c['name'] == col), None)
def mtype(t):  # same logic as scripts/hackathon/import-spec.mjs missionType()
    base = re.sub(r'\bauto\b', '', t).strip()
    if re.match(r'^pass / (fix|flag)', base): return 'enum'
    for p in ['integer', 'text', 'multi-enum', 'enum', 'link']:
        if base.startswith(p): return p
    if base in ['boolean', 'date', 'datetime', 'list']: return base
    raise ValueError(t)
used = set()
for r in X['records']:
    for f in r['fields']:
        try: mtype(f['mission_type'])
        except ValueError: problems.append(f"{r['record']}.{f['mission_field']}: mission_type {f['mission_type']!r} not readable by import-spec")
        if f['status'] not in X['status_codes']: problems.append(f"{r['record']}.{f['mission_field']}: status {f['status']}")
        for t in f['worksheet_targets']:
            if not target(t): problems.append(f"{r['record']}.{f['mission_field']}: target {t} does not resolve")
            else: used.add(t)
        if f['status'] in ('GAP', 'APP_DERIVED') and not f.get('label_proposed') and not f['worksheet_targets']:
            problems.append(f"{r['record']}.{f['mission_field']}: no label for a field with no worksheet target")
fields = {(r['record'], f['mission_field']) for r in X['records'] for f in r['fields']}
names = {}
for r in X['records']:
    for f in r['fields']:
        if f['mission_field'] in names.setdefault(r['record'], set()): problems.append(f"{r['record']}.{f['mission_field']}: duplicate field")
        names[r['record']].add(f['mission_field'])
for c in C['records'][0]['checks']:
    for e in c['evidence']:
        rec, fld = e.split('.')
        if (rec, fld) not in fields: problems.append(f'M5-I.{c["name"]}: evidence {e} is not a crosswalk field')
# every B3 data field is either targeted or worksheet-only
wo = {(w['spec_id'], w['field']) for w in X['worksheet_only_fields']}
for sid in ['B3L1', 'B3L2', 'B3L3', 'B3_D2V4', 'B3L5']:
    for f in W[sid]['fields']:
        if f['kind'] in ('readonly_text', 'calculate_button'): continue
        key = f"{sid}:{f['name']}"
        if f['kind'] == 'row_table':
            for c in f['columns']:
                if f"{key}.{c['name']}" not in used: problems.append(f'{key}.{c["name"]}: not carried and not listed as worksheet-only')
        elif key not in used and (sid, f['name']) not in wo:
            problems.append(f'{key}: not carried and not listed as worksheet-only')
# rule ids
old = {r['id'] for r in json.load(open(SRC + 'app_rules_M1-M4.json'))['rules']}
ids = [r['id'] for r in R['rules']]
for i in ids:
    if i in old: problems.append(f'rule {i} collides with Missions 1 to 4')
if len(ids) != len(set(ids)): problems.append('duplicate rule ids')
for r in R['rules']:
    if r['status'] not in R['status_legend'] or r['enforcement'] not in R['enforcement_legend']: problems.append(f"rule {r['id']}: bad status or enforcement")
refs = {o['id'] for o in R['open_points']} | {'D5-2', ''}
for r in R['rules']:
    if r['decision_ref'] not in refs: problems.append(f"rule {r['id']}: decision_ref {r['decision_ref']}")
for r in X['records']:
    for f in r['fields']:
        if f.get('decision_ref') and f['decision_ref'] not in refs: problems.append(f"{r['record']}.{f['mission_field']}: decision_ref {f['decision_ref']}")
# rule ids cited in notes exist
cited = set(re.findall(r'\b([PLASFVUR]\d{1,2})\b', json.dumps([X, C, R], ensure_ascii=False)))
known = old | set(ids)
missing = sorted(c for c in cited if c not in known and not re.match(r'^(P[1-6])$', c))
print('cited rule ids not defined anywhere:', missing)
print('problems:', len(problems)); [print(' -', p) for p in problems]
