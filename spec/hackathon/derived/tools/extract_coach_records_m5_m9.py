#!/usr/bin/env python3
"""Rebuild the client's coach_confirmation_records_M5-M9.json from his script, without running it.

The client sent build_coach_records_m5_m9.py but not the JSON it writes. Every value in that script
is written out as a literal, so this tool reads the script's syntax tree and evaluates only literals,
dict(...) calls and his C(...) helper. It never imports or executes the script.

Two pieces of logic are copied here rather than read: the C(...) helper and the loop that builds each
record's "fields". Their syntax trees are compared with the client's first, so a changed script stops
this tool instead of being misread.

Usage: python3 -I extract_coach_records_m5_m9.py <client script> <field dictionary> <scorecard spec> <out json>
"""
import ast, json, sys

SCRIPT, FIELDS, SCORECARD, OUT = sys.argv[1:5]
tree = ast.parse(open(SCRIPT, encoding="utf-8").read())

EXPECTED_C = '''
def C(name, label, outcome, criterion, evidence, hint="", note="", active=True):
    return dict(name=name, label=label, outcome=("pass / fix" if outcome == PF else "pass / flag"), choices=outcome, criterion=criterion,
                evidence=evidence, app_hint=hint, note=note, active=active)
'''
EXPECTED_LOOP = '''
for r in REC:
    fields = list(COMMON[:3])
    for c in r["checks"]:
        fields.append(dict(name=c["name"], label=c["label"], kind="select", data_type="enum", required=c["active"], choices=c["choices"], rule_text=c["criterion"], role="coach", active=c["active"]))
    fields += COMMON[3:]
    r["fields"] = fields; r["field_count"] = len(fields); r["active_checks"] = sum(1 for c in r["checks"] if c["active"])
'''
same = lambda a, b: ast.dump(a, include_attributes=False) == ast.dump(b, include_attributes=False)
c_def = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "C"]
assert len(c_def) == 1 and same(c_def[0], ast.parse(EXPECTED_C).body[0]), "C(...) is not the helper this tool copies"
loops = [n for n in tree.body if isinstance(n, ast.For) and getattr(n.target, "id", "") == "r"]
assert len(loops) == 1 and same(loops[0], ast.parse(EXPECTED_LOOP).body[0]), "the fields loop is not the one this tool copies"

env = {}
def C(name, label, outcome, criterion, evidence, hint="", note="", active=True):
    return dict(name=name, label=label, outcome=("pass / fix" if outcome == env["PF"] else "pass / flag"), choices=outcome,
                criterion=criterion, evidence=evidence, app_hint=hint, note=note, active=active)

def ev(n):
    if isinstance(n, ast.Constant): return n.value
    if isinstance(n, ast.List): return [ev(x) for x in n.elts]
    if isinstance(n, ast.Tuple): return tuple(ev(x) for x in n.elts)
    if isinstance(n, ast.Dict): return {ev(k): ev(v) for k, v in zip(n.keys, n.values)}
    if isinstance(n, ast.Name) and n.id in env: return env[n.id]
    if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in ("dict", "C"):
        args = [ev(a) for a in n.args]; kw = {k.arg: ev(k.value) for k in n.keywords}
        return dict(*args, **kw) if n.func.id == "dict" else C(*args, **kw)
    raise ValueError(f"line {n.lineno}: not a literal this tool evaluates ({type(n).__name__})")

WANTED = {"PF", "PFL", "COMMON", "REC", "RULES", "OPEN", "spec"}
skipped = []
for n in tree.body:
    if isinstance(n, ast.Assign):
        names = [t.id for t in n.targets if isinstance(t, ast.Name)] or \
                [e.id for t in n.targets if isinstance(t, ast.Tuple) for e in t.elts]
        if not names or not set(names) <= WANTED: skipped.append(n.lineno); continue
        val = ev(n.value)
        if len(names) == 1: env[names[0]] = val
        else: env.update(zip(names, val))
    elif isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute) \
            and getattr(n.value.func.value, "id", "") == "REC" and n.value.func.attr == "append":
        env["REC"].append(ev(n.value.args[0]))
    elif isinstance(n, ast.For) and n is loops[0]:
        for r in env["REC"]:  # the client's loop, copied (checked above)
            fields = list(env["COMMON"][:3])
            for c in r["checks"]:
                fields.append(dict(name=c["name"], label=c["label"], kind="select", data_type="enum", required=c["active"],
                                   choices=c["choices"], rule_text=c["criterion"], role="coach", active=c["active"]))
            fields += env["COMMON"][3:]
            r["fields"] = fields; r["field_count"] = len(fields); r["active_checks"] = sum(1 for c in r["checks"] if c["active"])
    else:
        skipped.append(n.lineno)

spec = env["spec"]
# The same evidence check the client's script makes: every field a check points to must exist.
fd = json.load(open(FIELDS, encoding="utf-8"))
known = {r["record"]: {f["name"] for f in r["fields"]} for r in fd["records"]}
sc = json.load(open(SCORECARD, encoding="utf-8"))["records"][1]
known["SCORECARD"] = {f["name"] for f in sc["header_fields"] + sc["row_fields"]}
missing = [(r["record"], c["name"], e) for r in spec["records"] for c in r["checks"] for e in c["evidence"]
           if e.split(".", 1)[0] not in known or e.split(".", 1)[1] not in known[e.split(".", 1)[0]]]
assert not missing, f"unknown evidence refs: {missing}"

json.dump(spec, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({r["record"]: (len(r["checks"]), r["active_checks"], r["field_count"]) for r in spec["records"]},
      "| evidence refs checked:", sum(len(c["evidence"]) for r in spec["records"] for c in r["checks"]),
      "| script lines not evaluated:", skipped)
