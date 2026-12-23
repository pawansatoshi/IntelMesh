"""Score preference pairs with the foundation or an adapter, exactly as the kit renders them.

Run from a checkout of telegraph-wasm-baseline with its foundation downloaded:
    PYTHONPATH=. python measure.py --base foundation/training-base --pairs test.jsonl --out base.json
    PYTHONPATH=. python measure.py ... --adapter runs/X/adapter --out tuned.json
"""
import argparse
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path

import torch
from float_runtime import train_adapter as kit


def load(base, adapter=None):
    if adapter is None:
        from transformers import AutoModelForSequenceClassification
        kit.verify_training_base(base)
        model = AutoModelForSequenceClassification.from_pretrained(base, num_labels=2, torch_dtype=torch.float32, attn_implementation='eager')
        return model.eval(), kit.load_foundation_tokenizer(base)
    from peft import set_peft_model_state_dict
    from safetensors.torch import load_file
    cfg = json.loads((Path(adapter) / 'adapter_config.json').read_text())
    hp = kit.Hyperparams(lora_rank=cfg['r'], lora_alpha=cfg['lora_alpha'], grad_checkpointing=False)
    model, tok = kit.build_model(base, hp)
    assert not set_peft_model_state_dict(model, load_file(Path(adapter) / 'adapter_model.safetensors')).unexpected_keys
    return model.eval(), tok


def margins(model, tok, rows, batch=8, fast=False):
    """fast uses bfloat16 autocast for exploration. Reported figures use float32."""
    texts = [kit.render_with_ref(r['prompt'], r['truth'], r[s]) for r in rows for s in ('chosen', 'rejected')]
    order = sorted(range(len(texts)), key=lambda i: len(texts[i]))   # similar lengths together, less padding
    reward = [0.0] * len(texts)
    with torch.inference_mode(), torch.autocast('cpu', torch.bfloat16, enabled=fast):
        for i in range(0, len(order), batch):
            ids = order[i:i + batch]
            x = tok([texts[j] for j in ids], truncation=True, max_length=512, padding=True, return_tensors='pt')
            logits = model(input_ids=x['input_ids'], attention_mask=x['attention_mask']).logits.float()
            for j, v in zip(ids, (logits[:, 1] - logits[:, 0]).tolist()):
                reward[j] = v
    return [a - b for a, b in zip(reward[::2], reward[1::2])]


def baselines(rows):
    """Pairs each trivial rule gets right (ties count half), to show what surface features alone achieve."""
    words = lambda x: set(re.findall(r'\w+', x.lower()))
    rules = dict(longer=len, shorter=lambda x: -len(x))
    report = {k: sum((f(r['chosen']) > f(r['rejected'])) + .5 * (f(r['chosen']) == f(r['rejected'])) for r in rows) for k, f in rules.items()}
    gap = [len(words(r['truth']) & words(r['chosen'])) - len(words(r['truth']) & words(r['rejected'])) for r in rows]
    return dict(report, more_reference_words=sum((g > 0) + .5 * (g == 0) for g in gap))


def calibration(values):
    """How often the preferred answer is right, by size of the reward gap."""
    bins = defaultdict(list)
    for v in values:
        bins[min(int(abs(v) / 2) * 2, 8)].append(v > 0)
    return {f'gap {k}+': [sum(b), len(b)] for k, b in sorted(bins.items())}


def summary(rows, values):
    kinds = defaultdict(list)
    for r, v in zip(rows, values, strict=True):
        kinds[r.get('_kind', 'all')].append(v > 0)
    return dict(pairs=len(rows), correct=sum(v > 0 for v in values), by_condition={k: [sum(v), len(v)] for k, v in sorted(kinds.items())})


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--base', required=True)
    p.add_argument('--pairs', nargs='+', required=True)
    p.add_argument('--adapter')
    p.add_argument('--intent', help='score only rows of this intent')
    p.add_argument('--fast', action='store_true')
    p.add_argument('--out', required=True)
    a = p.parse_args()
    model, tok = load(a.base, a.adapter)
    report = {}
    for path in a.pairs:
        raw = Path(path).read_bytes()
        rows = [r for r in map(json.loads, raw.decode().splitlines()) if a.intent in (None, r['intent_id'])]
        if not rows:
            continue
        m = margins(model, tok, rows, fast=a.fast)
        report[Path(path).stem] = dict(sha256=hashlib.sha256(raw).hexdigest(), **summary(rows, m), baselines=baselines(rows), calibration=calibration(m), margins=[round(x, 5) for x in m])
        print(Path(path).stem, summary(rows, m), flush=True)
        Path(a.out).write_text(json.dumps(report, indent=1))
