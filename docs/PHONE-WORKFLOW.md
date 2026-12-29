# Remaining steps on the phone

Updated 29 December 2026, 19:45 UTC (30 December, 1:15 AM India time). Entries close on **2 January 2027, 5:29 AM India time**. Chrome on the phone is enough. The entry form needs a sign-in and no wallet signature. It costs nothing.

| What | State on 29 December | Your step | Latest safe day |
|---|---|---|---|
| Miners #7337 and #7329 | Active and entered | None | |
| Miner #7665, CVE severity | Active, not entered | Step 1 | 31 December |
| Miner #7667, website certificate | Active, not entered | Step 1 | 31 December |
| Miner #7666, exchange rates | Active, not entered | Step 1 | 31 December |
| Adapter #2156 | Entered. Telegraph rejected it on 29 December because our scoring server was off | Step 2 | 31 December |
| Evaluation rows | 1,350 of 1,351 accepted rows entered. One is left out on purpose | None | |
| Miner #7152 | Entered, but Telegraph rejected the registration | Step 4 | 31 December |
| More Miners | Files ready | Step 3, as our message says | Register by 30 December |
| Contract security | No finding, so no entry | None | |

## Step 1: enter the active Miners

About 10 minutes for each.

1. Open the [entry form](https://anjoman.ai/dashboard/submit) and sign in with the account that registered the Miners.
2. Under **Miners / Providers**, tick registration 7665. Leave every other box unticked.
3. Copy the text box by box from [Entry for Miner #7665](entries/miner-7665.md). The order is the same as in the form.
4. Press **Submit contributions**.
5. Do the same for 7667 with [Entry for Miner #7667](entries/miner-7667.md), and for 7666 with [Entry for Miner #7666](entries/miner-7666.md).
6. Open **My submissions** and check that all of them are there. Send us a screenshot.

Don't press Withdraw on anything.

## Step 2: update the adapter entry

In **My submissions**, press **Edit** on the adapter entry. Compare it with [Entry for adapter #2156](entries/adapter-2156.md), replace what differs, and press **Save changes**. The boxes "Adapter version", "How to run it" and "Reproduction and test evidence" changed on 29 December. Don't withdraw the entry. An entry can't be moved to another registration, so a new adapter gets its own entry.

If you register a new adapter, start the codespace first and keep it on until Telegraph gives its verdict. It stops after 12 hours at most, so open the same one again every morning and evening. Three failed calls reject the adapter. The steps and limits are in the [server guide](evaluators/SERVER.md).

## Step 3: register and enter more Miners

Wait for our message with the exact file and hash. A Miner registered on 27 December took until 28 December to be approved, so registering after 30 December may be too late. Each new Miner that becomes active gets its own entry, like step 1.

## Step 4: correct the old Miner entry

Do this last, on 31 December. We will send the text. It has to say which question types are covered by the new Miners, so that nothing is claimed twice.

## Good to know

- **One entry per Miner.** Different Miners from one entrant are allowed when each gives different intelligence. The same capability registered twice counts once.
- **Miner and adapter entries can be edited** in My submissions until the deadline.
- **Evaluation rows cannot be edited.** Each row is its own entry, and the form can send many at once. Changing the text means withdrawing and sending again, so leave them alone.
- **A pending adapter can be entered.** The rules say that adapter work "can qualify before canonical activation if reviewers can independently establish compatibility and value". Keep it registered until judging ends.
- **No video is needed.** The form marks the demo as optional and accepts an "accessible equivalent" of a 2 to 5 minute recording. Our guided demo pages are meant as that. A judge could still prefer a video.

Sources: the [rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) and the [submission guide](https://anjoman.ai/docs/using/hackathon-submission-api), read live on 29 December at 01:10 UTC, and the public code of the entry form.
