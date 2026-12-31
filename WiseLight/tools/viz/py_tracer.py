"""Record a line-by-line trace of one Python program for the WiseLight visualizer.

Usage: python py_tracer.py <code.py> <out.json> [stdin.txt]
Runs in the current directory. Output: {"ok":bool,"steps":[...],"truncated":bool,"total":int}
A step is {"l": line, "f": [stack of function names], "v": {name: repr}, "g": {name: repr} or absent,
"o": output printed by this step, "r": return value repr (optional), "e": error text (optional)}.
"v" holds the local variables of the running function (module level: the program's variables).
"""
import sys, io, json, types, builtins

MAX_STEPS, HARD_LIMIT, MAX_REPR = 120, 4000, 80
src_path, out_path = sys.argv[1], sys.argv[2]
code_text = open(src_path, encoding='utf-8').read()
if len(sys.argv) > 3:
    sys.stdin = io.StringIO(open(sys.argv[3], encoding='utf-8').read())
FNAME = '<wiselight>'
buf = io.StringIO()
real_stdout = sys.stdout
steps, total = [], 0
pending = None          # (frame, step dict) waiting for its "after" state
last_len = 0


def short(v):
    try:
        if isinstance(v, types.ModuleType): return None
        if isinstance(v, (types.FunctionType, types.BuiltinFunctionType, types.MethodType)): return 'function'
        if isinstance(v, type): return 'class'
        r = repr(v)
    except Exception as e:
        r = '<unprintable: %s>' % type(e).__name__
    r = ' '.join(r.split())
    return r if len(r) <= MAX_REPR else r[:MAX_REPR - 1] + '…'


def snapshot(d):
    out = {}
    for k, v in list(d.items()):
        if k.startswith('__') or k in ('_wl',): continue
        s = short(v)
        if s is not None: out[k] = s
    return out


def stack_of(frame):
    names = []
    while frame is not None:
        if frame.f_code.co_filename == FNAME:
            n = frame.f_code.co_name
            names.append('main program' if n == '<module>' else n + '()')
        frame = frame.f_back
    return names[::-1]


def finalize(extra=None):
    global pending, last_len
    if pending is None: return
    frame, st = pending
    st['v'] = snapshot(frame.f_locals)
    if frame.f_code.co_name != '<module>':
        st['g'] = snapshot(frame.f_globals)
    text = buf.getvalue(); st['o'] = text[last_len:]; last_len = len(text)
    if extra: st.update(extra)
    if len(steps) < MAX_STEPS: steps.append(st)
    pending = None


class TooLong(Exception): pass


def tracer(frame, event, arg):
    global pending, total
    if frame.f_code.co_filename != FNAME: return None
    if event == 'line':
        finalize()
        total += 1
        if total > HARD_LIMIT: raise TooLong()
        pending = (frame, {'l': frame.f_lineno, 'f': stack_of(frame)})
    elif event == 'return' and frame.f_code.co_name != '<module>':
        if pending is not None and pending[0] is frame:
            # close the step now, before the caller stores the result
            finalize({'r': short(arg)} if arg is not None else None)
            back = frame.f_back
            if back is not None and back.f_code.co_filename == FNAME:
                # one extra step: the calling line finishes (for example, stores the returned value)
                pending = (back, {'l': back.f_lineno, 'f': stack_of(back), 'b': frame.f_code.co_name + '()'})
    return tracer


result = {'ok': True}
env = {'__name__': '__main__', '__builtins__': builtins}
sys.stdout = buf
try:
    compiled = compile(code_text, FNAME, 'exec')
    sys.settrace(tracer)
    try:
        exec(compiled, env)
    finally:
        sys.settrace(None)
    finalize()
except TooLong:
    sys.settrace(None); result = {'ok': False, 'why': 'too many steps'}
except SystemExit:
    sys.settrace(None); finalize()
except BaseException as e:   # the program itself failed: keep the trace and show the error
    sys.settrace(None)
    finalize({'e': '%s: %s' % (type(e).__name__, e)})
    result['error'] = '%s: %s' % (type(e).__name__, e)
    if not steps: result = {'ok': False, 'why': result['error']}
sys.stdout = real_stdout
result.update({'steps': steps, 'total': total, 'truncated': total > len(steps), 'out': buf.getvalue()[:20000]})
json.dump(result, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False)
