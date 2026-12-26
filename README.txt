# Cricket Tournament Manager – Upgrade branch

## Safety first
This branch is a test/upgrade copy. The live GitHub Pages site on `main` is unchanged.
Do not replace or redeploy the currently working Google Apps Script yet. The current /exec deployment remains the safe sync endpoint for the existing app.

## Included in this test branch
- Tournament name, format and default overs settings.
- Add teams and players; optional role and jersey details.
- Custom fixtures with per-match overs.
- League fixture generation and first-round knockout fixture generation.
- Existing local scoring and snapshot sync payload retained.

## Important limitations
- This is not yet a production-ready scorer. Cricket edge cases (extras, strike changes, wickets, bowler changes) still require device testing.
- Automatic points table, NRR, qualification, and automatic knockout winner progression are not implemented.
- Offline browser storage remains local to the scoring device. Sync is a one-way snapshot upload; no multi-device merge/restore.
- Historical delivery-by-delivery records were not available and have not been fabricated.
- The newer Code.gs in this branch writes multiple sheet tabs and clears their contents before rewriting. Do NOT paste it into the live Apps Script until a separate backup/migration is completed.

## Next safe test
1. Keep using the current live app for real scoring.
2. Review/test this branch in a separate preview before merging.
3. Only after the app and data migration are verified should the branch be merged to `main` and any Apps Script deployment be changed.


MULTI-TOURNAMENT ARCHIVE (TEST BRANCH)
- Existing phone data is migrated into the first tournament archive automatically.
- Create separate tournaments from Setup > Tournament archive.
- New tournaments copy the current team/player roster for convenience, but start with no fixtures or delivery records.
- Each tournament stores its own teams, players, fixtures, ball-by-ball records, settings and player details.
- Archive locks scoring and roster/fixture/settings edits. Reopen an archived tournament in read-only mode, then use Reactivate selected to continue scoring.
- Tournament archives remain in this phone's local storage and are included in the JSON full backup. They are not yet a separately browsable Google Sheets tab.
- Do not clear browser/app storage without downloading a full backup first.
