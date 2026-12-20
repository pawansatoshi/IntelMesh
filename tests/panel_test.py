"""Temporary synthetic controls only. No test decisions are retained."""
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from panel import digest, prepare, reconcile, read, identity, MODELS


def save(path,data):
    path.write_text(json.dumps(data))


class PanelTest(unittest.TestCase):
    def test_panel(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)/'panel'
            pin = prepare(root)
            with self.assertRaises(FileExistsError):
                prepare(root)
            consent = root/'consent.json'
            rows = read(root/'manifest.json')
            by_input = {identity(r):r['key'] for r in rows}
            keys = list(by_input.values())
            expected = {k:10 for k in keys}
            people = {}
            for slot in 'ABC':
                people[slot] = dict(alias='fixture'+slot, consent=True, independent=True,
                                    consentRecord='mock'+slot,channel='test',conflictCheck='test')
                if slot == 'C':
                    break
                html = (root/slot/'private/Numerical.html').read_text()
                packet = json.loads(re.search(r'^const packet = (.+)$',html,re.M)[1])
                self.assertFalse(any(k in html for k in keys))
                people[slot]['packet'] = packet['id']
                reviews = []
                for x in packet['items']:
                    key = by_input[identity(x)]
                    score = {keys[0]:0,keys[1]:'unsure'}.get(key,10) if slot=='B' else 10
                    reviews.append(dict(id=x['id'],score=score))
                save(root/slot/'response.json',dict(packet=packet['id'],reviews=reviews))
            save(consent,people)
            result = reconcile(root,pin)
            self.assertEqual(result['initialAgreement'],34)
            self.assertEqual(result['flagged'],{keys[0]:'disagreement',keys[1]:'abstention'})
            self.assertNotIn('metrics',result)
            with self.assertRaises(ValueError):
                reconcile(root,'bad')
            for field,value in [('consent',False),('independent',False),('alias','FixtureA'),
                                ('consentRecord','mockA'),('packet',people['A']['packet'])]:
                save(consent,dict(people,B=dict(people['B'],**{field:value})))
                with self.assertRaises(ValueError):
                    reconcile(root,pin)
            save(consent,people)
            path = root/'A/response.json'
            original = read(path)
            records = original['reviews']
            for bad in [records[:-1],records[::-1],records[:1]+records[:-1],
                        [dict(records[0],score=False)]+records[1:]]:
                save(path,dict(original,reviews=bad))
                with self.assertRaises(ValueError):
                    reconcile(root,pin)
            save(path,original)
            decision = root/'adjudication.json'
            entry = dict(score=10,reason='synthetic test')
            save(decision,{keys[2]:entry})
            with self.assertRaises(ValueError):
                reconcile(root,pin)
            pred = root/'predictions.json'
            models = {name:dict(version='test',scores=expected.copy()) for name in MODELS}
            models['foundation']['scores'][keys[3]] = 0
            save(pred,dict(freeze=pin,models=models))
            pred_pin = digest(pred)
            save(decision,{keys[0]:entry})
            self.assertNotIn('metrics',reconcile(root,pin,pred_pin))
            save(decision,{keys[0]:entry,keys[1]:entry})
            metrics = reconcile(root,pin,pred_pin)['metrics']
            self.assertTrue(metrics['localThresholdOnly'])
            self.assertEqual(metrics['models']['rule']['correct'],18)
            self.assertEqual(metrics['models']['candidate']['completePairs'],18)
            self.assertEqual(metrics['models']['foundation']['completePairs'],17)
            models['candidate']['scores'][keys[3]] = 0
            save(pred,dict(freeze=pin,models=models))
            with self.assertRaises(ValueError):
                reconcile(root,pin,pred_pin)
            self.assertFalse(reconcile(root,pin,digest(pred))['metrics']['localThresholdOnly'])
            save(root/'manifest.json',[])
            with self.assertRaises(ValueError):
                reconcile(root,pin)


if __name__=='__main__':
    unittest.main()
