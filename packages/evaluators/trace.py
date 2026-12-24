"""Strict offline comparison of structured CI evidence. No model or network."""
import json
import re


def distinct(pairs):
    result = {}
    for k,v in pairs:
        if k in result:
            raise ValueError("duplicate key")
        result[k] = v
    return result


def parse(text):
    if not isinstance(text,str) or len(text)>8192:
        raise ValueError("missing or oversized record")
    record=json.loads(text,object_pairs_hook=distinct)
    if type(record) is not dict:
        raise ValueError("expected object")
    return record


def decide(reference):
    evidence=parse(reference)
    if set(evidence)!={'before','after'}:
        raise ValueError("incomplete comparison")
    previous,current=evidence['before'],evidence['after']
    if not all(type(x) is dict for x in (previous,current)) or not previous or previous.keys()!=current.keys():
        raise ValueError("missing or changed checks")
    for group in (previous,current):
        for k,v in group.items():
            if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_.-]{0,59}',k) or v not in ('pass','fail'):
                raise ValueError("ambiguous evidence")
    failed=sorted(k for k in current if previous[k]=='pass' and current[k]=='fail')
    return dict(regression_found=bool(failed),verdict='fail' if failed else 'pass',failing_tests=failed)


def rank(reference,options):
    """Return a zero-based answer index, or abstain when unsupported or ambiguous."""
    try:
        expected=decide(reference)
        if not isinstance(options,(tuple,list)) or len(options)!=2:
            return None
        matches=[]
        for i,text in enumerate(options):
            answer=parse(text)
            names=answer.get('failing_tests')
            if (set(answer)!=set(expected) or type(answer.get('regression_found')) is not bool
                or answer['verdict'] not in ('pass','fail') or type(names) is not list
                or not all(type(n) is str for n in names) or len(names)!=len(set(names))):
                return None
            if dict(answer,failing_tests=sorted(names))==expected:
                matches.append(i)
        return matches[0] if len(matches)==1 else None
    except (TypeError,ValueError,RecursionError):
        return None


if __name__=='__main__':
    # One local record on stdin. Reject extra inputs so the answer key cannot leak.
    import sys
    try:
        raw=sys.stdin.buffer.read(24577)
        if len(raw)>24576:
            raise ValueError('too large')
        request=json.loads(raw.decode('utf8'),object_pairs_hook=distinct)
        if type(request) is not dict or set(request)!={'reference','options'}:
            raise ValueError('missing fields')
        decision=rank(json.dumps(request['reference']),[json.dumps(x) for x in request['options']])
    except (ValueError,RecursionError,TypeError):
        decision=None
    print(json.dumps(dict(status='abstain' if decision is None else 'selected',index=decision)))
