"""Run from the pinned participant kit. Only synthetic records enter this experiment."""
import json
import os
from pathlib import Path
from float_runtime import train_adapter as kit

family = os.environ.get('FAMILY','REGRESSION_VERIFY')
if family not in ('REGRESSION_VERIFY','TASK_EXECUTION_QUALITY'):
    raise ValueError('Unknown experiment')
base = kit.TRAINING_BASE_DIR
hp = kit.Hyperparams(batch_size=2, grad_accum=2, epochs=1 if family == "TASK_EXECUTION_QUALITY" else 2, lr=0.00004, grad_checkpointing=False)
train, valid, test = (kit.read_pairs_jsonl('../pairs/'+s+'.jsonl') for s in ['train','validation','test'])
gate = kit.gate_dataset(train,hp)
print(kit.format_gate(gate),flush=True)
if not gate['ok']:
    raise RuntimeError('Dataset gate failed')
out = Path('runs')
out.mkdir()
model, tokenizer, negatives = kit.train(base,train,valid,out/'adapter',hp)
def measure():
    # Capture the official evaluation forwards without changing model output.
    rewards=[]
    def record(module, args, output):
        rewards.append((output.logits[:,1]-output.logits[:,0]).detach().float().cpu().tolist())
    hook=model.register_forward_hook(record)
    try:
        report=kit.evaluate(model,tokenizer,test,hp,negatives)
    finally:
        hook.remove()
    margins=[a-b for c,r in zip(rewards[::2],rewards[1::2],strict=True)
             for a,b in zip(c,r,strict=True)]
    assert len(margins)==len(test)
    assert round(sum(x>0 for x in margins)/len(test),4)==report['pairwise_accuracy']
    print('MARGINS',json.dumps(margins),flush=True)
    return report,margins

# disable_adapter restores the original classifier and disables the LoRA weights.
with model.disable_adapter():
    baseline,base_margins = measure()
print('FOUNDATION',json.dumps(baseline),flush=True)
candidate,new_margins = measure()
print('CANDIDATE',json.dumps(candidate),flush=True)
result = dict(family=family,foundation=kit.foundation_record(base),
              config=vars(hp),base_margins=base_margins,new_margins=new_margins,dataset=gate,baseline=baseline,candidate=candidate,
              improvement=candidate['pairwise_accuracy']-baseline['pairwise_accuracy'])
(out/'comparison.json').write_text(json.dumps(result,indent=2))
# A kit pass may be tested ephemerally. Quality diagnostics may be retained separately from promotion.
if candidate['verdict']=='PASS':
    (out/'diagnostic-only').touch()
if candidate['verdict']=='PASS' and result['improvement']>0:
    (out/'eligible-for-smoke').touch()
else:
    print('Research result only. No adapter publication or promotion.')
