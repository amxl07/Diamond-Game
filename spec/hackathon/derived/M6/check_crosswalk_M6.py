"""Checks crosswalk_M6.json against the client's files (10-method-missions-6-9.md, step 1).

Run: python3 spec/hackathon/derived/M6/check_crosswalk_M6.py

- every field of his Mission 6 records is mapped to a worksheet field or marked with one of his status words;
- every worksheet target exists in the derived Bonus 4 to 6 spec;
- nothing HK-69 drops is mapped (record M6-B is marked DROPPED, with no fields);
- every field his money_fields list names for Mission 6 is private.
Reads JSON only; runs nothing from spec/hackathon/source/client-scripts/.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
load = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf-8'))
CW = load('spec', 'hackathon', 'derived', 'M6', 'crosswalk_M6.json')
DICT = load('spec', 'hackathon', 'source', 'mission_records_field_dictionary_M5-M9.json')
RULES = load('spec', 'hackathon', 'source', 'app_rules_M5-M9.json')
WS = load('spec', 'hackathon', 'derived', 'bonus4_6_worksheet_spec.derived.json')
STATUS = set(CW['status_codes'])
HK69_RECORDS = {'M6-B'}

errors = []
worksheets = {w['spec_id']: w for w in WS['worksheets']}


def target_exists(t):
    ws, _, path = t.partition(':')
    w = worksheets.get(ws)
    if not w:
        return False
    name, _, col = path.partition('.')
    f = next((x for x in w['fields'] if x['name'] == name), None)
    return bool(f) and (not col or any(c['name'] == col for c in f.get('columns', [])))


his = {r['record']: r for r in DICT['records'] if r['mission'] == 'M6'}
mapped = {r['record']: r for r in CW['records']}
for rid, r in his.items():
    m = mapped.get(rid)
    if rid in HK69_RECORDS:
        if not m or m.get('status') != 'DROPPED' or m['fields']:
            errors.append(f'{rid}: HK-69 drops it, so it is marked DROPPED with no fields')
        continue
    if not m:
        errors.append(f'{rid}: not in the crosswalk')
        continue
    entries = {f['mission_field']: f for f in m['fields']}
    for f in r['fields']:
        e = entries.get(f['name'])
        if not e:
            errors.append(f"{rid}.{f['name']}: not mapped or marked")
        elif e['status'] not in STATUS:
            errors.append(f"{rid}.{f['name']}: status {e['status']} is not one of his words")
        elif not e['worksheet_targets'] and not e.get('label'):
            errors.append(f"{rid}.{f['name']}: no worksheet field, so it needs a label")
    for name in set(entries) - {f['name'] for f in r['fields']}:
        errors.append(f'{rid}.{name}: in the crosswalk but not in his records')
    for e in m['fields']:
        for t in e['worksheet_targets']:
            if not target_exists(t):
                errors.append(f"{rid}.{e['mission_field']}: target {t} does not exist")

# His money fields for Mission 6 ("M6-F rupees (and estimate flag)") are private.
for mf in RULES['money_fields']:
    rid, _, rest = mf['field'].partition(' ')
    if rid not in his or rid in HK69_RECORDS:
        continue
    for name in re.findall(r'[a-z_]+', rest.split('(')[0]):
        f = next((x for x in his[rid]['fields'] if x['name'] == name), None)
        e = next((x for x in mapped[rid]['fields'] if x['mission_field'] == name), {})
        if not f or not (f.get('private_money') or e.get('private')):
            errors.append(f'{rid}.{name}: a money field, so it must be private (V14)')

for a in CW['app_fields']:
    if a['record'] not in his or not a.get('rule'):
        errors.append(f"app field {a['record']}.{a['name']}: needs a Mission 6 record and the rule that needs it")

if errors:
    print('\n'.join(errors))
    sys.exit(1)
print(f"crosswalk_M6.json: {sum(len(r['fields']) for r in CW['records'])} fields in {len(his) - len(HK69_RECORDS)} records, all mapped or marked; targets exist; HK-69 respected; money private.")
