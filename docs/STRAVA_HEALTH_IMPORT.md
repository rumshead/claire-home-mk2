# Strava / Apple Health → CLAIRE HOME

This integration deliberately uses the user's existing Strava → Apple Health sync. It does not call the Strava API, require a Strava subscription, use a paid Cloudflare feature, or send health data to the Worker.

## What is supported

- Daily totals already supported by the PWA: steps, walking distance, cycling distance, sleep, and active energy.
- Optional individual workout entries: activity type, name, start time, distance (km), duration (minutes), active energy (kcal), route summary, and source.
- The PWA stores imported snapshots in browser localStorage and keeps the latest 30 daily snapshots.
- The PWA does not currently draw GPS polylines on a map. A short route description is text only.

## Important limitation

Apple's Shortcuts app has a **Find Health Samples** action, but the available sample types and properties vary by iOS version and device. Apple's public Shortcuts guide documents the action generally; it does not promise that every workout field or GPS route is exposed to Shortcuts. Strava confirms that its own activities can sync activity type, distance, time, calories, and route information into Apple Health. These are two separate capabilities: data existing in Health does not guarantee that Shortcuts can export every field.

Do not assume that the GPS route can be extracted with the built-in Shortcuts actions. This needs a real iPhone check. The current free-only workflow should first prove that workout records and their basic fields can be read.

## First, make a small diagnostic Shortcut on iPhone

The Shortcut is user-created because CLAIRE HOME cannot install or sign an iCloud Shortcut on the user's behalf.

1. Open **Shortcuts** and create a new shortcut named **CLAIRE – Health Check**.
2. Add the Health action **Find Health Samples**.
3. Set the sample type to **Workouts**, if that type is offered on the device.
4. Add a date filter for the last 7 days. Sort by Start Date, newest first. Limit to 5 results.
5. Add **Quick Look** after Find Health Samples and run the shortcut.
6. Confirm whether recent Strava-origin workouts appear. If the type **Workouts** is not offered, or the results are empty despite workouts appearing in Health, stop here; do not build the export steps based on a guess.

The action name and the ability to select Workouts must be checked on the actual iPhone. This diagnostic shortcut does not modify Health data.

## Export format accepted by CLAIRE HOME

Once the diagnostic confirms that the workout records are available, the JSON file can contain a daily snapshot like this:

```json
{
  "date": "2026-12-03",
  "steps": 8200,
  "walkingDistanceKm": 5.4,
  "cyclingDistanceKm": 12.0,
  "sleepHours": 6.8,
  "activeEnergyKcal": 540,
  "workouts": [
    {
      "type": "Cycling",
      "name": "Morning Ride",
      "startTime": "2026-12-03T08:10:00+09:00",
      "distanceKm": 6.0,
      "durationMinutes": 25,
      "activeEnergyKcal": 180,
      "routeSummary": "Optional short description",
      "source": "Strava"
    }
  ]
}
```

All fields except `date` and the `workouts` array are optional. Each workout field is optional. The app accepts up to 20 workout entries per daily snapshot and limits text lengths before saving. Import the JSON file from **CLAIRE'S TOPICS → ヘルスケアデータを読み込む**.

## What to do if Workouts is available

Use **Get Details of Health Sample** only for properties actually offered by the iPhone's picker. The documented generic properties include Type, Value, Unit, Start Date, End Date, Duration, Source, and Name. If distance or active energy is not exposed for a workout record, leave those JSON properties out rather than guessing. If the action cannot provide a stable workout identifier or the needed values, the native free Shortcut path is not yet complete.

## GPS routes

Strava's Apple Health integration can write route information to Health. That does not prove that the built-in Shortcuts app can read and serialize the route coordinates. The current PWA intentionally accepts only a text `routeSummary`; it does not accept or render raw GPS coordinates. A map route feature should be added only after a verified, privacy-reviewed export path is available.

## Privacy and cost

- No Strava API credentials or tokens.
- No Cloudflare plan change, billing, paid model, database, or external storage.
- Imported health/workout records remain in this browser's localStorage.
- The health feature does not send those records to Workers AI.
- The user must review the JSON before importing it.
