import json
import unittest
from review import validate


class Review(unittest.TestCase):
    def test_fixtures(self):
        fixture = dict(prompt='fixture question', truth='reference', chosen='better',
                       rejected='worse', provenance=dict(source_kind='fixture', source_url='https://example.org'))
        line = json.dumps(fixture)
        self.assertTrue(validate([line], 'test')['local_pass'])
        self.assertFalse(validate([], 'test')['local_pass'])
        for delta in [dict(prompt=' fixture  question '),dict(truth=''),dict(rejected='better'),
                      dict(rejected='reference'),dict(intent_id='other'),dict(provenance=None)]:
            self.assertEqual(validate([line,json.dumps(fixture|delta)], 'test')['invalid_lines'], [2])
