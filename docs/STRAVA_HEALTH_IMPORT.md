# Apple Fitness / Health → CLAIRE HOME

## What this does

CLAIRE HOME imports Apple Fitness workout summaries from the XML file exported by the iPhone Health app. It does not use the Strava API. Strava-synced sessions may appear if they were written into Apple Health, but this is an Apple Health export workflow, not a direct Strava connection.

## iPhone steps

1. Open the **ヘルスケア (Health)** app.
2. Tap the profile picture / initials at the top right.
3. Scroll down and tap **すべてのヘルスケアデータを書き出す (Export All Health Data)**.
4. Confirm and wait for the export. Save the ZIP archive in the **ファイル (Files)** app.
5. In Files, tap the ZIP once to extract it. Open the extracted folder (often named apple_health_export).
6. In CLAIRE HOME → CLAIRE’S TOPICS → Health & Routine, choose the fitness/health import control and select export.xml.

The export contains all health data, not just workouts. It can be large and sensitive. Keep it private. CLAIRE HOME parses the selected XML locally; it is not uploaded to the Worker or AI chat.

## Imported fields

Activity type, start date, duration, distance, active energy and source are imported when present in Apple's XML. Both legacy totalDistance attributes and newer WorkoutStatistics values are recognized. Missing distance or energy remains blank, not zero. Up to 100 workouts per date are retained; the existing local model keeps the latest 30 daily snapshots.

The export's GPX route files are not currently imported or displayed. This is manual export/import, not live HealthKit sync. Existing JSON snapshot import remains supported.

## Privacy and cost

- No Strava API credentials or subscription.
- No paid Cloudflare feature, billing, database, or external storage.
- XML parsing happens locally in the browser. Imported summaries stay in localStorage and are not sent to Workers AI.
- Export All Health Data contains more than workouts; treat the archive as sensitive personal data.
