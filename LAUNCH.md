# Launch steps (draft, for approval)

Do these in order. Steps 1-4 happen in one sitting, just after 00:00 UTC (4 pm PST / 5 pm PDT), because the daily mazes change when the code ships.

## 0. Live rules: reviewed 30 Dec 2026
- **Realtime Database (live):** anyone can read, list, overwrite or delete every room with one request. Nothing else uses the database, so the new rules replace these safely.
- **Firestore (live):** anyone can overwrite any score, including other people's, with any time (0.01s works) and any extra fields. Deletes are already blocked. Only `scores` is used, so nothing else depends on these rules.
- No live score is under 6s today (read-only check), so there's no fake data to clean up.
- Existing score docs have no `uid`, so the new rules lock them once published. That's fine because launch happens at a new day.

## 1. Turn on anonymous sign-in
- Firebase console → Authentication → Get started (if needed) → Sign-in method → **Anonymous** → Enable.
- Authentication → Settings → Authorized domains: make sure `woozoo21.github.io` is listed. Add the itch.io domain later in step 5.
- Do this first. The new code signs in on load, and saving scores fails without it.

## 2. Ship the code
- Open a PR from `launch-prep` into `master`, review the diff, then merge. GitHub Pages redeploys in a minute or two.
- Hard-refresh the live site and check that the date label and mazes look right.

## 3. Publish the new rules (right after step 2)
- Firestore → Rules: paste the contents of `firestore.rules` → Publish.
- Realtime Database → Rules: paste the contents of `database.rules.json` → Publish.
- Old cached tabs that still run the previous code will fail to save scores. That's expected.

## 4. Smoke test on the live site
- Solo: finish Easy, save a score, see it on the board, then race that ghost.
- Multiplayer: two devices, play 3 rounds, have the host leave mid-match, then rematch.
- A private window, a real iPhone and a real Android phone. No console errors.
- If something breaks: in Firebase → Rules → History you can restore the old rules, and you can revert the merge on GitHub.

## 5. API key and itch.io
- Google Cloud console → APIs & Services → Credentials → the browser API key. If it has website restrictions, add:
  `https://woozoo21.github.io/*`, `https://*.itch.io/*`, `https://*.itch.zone/*`, `https://*.hwcdn.net/*`
- Add the same itch domains (`itch.io`, `itch.zone`, `hwcdn.net`) to Firebase → Authentication → Authorized domains.
- Run `./scripts/build-itch.sh` and upload `dist/ratrace-itch.zip` as an HTML game. Set the viewport to 1280x720, and turn on fullscreen and "mobile friendly".
- Test it on the itch page before making the page public.

## 6. Protection (recommended, before Reddit)
- **App Check:** register the site with reCAPTCHA v3 in Firebase → App Check, then send Claude the site key to wire in. Start in "monitor" mode and switch to "enforce" once real traffic looks clean.
- **Budget alert:** Google Cloud → Billing → Budgets & alerts, e.g. alerts at $1 and $10. On the free Spark plan nothing is charged; services just stop at the limits.
- Note the Realtime Database connection limit for your plan. Spark is 100 simultaneous connections, so one busy Reddit hour could hit it.

## 7. Post
- Fill in the asset credits (`rat.glb`, `cheese.glb`) in the README first, and rename the rat's "Shivling" material if it isn't intended.
- itch.io first, then r/WebGames and r/threejs. Watch the Firebase usage tab for the first few hours.
