"""Read-only scoring with the unadapted, hash-verified participant foundation."""
import json
import torch
from transformers import AutoModelForSequenceClassification
from float_runtime import train_adapter as kit
from trace_cases import groups,fingerprint,rank

base=kit.TRAINING_BASE_DIR
kit.verify_training_base(base)
tok=kit.load_foundation_tokenizer(base)
kit.check_tokenizer(tok)
model=AutoModelForSequenceClassification.from_pretrained(
    base,num_labels=2,torch_dtype=torch.float32,attn_implementation='eager',local_files_only=True)
model.config.pad_token_id=tok.pad_token_id
model.eval()
for group,rows in groups().items():
    pairs=[kit._pair(r['prompt'],r['chosen'],r['rejected'],reference=r['truth']) for r in rows]
    assert kit.report_truncation(tok,pairs,512)==0
    rewards=[]
    def capture(module,args,out):
        rewards.append((out.logits[:,1]-out.logits[:,0]).detach().float().cpu().tolist())
    hook=model.register_forward_hook(capture)
    try:
        scores=kit.evaluate(model,tok,pairs,kit.Hyperparams())
    finally:
        hook.remove()
    margins=[a-b for x,y in zip(rewards[::2],rewards[1::2],strict=True)
             for a,b in zip(x,y,strict=True)]
    assert len(margins)==len(rows)
    assert round(sum(m>0 for m in margins)/len(rows),4)==scores['pairwise_accuracy']
    decisions=[]
    for i,r in enumerate(rows):
        options=[r['chosen'],r['rejected']]
        if i%2:
            options.reverse()
        index=rank(r['truth'],options)
        decisions.append(index==i%2)
    print('PAIRED',json.dumps(dict(group=group,digest=fingerprint(rows),n=len(rows),
        foundation_wins=sum(m>0 for m in margins),local_wins=sum(decisions),
        margins=margins,loss=scores['val_loss'])),flush=True)
