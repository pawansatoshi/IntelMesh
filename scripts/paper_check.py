"""Ask the live paper search for well-known papers by title and look for the original in first place.

The expected DOIs were written down by hand before asking. Each is first looked up at doi.org, so that a wrong one shows.
"""
import http.client, json, re, time, urllib.error, urllib.parse, urllib.request

ARXIV = '10.48550/arxiv.'
PAPERS = [
    ('Attention is all you need', [ARXIV + '1706.03762']),
    ('Generative Adversarial Nets', [ARXIV + '1406.2661', '10.1145/3422622']),
    ('Deep Residual Learning for Image Recognition', [ARXIV + '1512.03385', '10.1109/cvpr.2016.90']),
    ('BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding', [ARXIV + '1810.04805', '10.18653/v1/n19-1423']),
    ('Adam: A Method for Stochastic Optimization', [ARXIV + '1412.6980']),
    ('Language Models are Few-Shot Learners', [ARXIV + '2005.14165']),
    ('Observation of Gravitational Waves from a Binary Black Hole Merger', ['10.1103/physrevlett.116.061102', ARXIV + '1602.03837']),
    ('Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid', ['10.1038/171737a0']),
    ('Highly accurate protein structure prediction with AlphaFold', ['10.1038/s41586-021-03819-2']),
    ('Auto-Encoding Variational Bayes', [ARXIV + '1312.6114']),
    ('Deep learning', ['10.1038/nature14539']),
    ('Playing Atari with Deep Reinforcement Learning', [ARXIV + '1312.5602']),
    ('A Mathematical Theory of Communication', ['10.1002/j.1538-7305.1948.tb01338.x']),
    ('U-Net: Convolutional Networks for Biomedical Image Segmentation', [ARXIV + '1505.04597', '10.1007/978-3-319-24574-4_28']),
    ('Efficient Estimation of Word Representations in Vector Space', [ARXIV + '1301.3781']),
    ('ImageNet classification with deep convolutional neural networks', ['10.1145/3065386']),
    ('Denoising Diffusion Probabilistic Models', [ARXIV + '2006.11239']),
    ('A Programmable Dual-RNA-Guided DNA Endonuclease in Adaptive Bacterial Immunity', ['10.1126/science.1225829']),
]


def get(url, accept='application/json'):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'evidence-client/1.0', 'Accept': accept}), timeout=45) as reply:
            return reply.status, reply.read()
    except urllib.error.HTTPError as error:
        return error.code, b''
    except (OSError, http.client.HTTPException) as error:
        return 0, str(error).encode()


right = unanswered = 0
for title, accepted in PAPERS:
    for doi in accepted:
        code, body = get('https://doi.org/' + doi, 'application/vnd.citationstyles.csl+json')
        try:
            held = json.loads(body)
            print('KNOWN', doi, code, held.get('title'), (held.get('issued') or {}).get('date-parts'))
        except ValueError:
            print('KNOWN', doi, code, 'no record read')
    began = time.time()
    code, body = get('https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?' + urllib.parse.urlencode({'query': title}))
    took = time.time() - began
    try:
        reply = json.loads(body)
    except ValueError:
        reply = {}
    result = reply.get('result') or {}
    dois = [d.lower() for d in result.get('dois') or []]
    place = next((i + 1 for i, d in enumerate(dois) if d in accepted), None)
    right += place == 1
    unanswered += code != 200 or not dois
    print('RIGHT' if place == 1 else 'WRONG', repr(title), code, f'{took:.1f}s', 'place', place, 'first', dois[:1], '|', result.get('brief') or reply.get('error'))
    if place != 1:
        print('  ', re.sub(r'\s*\n', ' / ', result.get('answer') or '')[:700])
    silent = [f"{s.get('source')}:{s.get('error')}" for s in reply.get('provenance') or [] if isinstance(s, dict) and s.get('ok') is False]
    print('   silent', silent, [(c.get('source'), c.get('agrees')) for c in (reply.get('verification') or {}).get('checks') or [] if c.get('check') == 'index answered'])
    time.sleep(8)
print('TOTAL', right, 'of', len(PAPERS), 'and', unanswered, 'without an answer')
if unanswered:
    raise SystemExit(1)
