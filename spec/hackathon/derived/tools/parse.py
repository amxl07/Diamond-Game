import json, re, sys
def js_block(s, start):
    """Match the bracket at s[start] in JavaScript source, skipping strings, comments and regex literals."""
    depth = 0; i = start; n = len(s); prev = '('
    while i < n:
        c = s[i]
        if c in '"\'`':
            q = c; i += 1
            while i < n and s[i] != q:
                i += 2 if s[i] == '\\' else 1
            prev = 'a'; i += 1; continue
        if c == '/' and i + 1 < n and s[i+1] == '/':
            j = s.find('\n', i); i = n if j < 0 else j; continue
        if c == '/' and i + 1 < n and s[i+1] == '*':
            j = s.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c == '/':
            before = s[:i].rstrip()
            is_re = (not before) or before[-1] in '(,=:[!&|?{};+-*%<>~^' or re.search(r'\b(return|typeof|case|in|of)$', before)
            if is_re:
                i += 1; cls = False
                while i < n:
                    d = s[i]
                    if d == '\\': i += 2; continue
                    if d == '[': cls = True
                    elif d == ']': cls = False
                    elif d == '/' and not cls: break
                    i += 1
                i += 1
                while i < n and s[i].isalpha(): i += 1
                prev = 'a'; continue
        if c in '([{': depth += 1
        elif c in ')]}':
            depth -= 1
            if depth == 0: return s[start:i+1], i+1
        if not c.isspace(): prev = c
        i += 1
    raise ValueError('unbalanced')
def js_obj(s, start):
    # return the JSON literal starting at s[start] ('[' or '{') using bracket matching aware of strings
    depth=0; i=start; instr=None; esc=False
    while i < len(s):
        c=s[i]
        if instr:
            if esc: esc=False
            elif c=='\\': esc=True
            elif c==instr: instr=None
        else:
            if c in '"\'': instr=c
            elif c in '[{': depth+=1
            elif c in ']}':
                depth-=1
                if depth==0: return s[start:i+1], i+1
        i+=1
    raise ValueError('unbalanced')
def parse(path):
    s=open(path,encoding='utf-8').read()
    sc=re.search(r'<script>(.*?)</script>',s,re.S).group(1)
    out={}
    for name in ['META','FIELDS']:
        m=re.search(r'var '+name+r'=',sc)
        lit,_=js_obj(sc,m.end())
        out[name]=json.loads(lit)
    # custom code: everything after the engine; find XFLAG / EXTRA / CALC extras
    out['script']=sc
    out['title']=re.search(r'<title>(.*?)</title>',s,re.S).group(1)
    return out
if __name__=='__main__':
    for p in sys.argv[1:]:
        o=parse(p); print('==',p,o['title']); print(json.dumps(o['META'],ensure_ascii=False)[:600]); print('fields',len(o['FIELDS']))
