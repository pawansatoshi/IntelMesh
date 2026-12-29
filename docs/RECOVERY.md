# Backup and recovery

GitHub is the source of truth for code. The copies below are for losing the repository, a branch or this workspace.

## What runs without anyone present

| What | Where | How often | Covers | Checked |
|---|---|---|---|---|
| Restore-tested backup and ranking check | [`background.yml`](../.github/workflows/background.yml) in GitHub Actions | On a push that changes it. Offered every 3 hours from `main`, because GitHub skips many scheduled runs | Every branch and tag, kept 30 days. Telegraph ranking, kept 90 days | [First run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51405310086) passed: 9 branches restored identically. [First scheduled run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51526913179) started by itself on 24 December at 06:28 UTC and passed. The 00:23 and 12:23 UTC slots that day did not run |
| Copy to Google Drive | Scheduled task in the Claude project | Daily at 12:13 AM IST until 2 January 2027 | Every branch and tag | See the dated files in the Drive folder `Backups` |
| AXIOM repository backup | Owner's Google Apps Script | Daily, only when changed | `main` only | Copied `main` on 24 December at 05:44 UTC, after the full work was merged there. A test asking for the working branch still returned `main` |

GitHub runs schedules only from the default branch, `main`. `main` has held the full work since 24 December, 05:33 UTC. Newer work reaches AXIOM's copy only after it is merged into `main`.

AXIOM shares 90 minutes a day with other projects, so IntelMesh adds no schedule there. It cannot run this code.

## What no backup holds

- **Unpushed work.** Push often.
- **Secrets**, such as `TELEGRAPH_API_KEY`. Create a new key and save it again under the same name in the repository's Actions secrets. `backup.sh` stops if it finds a key-shaped value anywhere in the history.
- **Private evaluation rows.** They are kept out of GitHub and out of these backups on purpose. They live only in the project's private files.
- **Pull request text, issues and run logs.** They exist only on GitHub.

## Restore

1. Download the newest `.bundle`, `.refs` and `.sha256` with the same name from the Drive folder `Backups`, or the `intelmesh-backup` artifact from a [background run](https://github.com/pawansatoshi/IntelMesh/actions/workflows/background.yml), into one folder. From 29 December the Drive copy comes in parts, because one upload is limited to about 7 MB. Join them first: `cat IntelMesh-<time>.bundle.part? > IntelMesh-<time>.bundle`.
2. With this repository's script:

   ```sh
   scripts/backup.sh restore IntelMesh-<time>.bundle restored
   ```

   It checks the SHA-256, the history and every branch, then opens `feat/science-workbench`.

   With only git:

   ```sh
   sha256sum -c IntelMesh-<time>.sha256
   git clone -b feat/science-workbench IntelMesh-<time>.bundle restored
   ```
3. Test it: `cd restored && node tests/check.mjs`, then `cd packages/telegraph && npm ci --ignore-scripts && npm test`. Node 24 is needed.
4. To refill an empty GitHub repository, from `restored`: `git push <repository address> --all && git push <repository address> --tags`. A `git clone` restore has only one local branch, so use the script's restore for this step.
5. Add the secrets again, and turn Actions on.

To undo one bad change on a branch, revert the commit on GitHub instead of restoring.

## Make a backup by hand

```sh
git fetch origin '+refs/heads/*:refs/remotes/origin/*' --prune --tags
scripts/backup.sh create ~/backup   # for Drive, then: split -b 6M -d -a 1 <bundle> <bundle>.part
```

## Resume the work

Read [PROGRESS.md](PROGRESS.md) first. It is the one current status page.
