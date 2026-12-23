"""Train one family adapter with the official kit, on a CPU with bfloat16 support.

    PYTHONPATH=. python train.py --base foundation/training-base --family ACADEMIC_SEARCH \
        --train train.jsonl --validation validation.jsonl --out runs/ACADEMIC_SEARCH

The kit supplies the data gate, model, input text, loss and epoch selection. The only change is
bfloat16 autocast in the forward pass. Reported accuracy must come from measure.py in float32 and
from the exported package in the official engine.
"""
import argparse
import json
from pathlib import Path

import torch
from float_runtime import train_adapter as kit

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
for name in ('base', 'family', 'train', 'validation', 'out'):
    p.add_argument('--' + name, required=True)
p.add_argument('--epochs', type=int, default=2)
p.add_argument('--lr', type=float, default=1e-4)
p.add_argument('--threads', type=int, default=0)
a = p.parse_args()
if a.threads:
    torch.set_num_threads(a.threads)

reward = kit._reward


FAST = any(x in Path('/proc/cpuinfo').read_text() for x in ('amx_bf16', 'avx512_bf16'))


def fast_reward(model, ids, mask):
    with torch.autocast('cpu', torch.bfloat16, enabled=FAST):
        return reward(model, ids, mask).float()


kit._reward = fast_reward
hp = kit.Hyperparams(batch_size=2, grad_accum=4, epochs=a.epochs, lr=a.lr, grad_checkpointing=False, eval_batch=8)
rows, held = kit.read_pairs_jsonl(a.train), kit.read_pairs_jsonl(a.validation)
gate = kit.gate_dataset(rows, hp)
print(kit.format_gate(gate), 'bfloat16' if FAST else 'float32', flush=True)
if not gate['ok']:
    raise SystemExit('The dataset gate failed')
out = Path(a.out)
out.mkdir(parents=True, exist_ok=True)
model, tok, seen = kit.train(a.base, rows, held, out / 'adapter', hp)
report = dict(family=a.family, foundation=kit.foundation_record(a.base), config=vars(hp), dataset=gate,
              validation=kit.evaluate(model, tok, held, hp, seen), torch=torch.__version__, bfloat16=FAST)
(out / 'result.json').write_text(json.dumps(report, indent=1))
print('DONE', json.dumps(report['validation']), flush=True)
