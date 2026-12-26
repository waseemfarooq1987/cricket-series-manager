# Cricket Tournament Manager V2

## Tournament setup
- Add any number of teams and assign players to each team.
- Player name and team are required; role and jersey number are optional.
- Set a tournament name, format (custom fixtures, league/round robin, knockout, league + knockout) and default overs.
- Every fixture has its own overs setting and round/label.
- Custom fixtures can be created manually. League generation creates every unique team pairing once. Knockout generation creates the first round; later rounds and winners are currently added manually.

## Match scoring
- Select a fixture and score deliveries.
- Overs are read from the selected fixture, not fixed at 10.
- Local browser storage remains the live scoring store.
- Google Sheets sync sends a complete snapshot and writes readable tabs: AppData, Tournament, Teams, Players, Fixtures and Deliveries.

## Update / deployment
1. Keep a copy of the current deployed version before updating.
2. In GitHub, merge the branch `backup-before-tournament-upgrade-2026-12-26` into the Pages branch (usually `main`) when ready.
3. GitHub Pages publishes the updated static app after the merge.
4. In Apps Script, replace Code.gs with the upgraded version from this repository and save.
5. Deploy > Manage deployments > Edit (pencil) > select New version > Deploy. Keep the same /exec URL; paste it in app Setup if it has changed.

## Important limitations
- The app currently stores data in the browser on the scoring phone and uploads a snapshot to Sheets. It does not merge live edits from multiple phones.
- League fixture generation is supported; automatic points table, net run rate, qualification and automatic semi-final/final progression are not yet implemented.
- Knockout first-round generation is supported; winner progression is manual.
- The app's scoring UI is a starter. Confirm batter/bowler changes after wickets and overs; verify extras and dismissal rules during use.
- Old historical delivery-by-delivery data was not available and has not been fabricated.
