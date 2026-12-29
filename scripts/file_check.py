"""Check registration files at a fixed commit without using any code of the miners or of the script that built them.

    python scripts/file_check.py <commit> <folder>

For each file in the folder's manifest.json: the SHA-256 of the public bytes, the question types and inputs against
Telegraph's published catalogue, names already in use, and one reply for each question type with every mapped output.
Then it prints what Telegraph's validation said about our earlier registrations, and the replies to the extra questions
given on standard input, one "<question type>?<query>" a line, to be read by a person.
"""
import hashlib, json, socket, ssl, sys, urllib.error, urllib.parse, urllib.request
import yaml

NODE = 'https://devnode.telegraphprotocol.com'
EARLIER = [7152, 7327, 7328, 7329, 7330, 7331, 7332, 7333, 7337, 7338, 7339]
TRY = {'currency': None, 'from_currency': 'USD', 'to_currency': 'INR', 'amount': '250', 'cve_id': 'CVE-2024-3400', 'location': 'Miami, Florida',
       'window_hours': '48', 'node_or_zone': 'SP15', 'interval_start': '2026-12-27T18:00:00Z', 'company': 'Equinor ASA', 'jurisdiction': 'Norway',
       'vendor': 'Google Ireland Limited', 'vat_number': 'IE6388047V', 'name': 'example.com', 'record_type': 'MX', 'address': 'vitalik.eth', 'host': 'example.com', 'chain': 'ethereum', 'query': 'CRISPR base editing sickle cell disease'}


def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'evidence-client/1.0'}), timeout=40) as reply:
            return reply.status, reply.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()
    except OSError as error:
        return 0, str(error).encode()


def pick(value, path):
    for key in path.split('.'):
        value = value.get(key) if isinstance(value, dict) else None
    return value


def handshake(host):
    """What Python's own TLS library says about a website, to compare with our certificate check."""
    try:
        with socket.create_connection((host, 443), 15) as line, ssl.create_default_context().wrap_socket(line, server_hostname=host) as tls:
            return True, tls.getpeercert()['notAfter']
    except ssl.SSLCertVerificationError as error:
        return False, error.verify_message
    except OSError as error:
        return None, str(error)


def main(commit, folder):
    raw = f'https://raw.githubusercontent.com/pawansatoshi/IntelMesh/{commit}/{folder}/'
    failed = 0
    for row in json.loads(get(raw + 'manifest.json')[1])['files']:
        status, body = get(raw + row['file'])
        same = status == 200 and '0x' + hashlib.sha256(body).hexdigest() == row['sha256']
        spec = yaml.safe_load(body)
        intents = spec['semantics']['supported_intents']
        same &= spec['slug'] == row['slug'] and intents == row['intents'] == list(spec['intent_mapping']) and spec['kind'] == 'miner'
        failed += not same
        print('PASS' if same else 'FAIL', row['file'], row['sha256'], len(intents), 'question types')
        for intent in intents:
            code, text = get(f'{NODE}/engine/v1/intents/{intent}')
            entry = {key: value for key, value in json.loads(text).items() if key not in ('miners', 'adapter_registration', 'evaluation', 'lifecycle')}
            mapping = spec['intent_mapping'][intent]
            print('CATALOGUE', intent, json.dumps(entry)[:4000])
            print('MAPPED', intent, sorted(mapping['input']), sorted(mapping['output']))
            query = {}
            for name, source in mapping['input'].items():
                value = intent[-3:] if source['from'] == 'currency' else TRY.get(source['from'])
                if value:
                    query[source['from']] = value
                else:
                    print('NOT SENT', intent, source['from'])
            path = next(e['external_path'] for e in spec['endpoints'] if e['path'] == mapping['endpoint'])
            code, text = get(spec['base_url'] + path + '?' + urllib.parse.urlencode(query))
            try:
                reply = json.loads(text)
            except ValueError:
                reply = {}
            values = {name: pick(reply, target['path']) for name, target in mapping['output'].items()}
            good = code == 200 and any(value is not None for value in values.values())
            failed += not good
            print('PASS' if good else 'FAIL', intent, code, json.dumps(query), json.dumps(values)[:900])
    for number in EARLIER:
        print('EARLIER', number, get(f'{NODE}/api/miners/{number}/validation')[1].decode(errors='replace')[:9000])
    for line in sys.stdin.read().splitlines():
        code, text = get('https://intelmesh.pawansatoshi.workers.dev/v1/' + line)
        try:
            reply = json.loads(text)
            print('EXTRA', line, code, json.dumps(reply.get('result') or reply.get('error'))[:1500])
        except ValueError:
            reply = {}
            print('EXTRA', line, code)
        if line.startswith('SSL_VERIFICATION_CERT?host='):
            ours = (reply.get('result') or {}).get('certificate_valid')
            theirs, why = handshake(line.split('=', 1)[1])
            print('SAME' if ours == theirs else 'DIFFERENT', line, 'ours', ours, 'python', theirs, why)
    print(failed, 'failed')
    return failed


if __name__ == '__main__':
    raise SystemExit(bool(main(*sys.argv[1:3])))
