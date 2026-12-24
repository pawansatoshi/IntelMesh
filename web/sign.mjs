// Asks the owner's wallet to sign prepared evaluation uploads. The link carries hashes only. Nothing is sent from this page.
const $ = id => document.getElementById(id);

export function parse(fragment) {
  const text = atob(fragment.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/'));
  const {b, w, i} = JSON.parse(text);
  const ok = typeof b === 'string' && /^[\w-]{1,40}$/.test(b) && /^0x[0-9a-fA-F]{40}$/.test(w) && Array.isArray(i) && i.length > 0 && i.length <= 20
    && i.every(([intent, sha, nonce, rows]) => /^[A-Z][A-Z0-9_]{2,60}$/.test(intent) && /^[0-9a-f]{64}$/.test(sha) && /^[0-9a-zA-Z]{8,128}$/.test(nonce) && Number.isInteger(rows) && rows > 0);
  if (!ok) throw new Error('bad link');
  return {batch: b, wallet: w, items: i.map(([intent, sha256, nonce, rows]) => ({intent, sha256, nonce, rows}))};
}

export const message = x => `Telegraph eval-pool submission v1\nintent_id: ${x.intent}\nbody_sha256: ${x.sha256}\nnonce: ${x.nonce}\nchain_id: 11155111`;

const hex = text => '0x' + [...new TextEncoder().encode(text)].map(b => b.toString(16).padStart(2, '0')).join('');
const say = text => { $('state').textContent = text; };

function start() {
  let job;
  try { job = parse(location.hash); } catch { return say('This link is incomplete. Copy the whole link and open it again.'); }
  const rows = job.items.map(x => {
    const li = document.createElement('li'), name = document.createElement('strong'), more = document.createElement('p'), code = document.createElement('small');
    name.textContent = x.intent.toLowerCase().replaceAll('_', ' ');
    more.textContent = `${x.rows} question pairs`;
    code.textContent = `File hash ${x.sha256}`;
    code.style.overflowWrap = 'anywhere';
    li.append(name, more, code);
    $('files').append(li);
    return more;
  });
  const short = `${job.wallet.slice(0, 6)}…${job.wallet.slice(-4)}`, count = job.items.length;
  if (!window.ethereum) return say(`Open this link in your wallet app's browser, with the wallet ${short}.`);
  say(`${count} ${count === 1 ? 'signature' : 'signatures'} needed from the wallet ${short}.`);
  $('sign').hidden = false;
  const signed = [];
  $('sign').onclick = async () => {
    $('sign').disabled = true;
    try {
      const accounts = await window.ethereum.request({method: 'eth_requestAccounts'});
      const from = accounts.find(a => a.toLowerCase() === job.wallet.toLowerCase());
      if (!from) return say(`The connected wallet is a different one. Switch to ${short} and try again.`);
      while (signed.length < count) {       // a refused signature keeps the earlier ones
        const n = signed.length;
        say(`Check signature ${n + 1} of ${count} in your wallet.`);
        signed.push(await window.ethereum.request({method: 'personal_sign', params: [hex(message(job.items[n])), from]}));
        rows[n].textContent = `${job.items[n].rows} question pairs, signed`;
      }
      say('All signed. One step left: copy the text below.');
      $('sign').hidden = true;
      $('text').value = `${job.batch}\n${signed.join('\n')}`;
      $('result').hidden = false;
    } catch (e) {
      say(e?.code === 4001 ? 'You cancelled in the wallet. Nothing was signed in that step.' : 'The wallet did not answer. Unlock it and try again.');
    } finally { $('sign').disabled = false; }
  };
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('text').value); } catch { $('text').select(); document.execCommand('copy'); }
    $('copy').textContent = 'Copied';
  };
}

if (typeof document !== 'undefined') start();
