"""Turn a Freedom Sequence worksheet (HTML built by the client's mk.py) into an entry shaped like the
worksheets in the client's Deliverable 1 (freedom_sequence_worksheet_spec.json).

The field part is mechanical: every key comes from the worksheet's own FIELDS data. It is checked against the
client's Deliverable 1 for worksheets that exist in both (see validate.py). Calculations and custom flags are
read from the worksheet's own JavaScript; their prose (formula, categories) is not in the HTML and is left for
the client's own spec.
"""
import json, re, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from parse import parse, js_obj, js_block


AUX_IDS = {}  # row ID patterns read from each worksheet's fillIds(), set in convert
KIND = {'ro': 'readonly_text', 'ta': 'long_text', 'tx': 'short_text', 'sel': 'select', 'num': 'number',
        'cb': 'checkbox', 'rows': 'row_table', 'calc': 'calculate_button', 'info': 'info'}
SHORT_NOTE = 'Single-line field (built as a one-row auto-growing text box).'


def data_type(f):
    t = f.get('t', 'tx')
    if t == 'num':
        return 'integer' if f.get('int') else 'number'
    return {'ro': 'string', 'ta': 'string', 'tx': 'string', 'sel': 'enum', 'cb': 'boolean', 'rows': 'table',
            'calc': 'none', 'info': 'none'}[t]


XKEYS = set()  # the custom flag keys the worksheet's own code defines (set per worksheet in convert)


def flags_of(f):
    if not f.get('pub'):
        return []
    out = ['money_figure', 'private_name']
    if not f.get('nov'):
        out.append('verdict_word')
    if f.get('xf') and f['xf'] in XKEYS:  # a key the code does not define never fires
        out.append('custom:' + f['xf'])
    return out


def field_entry(f, order, section):
    t = f.get('t', 'tx')
    e = {'order': order, 'section': section, 'name': f['n'], 'label': f['l'], 'kind': KIND[t], 'data_type': data_type(f)}
    if t == 'tx':
        e['note_ui'] = SHORT_NOTE
    e['required'] = bool(f.get('req'))
    e['private'] = bool(f.get('priv'))
    e['read_only'] = t == 'ro' or bool(f.get('rdonly'))
    if t == 'ro':
        e['fixed_value'] = f.get('v')
        e['in_json_export'] = bool(f.get('exp'))
    if f.get('rdonly'):
        e['auto_fill'] = 'calculated'
    if t == 'calc':
        e['button_label'] = f.get('btn')
        e['calc_ref'] = f.get('calc')
    if t == 'num':
        e['integer'] = bool(f.get('int'))
        e['min'] = f.get('min')
        e['max'] = f.get('max')
        e['text_input'] = bool(f.get('txt'))
        if f.get('suf'):
            e['suffix'] = f['suf']
    if t == 'sel':
        e['choices'] = f.get('o')
    if t == 'cb' and f.get('stmt'):
        e['statement'] = f['stmt']
    e['rule_text'] = f.get('r', '')
    e['scan_for_flags'] = bool(f.get('pub'))
    e['skip_verdict'] = bool(f.get('nov'))
    e['names_source'] = bool(f.get('pn'))
    e['flags'] = flags_of(f)
    if t == 'rows':
        e['row_limits'] = {'min': f.get('min'), 'max': f.get('max'), 'item_label': f.get('item'), 'add_button': f.get('add')}
        e['columns'] = [col_entry(c) for c in f['cols']]
    return e


def col_entry(c):
    t = c.get('t', 'tx')
    e = {'name': c['n'], 'label': c['l'], 'kind': KIND[t]}
    if t == 'sel':
        e['choices'] = c.get('o')
    e['required'] = bool(c.get('req'))
    e['read_only'] = bool(c.get('rdonly'))
    if c.get('aux'):
        e['auto_fill'] = AUX_IDS.get(c['n'], 'a row ID, filled in by the worksheet')
        e['aux_id_column'] = True
    e['scan_for_flags'] = bool(c.get('pub'))
    e['skip_verdict'] = bool(c.get('nov'))
    e['names_source'] = bool(c.get('pn'))
    e['flags'] = flags_of(c)
    return e


# The last statement of the worksheet engine in the client's mk.py (Pass 2). A worksheet's own code follows it.
ENGINE_TAIL = '$("rs").onclick=function(){setTimeout(function(){'
ENGINE_TAIL_END = 'growAll();runFlags();$("summary").textContent="";$("status").textContent=""},0)};'


def custom_code(script, engine=None):
    m = re.search(r'var FIELDS=', script)
    _, end = js_obj(script, m.end())
    rest = script[end + 2:]
    if engine and rest.startswith(engine):
        return rest[len(engine):]
    i = rest.find(ENGINE_TAIL)
    j = rest.find(ENGINE_TAIL_END, i) if i >= 0 else -1
    if j < 0:
        raise ValueError('cannot find the end of the worksheet engine')
    return rest[j + len(ENGINE_TAIL_END) + 1:]


def js_strings(code):
    """String literals in order (double-quoted), unescaped enough for messages."""
    return [json.loads('"' + s + '"') for s in re.findall(r'"((?:[^"\\]|\\.)*)"', code)]


def flag_blocks(code):
    """The objects that define the worksheet's custom flags: window.XFLAG={...}, or (Bonus 4 to 6) a var XF0={...}
    merged in by window.XFLAG=Object.assign({},XF0,{...}). Later definitions of a key extend the earlier ones."""
    out = []
    for pat in (r'var XF0=\{', r'window\.XFLAG=\{', r'window\.XFLAG=Object\.assign\(\{\},XF0,\{'):
        for m in re.finditer(pat, code):
            out.append(js_block(code, m.end() - 1)[0])
    return out


def custom_flags(code, fields):
    msgs_of, order = {}, []
    KEY = r'(?:^|[{,\n])\s*([A-Za-z_]\w*)\s*:\s*(function|[A-Za-z_]\w*\()'
    for block in flag_blocks(code):
        # keys at top level of the object: "key:function(", or "key:helper(...)" (B6_D3V3's dup("perf"))
        for km in re.finditer(KEY, block):
            key = km.group(1)
            start = km.end()
            nxt = re.search(KEY, block[start:])
            body = block[start: start + nxt.start()] if nxt else block[start:]
            if km.group(2) != 'function':  # a call: the messages are in the helper it calls
                h = re.search(r'function ' + re.escape(km.group(2)[:-1]) + r'\(', code)
                if h:
                    body += js_block(code, code.index('{', h.end()))[0]
            if key not in msgs_of:
                msgs_of[key] = []
                order.append(key)
            for s in js_strings(body):
                if len(s) > 12 and ' ' in s and s not in msgs_of[key]:
                    msgs_of[key].append(s)
    out = []
    for key in order:
        msgs = msgs_of[key]
        attached = []
        for f in fields:
            if f.get('xf') == key and f.get('pub'):
                attached.append(f['n'])
            for c in f.get('cols', []):
                if c.get('xf') == key and c.get('pub'):
                    attached.append(c['n'])
        out.append({'key': key, 'categories': [], 'messages': msgs, 'attached_to': attached})
    return out


def calculations(spec_id, code, fields):
    out = []
    for f in fields:
        if f.get('t') != 'calc':
            continue
        outs = [g['n'] for g in fields if g.get('rdonly') and g.get('t') in ('tx', 'num')]
        out.append({'spec_id': spec_id, 'id': f.get('calc'), 'outputs': outs, 'trigger': 'button: ' + (f.get('btn') or ''),
                    'inputs': [], 'formula': None, 'guards': None, 'stale_check': None,
                    'note': 'Derived from the worksheet HTML: formula, inputs and guards are in custom_logic_source (CALC.' + str(f.get('calc')) + ').'})
    return out


def blocking(fields, code):
    req, rows, nums = [], [], []
    for f in fields:
        t = f.get('t', 'tx')
        if t in ('sec', 'calc', 'info', 'ro'):
            continue
        if t == 'rows':
            rows.append({'name': f['n'], 'min_complete_rows': f.get('min') or 1, 'max_rows': f.get('max'),
                         'required_columns': [c['n'] for c in f['cols'] if c.get('req')]})
        elif f.get('req'):
            req.append(f['n'])
        if t == 'num':
            nums.append({'name': f['n'], 'integer': bool(f.get('int')), 'min': f.get('min'), 'max': f.get('max')})
    extra = ''
    m = re.search(r'window\.EXTRA=function', code)
    if m:
        extra = code[m.start():]
    msgs = []
    for s in re.findall(r'bad\.push\("((?:[^"\\]|\\.)*)"\)', extra):
        s = json.loads('"' + s + '"')
        if s not in msgs:
            msgs.append(s)
    return {'required_fields': req, 'row_tables': rows, 'number_ranges': nums, 'custom_messages': sorted(msgs)}


def instructions(html):
    m = re.search(r'<div class="rules">(.*?)</div>', html, re.S)
    if not m:
        return ''
    t = m.group(1)
    t = re.sub(r'<li>', '\n', t)
    t = re.sub(r'</p>\s*<p>', '\n', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'[ \t]+', ' ', t)
    return '\n'.join(x.strip() for x in t.split('\n') if x.strip())


def convert(path, engine, spec_id, source_file, mission_scope):
    o = parse(path)
    html = open(path, encoding='utf-8').read()
    meta, fields = o['META'], o['FIELDS']
    code = custom_code(o['script'], engine)
    XKEYS.clear(); XKEYS.update(f['key'] for f in custom_flags(code, fields))
    entries, order, section, infos, last = [], 0, None, [], None
    for f in fields:
        if f.get('t') == 'sec':
            section = f['l']
            continue
        if f.get('t') == 'info':  # guidance text, not an answer (new in the Bonus 4 to 6 engine)
            # 'after': the field it follows (null: the top of its section), so a screen shows it where it sits
            infos.append({'section': section, 'label': f.get('l'), 'text': f.get('v'), 'after': last if last and entries[-1]['section'] == section else None})
            continue
        last = f['n']
        order += 1
        entries.append(field_entry(f, order, section))
    out = {
        'spec_id': spec_id,
        'export_worksheet_id': meta['id'],
        'title': meta['title'],
        'level': meta['level'],
        'source_file': source_file,
        'mission_scope': mission_scope,
        'approved': None,
        'privacy_label': meta.get('conf') or 'Confidential: owner and coach only',
        'id_collision': spec_id != meta['id'],
        'instructions': instructions(html),
        'fields': entries,
        'calculations': calculations(spec_id, code, fields),
        'custom_flags': custom_flags(code, fields),
        'blocking_rules': blocking(fields, code),
        'custom_logic_source': code,
    }
    if infos: out['info_blocks'] = infos  # only the Bonus 4 to 6 engine has them
    return out
