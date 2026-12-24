# Adapter server

Telegraph checks a new adapter by calling a public address that runs it. The server must answer until the registration leaves `pending`, about 3.5 hours at most by [Telegraph's estimate](https://anjoman.ai/docs/scoring/build-a-scoring-module). After that the validators run the file themselves.

## What it needs

The adapter runs in Telegraph's own runtime, unchanged. On a clean GitHub machine it used 2.7 GB of memory and took 144 seconds for a validator-sized batch of 30 texts ([run 51552671355](https://github.com/pawansatoshi/IntelMesh/actions/runs/51552671355), whose last step then failed on a log command). All 15 pairs came back in the right order. The codespace itself has not been started yet.

| Host | Fits | Why |
|---|---|---|
| Cloudflare Workers | No | 128 MB of memory for each Worker |
| Vercel Hobby | No | At most 2 GB of memory, and non-commercial use only |
| AXIOM (Google Apps Script) | No | Runs scripts, not this program, and serves no long requests |
| Google Cloud | Not without billing | The free machine has 1 GB. Larger ones, and Cloud Run, need a billing account that can be charged |
| Hugging Face Spaces | No | Docker Spaces need a paid plan |
| Modal | No | Needs a payment method on file |
| **GitHub Codespaces** | **Yes** | 8 GB, public HTTPS address, 120 core-hours a month free. Without a payment method it stops at the limit and cannot charge |

A codespace stops after 12 hours at most, so it covers a registration, not the whole judging period. GitHub does not allow codespaces as production hosting.

## Start it

1. In [GitHub's codespace settings](https://github.com/settings/codespaces), set the default idle timeout to 240 minutes. The default is 30. This applies to codespaces created afterwards.
2. Open [a new codespace](https://codespaces.new/pawansatoshi/IntelMesh/tree/feat/science-workbench?devcontainer_path=.devcontainer%2Fadapter%2Fdevcontainer.json) and choose the 2-core machine.
3. Wait for the setup, about 10 minutes. The terminal then prints `READY` and the server address.
4. If it says that port 8080 is not public, open the Ports tab, press and hold 8080, then choose Port Visibility and Public.
5. Leave the page open. The terminal prints one line a minute, and [GitHub counts terminal output as activity](https://docs.github.com/en/codespaces/setting-your-user-preferences/setting-your-timeout-period-for-github-codespaces). We have not tested this with a phone browser in the background, so do not rely on it without step 1.
6. After the registration, stop the codespace at [github.com/codespaces](https://github.com/codespaces).

## Registration values

- Family: `ACADEMIC_SEARCH`
- File: `packages/evaluators/adapters/ACADEMIC_SEARCH/ACADEMIC_SEARCH.safetensors`, by its raw address at a fixed commit
- keccak256: `0x6a2be4dadba8e0afd271e4eb695bba5e4d3e266cb52eb50db980f29102583b07`
- Server: the address the terminal prints, ending in `/runnable`

`relay.py` stands in front of Telegraph's `adapterexec`. It sends a space every 10 seconds while a batch is scored, because public tunnels drop silent connections. It passes scores through unchanged. `check_server.py` sends a server the same kind of batch a validator sends.
