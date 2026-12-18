"""Run from the pinned participant kit. Only synthetic records enter this experiment."""
import json
from pathlib import Path
from float_runtime import train_adapter as kit

base = kit.TRAINING_BASE_DIR
hp = kit.Hyperparams(batch_size=2, grad_accum=4, epochs=1, grad_checkpointing=False)
train, valid, test = (kit.read_pairs_jsonl('../pairs/'+s+'.jsonl') for s in ['train','validation','test'])
gate = kit.gate_dataset(train,hp)
print(kit.format_gate(gate),flush=True)
if not gate['ok']:
    raise RuntimeError('Dataset gate failed')
out = Path('runs')
out.mkdir()
model, tokenizer, negatives = kit.train(base,train,valid,out/'adapter',hp)
# disable_adapter restores the original classifier and disables the LoRA weights.
with model.disable_adapter():
    baseline = kit.evaluate(model,tokenizer,test,hp,negatives)
print('FOUNDATION',json.dumps(baseline),flush=True)
candidate = kit.evaluate(model,tokenizer,test,hp,negatives)
print('CANDIDATE',json.dumps(candidate),flush=True)
result = dict(family='REGRESSION_VERIFY',foundation=kit.foundation_record(base),
              config=vars(hp),dataset=gate,baseline=baseline,candidate=candidate,
              improvement=candidate['pairwise_accuracy']-baseline['pairwise_accuracy'])
(out/'comparison.json').write_text(json.dumps(result,indent=2))
if candidate['verdict']=='PASS' and result['improvement']>0:
    (out/'eligible-for-smoke').touch()
else:
    print('Research result only. Export withheld.')
