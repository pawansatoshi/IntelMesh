# Adapter server

Telegraph checks a new adapter by calling a public address that runs it. The guide asks for the server until the registration leaves `pending`, and plans for [up to about three and a half hours](https://anjoman.ai/docs/scoring/build-a-scoring-module). After that the validators run the file themselves.

**It takes much longer now.** In Telegraph's public registry at 14:03 UTC on 24 December 2026, the 25 decisions of the last 24 hours had a median wait of 43 hours, and 174 entries were waiting. An entry made on 25 December may still be pending at the deadline, 23:59 UTC on 1 January.

**Keep the server on from the registration until the verdict.** An earlier version of this page advised starting it only shortly before the expected call. That failed: Telegraph rejected 2156 on 29 December at 19:16 UTC, "gave up after 3 failed evaluation attempts", because the server was off for all three calls (28 December 21:47, 29 December 14:55 and 19:16 UTC). The adapter was never scored. The calls came 17 and 4 hours apart, so their times can't be planned. The record said `awaiting_seed_epoch` between them, which does not mean that no call was made. A codespace stops after 12 hours at most, so start the same one again every morning and evening.

## Telegraph's engine of 28 December 2026

Telegraph published a new scoring engine (`95436331`, kit commit `5a91ed1`). It gives slightly different scores, and Telegraph rejects an entry whose server scores differ from its own by more than about 1e-5. `serve.sh` pins the new pair and downloads it again if it finds the old one. **A codespace made before 29 December must not be used.** On a clean GitHub machine with the new engine, one server answered a 30-text batch for each of the three adapters in turn: 14, 15 and 15 of 15 pairs in the right order, in 121, 210 and 61 seconds including the change of adapter ([run 52461204122](https://github.com/pawansatoshi/IntelMesh/actions/runs/52461204122)). We have not seen which engine Telegraph's validators run.

## What it needs

The adapter runs in Telegraph's own runtime, unchanged. On a clean GitHub machine it used 2.7 GB of memory and took 144 seconds for a validator-sized batch of 30 texts ([run 51552671355](https://github.com/pawansatoshi/IntelMesh/actions/runs/51552671355), whose last step then failed on a log command). All 15 pairs came back in the right order. The codespace was first used on 26 December ([record](LIVE-ACADEMIC-SMOKE-2026-12-26.md)).

| Host | Fits | Why |
|---|---|---|
| Cloudflare Workers | No | 128 MB of memory for each Worker |
| Vercel Hobby | No | At most 2 GB of memory, and non-commercial use only |
| AXIOM (Google Apps Script) | No | Runs scripts, not this program, and serves no long requests |
| Google Cloud | Not without billing | The free machine has 1 GB. Larger ones, and Cloud Run, need a billing account that can be charged |
| Hugging Face Spaces | No | Docker Spaces need a paid plan |
| Modal | No | Needs a payment method on file |
| **GitHub Codespaces** | **Yes** | 8 GB, public HTTPS address, 120 core-hours a month free. Without a payment method it stops at the limit and cannot charge |

A codespace stops after 12 hours at most and has to be started again. The free allowance is 60 hours a month on 2 cores, so it can't run through the whole wait or the judging period. GitHub does not allow codespaces as production hosting.

## Start it

1. In [GitHub's codespace settings](https://github.com/settings/codespaces), set the default idle timeout to 240 minutes. The default is 30. This applies to codespaces created afterwards.
2. Open [a new codespace](https://codespaces.new/pawansatoshi/IntelMesh/tree/claude/project-thread-o246jk?devcontainer_path=.devcontainer%2Fadapter%2Fdevcontainer.json) and choose the 2-core machine.
3. Wait for the setup, about 10 minutes. The terminal prints `READY` once the fixed address below reaches this server. Do not register before that.
4. If it says that port 8080 is not public, open the Ports tab, press and hold 8080, then choose Port Visibility and Public.
5. Leave the page open. The terminal prints one line a minute, and [GitHub counts terminal output as activity](https://docs.github.com/en/codespaces/setting-your-user-preferences/setting-your-timeout-period-for-github-codespaces). We have not tested this with a phone browser in the background, so do not rely on it without step 1.
6. Keep the codespace on after the registration. It stops after 12 hours at most and then stays in [your codespaces](https://github.com/codespaces). Don't delete it, because a new one gets another address.
7. After each stop, open the same codespace there again and wait for `READY`. Check that the address is the registered one and that port 8080 is still public. Repeat every 12 hours while the entry is `pending`.

## Registration values

One server answers for all three adapters. Each request names its adapter by hash, and `relay.py` loads the right file, one at a time. A batch for an adapter it does not hold gets a 503. A server that runs the code from before 29 December 2026 answers only for `ACADEMIC_SEARCH`, and its answer to the other two would get them rejected.

| Family | Registration | File at a fixed commit | keccak256 |
|---|---|---|---|
| `ACADEMIC_SEARCH` | 2156, rejected on 29 December: server off, never scored | [`6e19cb3`](https://raw.githubusercontent.com/pawansatoshi/IntelMesh/6e19cb32ebe782e140ef2ef4e42263c1fed47916/packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors) | `0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07` |
| `VULNERABILITY_TRIAGE` | not registered | [`14d72d0`](https://raw.githubusercontent.com/pawansatoshi/IntelMesh/14d72d099ea71f27494059e30e57e65ae65fea54/packages/evaluators/adapters/VULNERABILITY_TRIAGE/VULNERABILITY_TRIAGE.safetensors) | `0x030757e5f7b8ce0eecb213038fbdd89c5598edea481f84d1f93755d4a6c2d770` |
| `EVENT_OUTCOME_RESOLUTION` | not registered | [`14d72d0`](https://raw.githubusercontent.com/pawansatoshi/IntelMesh/14d72d099ea71f27494059e30e57e65ae65fea54/packages/evaluators/adapters/EVENT_OUTCOME_RESOLUTION/EVENT_OUTCOME_RESOLUTION.safetensors) | `0x14e23277333cd43ed3ec9b3d557fb553e2344e58b48ac8b0e724cfa04fb71228` |

Server address for each: `https://intelmesh.pawansatoshi.workers.dev/adapter/runnable`

## The fixed address

Telegraph rejects a registration at once when the server answers with a 4xx, but tries again after a 503, and a stopped codespace may well answer 404. So we register an address on our own Worker (`miners/adapter.mjs`). It passes each batch to the codespace and returns the scores unchanged. When the codespace is off, unreachable or shows a login page, it answers 503.

On start, `serve.sh` writes the codespace's address to `adapter-server.json` on the branch `adapter-server`, which holds only that file. The Worker reads it from there and accepts only port 8080 of a GitHub codespace. If the codespace is replaced, the registered address stays the same.

The Worker's part passes offline tests. On 26 December a 30-text batch passed the whole path, from the Worker to a codespace and back ([record](LIVE-ACADEMIC-SMOKE-2026-12-26.md)). It has not been repeated with the new engine.

`relay.py` stands in front of Telegraph's `adapterexec`. It sends a space every 10 seconds while a batch is scored, because public tunnels drop silent connections. It passes scores through unchanged. `check_server.py` sends a server the same kind of batch a validator sends.
