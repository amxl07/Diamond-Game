"""Checks crosswalk_M9.json against the client's files (10-method-missions-6-9.md, step 1).

Run: python3 spec/hackathon/derived/M9/check_crosswalk_M9.py

- every field of his Mission 9 records is mapped to a worksheet field or marked with one of his status words;
- every worksheet target exists in the derived Bonus 4 to 6 spec;
- nothing HK-69 drops is mapped (in Mission 9 it drops only M9-N's scorecard check), and his own drop (M9-D lock_signature)
  is marked DROPPED;
- every field his money_fields list names for Mission 9 (M9-D starting_value) is private.
Worksheet targets are read from the derived Bonus 4 to 6 spec and, for D3V5 (Diamond Interest), the flagship spec.
Reads JSON only; runs nothing from spec/hackathon/source/client-scripts/.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
load = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf-8'))
CW = load('spec', 'hackathon', 'derived', 'M9', 'crosswalk_M9.json')
DICT = load('spec', 'hackathon', 'source', 'mission_records_field_dictionary_M5-M9.json')
RULES = load('spec', 'hackathon', 'source', 'app_rules_M5-M9.json')
WS = load('spec', 'hackathon', 'derived', 'bonus4_6_worksheet_spec.derived.json')
FLAGSHIP = load('spec', 'hackathon', 'source', 'freedom_sequence_worksheet_spec.json')
STATUS = set(CW['status_codes'])
HK69_FIELDS = set()

errors = []
worksheets = {w['spec_id']: w for w in WS['worksheets'] + [x for x in FLAGSHIP['worksheets'] if x['spec_id'] == 'D3V5']}


def target_exists(t):
    ws, _, path = t.partition(':')
    w = worksheets.get(ws)
    if not w:
        return False
    name, _, col = path.partition('.')
    f = next((x for x in w['fields'] if x['name'] == name), None)
    return bool(f) and (not col or any(c['name'] == col for c in f.get('columns', [])))


his = {r['record']: r for r in DICT['records'] if r['mission'] == 'M9'}
mapped = {r['record']: r for r in CW['records']}
for rid, r in his.items():
    m = mapped.get(rid)
    if not m:
        errors.append(f'{rid}: not in the crosswalk')
        continue
    entries = {f['mission_field']: f for f in m['fields']}
    for f in r['fields']:
        key, e = f"{rid}.{f['name']}", entries.get(f['name'])
        if not e:
            errors.append(f'{key}: not mapped or marked')
        elif e['status'] not in STATUS:
            errors.append(f"{key}: status {e['status']} is not one of his words")
        elif (key in HK69_FIELDS or f.get('status') == 'dropped') and (e['status'] != 'DROPPED' or e['worksheet_targets']):
            errors.append(f'{key}: dropped (HK-69 or his own), so it is marked DROPPED and mapped to nothing')
        elif e['status'] == 'DROPPED' and key not in HK69_FIELDS and f.get('status') != 'dropped':
            errors.append(f'{key}: marked DROPPED, but neither HK-69 nor he drops it')
        elif e['status'] != 'DROPPED' and not e['worksheet_targets'] and not e.get('label'):
            errors.append(f'{key}: no worksheet field, so it needs a label')
    for name in set(entries) - {f['name'] for f in r['fields']}:
        errors.append(f'{rid}.{name}: in the crosswalk but not in his records')
    for e in m['fields']:
        for t in e['worksheet_targets']:
            if not target_exists(t):
                errors.append(f"{rid}.{e['mission_field']}: target {t} does not exist")

# His money fields for Mission 9 ("M9-D starting_value") are private.
for mf in RULES['money_fields']:
    rid, _, rest = mf['field'].partition(' ')
    if rid not in his:
        continue
    fields = his[rid]['fields']
    for phrase in [p.strip() for p in rest.split('(')[0].split(',') if p.strip()]:
        word = phrase.replace(' ', '_')
        exact = [f for f in fields if f['name'] == word]  # a field's own name wins over a prefix
        hit = [f for f in fields if f.get('private_money')] if word == 'amounts' else exact or \
            [f for f in fields if f['name'].startswith(word) or f['name'].startswith(word.rstrip('s'))]
        if not hit:
            errors.append(f'{rid} "{phrase}": names no field of his record')
        for f in hit:
            e = next((x for x in mapped[rid]['fields'] if x['mission_field'] == f['name']), {})
            if f.get('status') != 'dropped' and not (f.get('private_money') or e.get('private')):
                errors.append(f"{rid}.{f['name']}: a money field, so it must be private (V14)")

for a in CW['app_fields']:
    if a['record'] not in his or not a.get('rule'):
        errors.append(f"app field {a['record']}.{a['name']}: needs a Mission 9 record and the rule that needs it")

if errors:
    print('\n'.join(errors))
    sys.exit(1)
n = sum(len(r['fields']) for r in CW['records'])
print(f"crosswalk_M9.json: {n} fields in {len(his)} records, all mapped or marked; targets exist; HK-69 respected; money private.")
