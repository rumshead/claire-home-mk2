# Apple Health / Mi Fitness → CLAIRE HOME

## Current recommended setup

Use the in-app Japanese guide: [Health automation setup](../health-setup.html).

The current route is:

1. Mi Fitness syncs supported health records to Apple Health.
2. A user-created iPhone Shortcuts automation reads selected Apple Health samples.
3. Shortcuts opens CLAIRE HOME with a URL fragment named `#health-sync=`.
4. CLAIRE HOME removes the fragment and saves the daily snapshot in this browser's local storage.

No health records are sent to the Cloudflare Worker, Workers AI, GitHub, or an external API by this flow. The user must create the Shortcut and grant Health permissions once; an app or website cannot silently create that automation or grant those permissions. **Important iOS limitation:** a Home Screen web app has a separate localStorage container from Safari. The Shortcuts `Open URLs` action opens the Safari context, so this local-only handoff does not update the installed Home Screen app. It is suitable only when CLAIRE HOME is used in the same Safari context. Updating the installed PWA automatically requires a private D1 cloud-sync route and the owner's explicit consent to upload health records.

## Supported daily fields

- `date`: local calendar date, `YYYY-MM-DD`
- `steps`: steps
- `walkingDistanceKm`: walking + running distance in km
- `cyclingDistanceKm`: cycling distance in km
- `sleepHours`: asleep duration in hours (exclude time in bed)
- `activeEnergyKcal`: active energy in kcal
- `heartRateBpm`: average heart rate in bpm
- `restingHeartRateBpm`: resting heart rate in bpm
- `bloodOxygenPercent`: blood oxygen percentage
- `weightKg`: body mass in kg
- `workouts`: optional array of workout records

The receiver accepts JSON via `#health-sync=` and keeps compatibility with the legacy `#health-workout=` handoff. A health-sync payload may contain up to 20 workouts; the legacy workout handoff remains limited to five. Payloads are limited to 16 KB.

## Local storage and retention

Health snapshots are stored in the current browser's local storage for up to 365 days. The dashboard shows daily metrics, a seven-day average, and the latest seven workout rows. Health records are not synchronized to D1 and are not sent to Workers AI. The PWA's JSON export includes local health snapshots.

## Backfill

For historical records, use the Apple Health app's **Export All Health Data** feature and import the resulting `export.xml` through the Health screen in CLAIRE HOME. The XML importer currently imports workout records; daily metric snapshots are populated by the Shortcut JSON handoff.

## Limitations

- The daily automation must be created and authorized on the iPhone by the owner.
- iOS may restrict Health reads while the phone is locked; choose a time when the phone is normally unlocked.
- Mi Fitness must have completed its sync to Apple Health before the Shortcut runs.
- The Shortcut's exact action labels and sample units can vary by iOS version and Health settings. Verify the first imported values against the Health app.
- Local browser storage does not automatically sync to other devices or to ChatGPT.
