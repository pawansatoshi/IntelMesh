"""Generate an unsigned, blinded review packet locally. Never certify a reviewer."""
import argparse
import hashlib
import json
import secrets
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'tests'))
from splits import split
from named_reports import split as named


def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def build(corpus="flags"):
    packet, key = [], {}
    for row in {'flags':split,'named':named}[corpus]()['test']:
        options = [row['chosen'], row['rejected']]
        secrets.SystemRandom().shuffle(options)
        item = dict(prompt=row['prompt'], A=options[0], B=options[1])
        token = digest(item)
        key[token] = dict(correct='AB'[options.index(row['chosen'])], source=row['provenance'],
                          reference=row['truth'], row_hash=digest(row))
        packet.append(dict(item, id=token, preference=None, reason=None))
    secrets.SystemRandom().shuffle(packet)
    return packet, key


def compare(packet, key):
    seen, agreement, dispute, abstain = set(), 0, 0, 0
    for row in packet:
        token = row['id']
        if token in seen or token not in key or token != digest({k:row[k] for k in ('prompt','A','B')}):
            raise ValueError('Changed, unknown or repeated question')
        seen.add(token)
        vote = row['preference']
        if vote not in ('A','B','abstain') or not isinstance(row['reason'],str) or not row['reason'].strip():
            raise ValueError('Supply A, B or abstain and a rationale on every row')
        if vote=='abstain':
            abstain+=1
        elif vote==key[token]['correct']:
            agreement+=1
        else:
            dispute+=1
    if not seen or seen!=set(key):
        raise ValueError('Incomplete packet')
    return dict(agreement=agreement, dispute=dispute, abstain=abstain,
                reviewer_identity_verified=False, admission_verified=False)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('--corpus',choices=['flags','named'],default='flags')
    parser.add_argument('--compare',action='store_true')
    args=parser.parse_args()
    folder=args.folder.resolve()
    if not folder.is_relative_to(ROOT/'private'):
        parser.error('Use a new folder under private/')
    files=[folder/'packet.json',folder/'key.json']
    if args.compare:
        print(json.dumps(compare(*(json.loads(path.read_text()) for path in files))))
    else:
        folder.mkdir(mode=0o700,parents=True,exist_ok=False)
        for path, data in zip(files,build(args.corpus)):
            with path.open('x') as output:
                json.dump(data,output,indent=2)
        print('Prepared',len(data),'unreviewed public synthetic exercises')
