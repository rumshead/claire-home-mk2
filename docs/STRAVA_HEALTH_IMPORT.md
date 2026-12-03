# Apple Fitness / Health → CLAIRE HOME

## Recommended route: Shortcuts handoff (local-only)

The preferred low-friction route is an iPhone Personal Automation that runs when an Apple Watch workout ends. It uses the free **Actions** app's **Find Workout** action because Apple's built-in Health sample search does not expose workout records consistently across iOS versions.

- Actions app: https://apps.apple.com/jp/app/actions/id1586435171
- Actions is free and requires iOS 26 or later. Launch it once after installing; if its actions do not appear in Shortcuts, restart the iPhone.
- In Shortcuts, use **Find Workout** to get the latest workout, shape its fields into the JSON format below, URL-encode that JSON, and open the CLAIRE HOME handoff URL.
- Create a Personal Automation for **Apple Watch → Workout → End** and set it to run immediately if iOS offers that option.
- The automation requires a paired Apple Watch. Workouts recorded only by a third-party app may appear only if they are written to Apple Health.

### Handoff URL format

Open this URL with the JSON payload URL-encoded after the equals sign:

`https://rumshead.github.io/claire-home-mk2/#health-workout=%7B...%7D`

Decoded payload shape:

```json
{
  "date": "2026-12-03",
  "workouts": [
    {
      "type": "Cycling",
      "name": "Cycling",
      "startTime": "2026-12-03T08:10:00+09:00",
      "distanceKm": 6.0,
      "durationMinutes": 25,
      "activeEnergyKcal": 180,
      "source": "Apple Health"
    }
  ]
}
```

The PWA reads the fragment locally, immediately removes it from the address bar/history, validates the payload, merges the workout by start time and type, and stores it in localStorage. The fragment is not sent to the Pages server. Each handoff can contain up to five workouts and is size-limited. Re-importing the same workout updates it instead of duplicating it.

The exact field names exposed by Find Workout can vary by the installed Actions version. Map the available workout type, start date, duration, distance, active calories, and source into the schema above. Do not include GPS coordinates or health metrics that are not needed.

## iPhone automation setup

1. Install **Actions** from the App Store and open it once.
2. Open Shortcuts and create a shortcut named **Send Latest Workout to CLAIRE HOME**.
3. Add Actions → **Find Workout**. Filter to the most recent workout (latest start date; limit 1).
4. Build a Dictionary with the fields in the JSON example. Use the values returned by Find Workout; convert distance to kilometres and duration to minutes if needed.
5. Convert the Dictionary to JSON, URL-encode the JSON text, and append it to the handoff URL above after `#health-workout=`.
6. Add **Open URLs** to open the completed URL. Test the shortcut manually once.
7. In Shortcuts → Automation → New Automation → Apple Watch → Workout → End, select the workout types to include, choose the shortcut, and choose **Run Immediately** if offered.

If the Find Workout action exposes different field labels, inspect its output once and map the available fields. The app's action is documented as returning workout type, duration, source details, and metrics such as active calories and heart rate.

## Fallback: Apple Health XML export

If the Actions workflow is unavailable or does not expose the required fields, use the Health app's **Export All Health Data** ZIP, extract it in Files, and select `export.xml` in CLAIRE HOME. This remains a manual full-export/import workflow.

## Imported fields and privacy

Activity type, start date, duration, distance, active energy and source are imported when present. The dashboard shows only the seven most recent workout rows. Raw GPS route files are not currently rendered.

The handoff is local: the Shortcut opens the PWA with a URL fragment, and the PWA removes that fragment before saving. Health summaries remain in browser localStorage and are not sent to Workers AI, Cloudflare Worker, Google, or an external storage service by this feature. The Actions app's App Store privacy listing says it does not collect personal data; review its current listing before installing.

No Strava API, subscription, paid Cloudflare feature, billing, database, or external storage is required. Automatic execution depends on iOS automation permissions and Apple Watch workout triggers; it is not guaranteed when the iPhone is locked or iOS restricts an automation.
