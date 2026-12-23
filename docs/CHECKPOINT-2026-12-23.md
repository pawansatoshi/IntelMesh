# Project checkpoint · 23 December 2026, 11:40 PM IST (18:10 UTC)

Resume from here. Nothing has been submitted, registered, hosted or paid for. Official deadline: 1 January 2027, 23:59 UTC (2 January, 5:29 AM IST).

## Where each piece is

| Work | Location | State |
|---|---|---|
| Telegraph client and live checks | Merged to `feat/science-workbench` ([PR 2](https://github.com/pawansatoshi/IntelMesh/pull/2)) | 12 local tests pass. Free live reads work. CI green after the merge |
| Openings ranking | [OPPORTUNITIES.md](telegraph/OPPORTUNITIES.md) | 76 types ranked. 47 were still open one epoch later |
| Rules and submission plan | [PR 1](https://github.com/pawansatoshi/IntelMesh/pull/1) | Open |
| Contract security log | [PR 3](https://github.com/pawansatoshi/IntelMesh/pull/3) | Open. See the pull request for its status |
| Website redesign | [PR 4](https://github.com/pawansatoshi/IntelMesh/pull/4) | Open |
| 14 miners covering 18 question types | Branch `claude/project-thread-fkj1qp` | First live run passed 49 of 51 cases ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51366083219)). No pull request yet |
| Evaluator adapters and material | Branch `claude/project-thread-o246jk` | Truth sources: 36 of 36 live checks agreed ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51402375662)), none uploaded to Telegraph. Three adapters still training, no result yet. No pull request yet |
| Combined testing | Branch `claude/project-thread-camzug` | PRs 1 and 2 pass together ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51366215024)) |

## Facts that change decisions

- A question type missing from one ranking is weak evidence of an opening. The network ranks only about half the types in any epoch.
- The key works. A paid run at 18:29 UTC reached the account, but its balance is $0, so the network refused every question and charged nothing ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51406987549), [record](telegraph/paid-attempt-2026-12-23T1829Z.json)).
- `MACRO_ECONOMIC_INDICATOR_GENERAL` accepts only the unemployment rate, and `VULNERABILITY_TRIAGE_GENERAL` accepts one CVE per request. A miner called by name refuses other inputs.
- No existing deployment can serve the miners. The testing workstream recommends one separate free Cloudflare Worker. The miners workstream decides, and the owner approves.
- A registered miner's address cannot be edited, so choose the final address first. Two unreachable epochs disqualify it.
- AXIOM can run repository backups, web status checks and short AI prompts in the background. It cannot run this code or Telegraph questions. Its backup covers only the `main` branch, which has none of the current work. Its run time (90 minutes a day) and AI allowance are shared with other projects.
- Backups, scheduled work and restore steps are in [RECOVERY.md](RECOVERY.md).

## Pending

| Task | Who | Needs |
|---|---|---|
| Register for Part 2 on the website | Owner | Sign-in |
| Claim test USDC and deposit about $3 of it into the account that owns the key | Owner | Sign-in. No real money |
| Entrant name, contact email, Discord name and showcase consent | Owner | |
| Wallet with Sepolia test ETH, to sign miner registrations | Owner | |
| Approve hosting once the miners workstream proposes it | Owner | |
| Five routed paid questions and five evaluator questions to two miners each, at most $0.55 of test USDC, from an approved total of $2 | Telegraph workstream | A balance |
| Fix the 2 failed live miner cases and open a pull request | Miners workstream | |
| Storm alerts, link verdicts, forecast checks and code patch checks | Miners workstream | Order in OPPORTUNITIES.md |
| Finish and measure the adapters, check them with the official engine, build the private pool and open a pull request | Evaluator workstream | |
| Review PRs 1, 3 and 4 together and retest on phone and desktop | Testing workstream | Owner approval to merge |
| Demo of 2 to 5 minutes, then the website entry form | Rules workstream | Everything above |

## Resume

```sh
git fetch origin && git checkout feat/science-workbench
cd packages/telegraph && npm ci --ignore-scripts && npm test
```

Push a change under `packages/telegraph` with `[telegraph-paid]` in the commit message to run the paid questions once the key exists. Do not repeat the free discovery runs unless a newer epoch is needed.
