# Firestore data model

All permissions are in `firestore.rules`. If you add a field, add it to the `hasOnly([...])` list of that collection's create rule, then to the screen.

| Collection | Holds | Written by |
|---|---|---|
| `users/{uid}` | role (miner, expert, researcher, admin), username or fullName, email, phone, language, active | the person (role and active are locked); admin may set active |
| `experts/{uid}` | public profile, EIA licence, verification (pending, verified, rejected, suspended), rating totals | the expert (not verification or ratings); admin sets verification; a function sets ratings |
| `licences/{key}` | one document per EIA licence number, to stop duplicates | the expert at sign-up |
| `requests/{id}` | consultation requests (miner, expert, status, text) | miner creates; verified expert accepts or declines; either closes |
| `requests/{id}/parties/miner` | miner username, readable by the two people involved | miner |
| `requests/{id}/messages`, `files`, `appointments`, `ratings` | chat, file metadata (file in Storage), meetings, one rating | the two people involved |
| `stories/{id}` (+ `comments`, `reports`) | community stories, moderated | members create as pending; admin approves |
| `threads/{id}` (+ `replies`) | research discussions | members; admin can hide |
| `resources/{id}` | research library sources | admin |
| `map_points_private/{id}` | exact map points | owner creates; admin approves |
| `map_points/{id}` | approximate (about 1 km) public copy | Cloud Function only |
| `checklists/{uid}`, `rehab/{id}` | personal self-assessment and rehabilitation log | the person |
| `notifications/{id}` | alerts | Cloud Functions only; the person marks read |
| `audit_logs/{id}` | administrator actions | admin |
| `ai_usage/{id}`, `rate_limits/{uid}` | AI usage counts and throttling | Cloud Functions only |

## Your proposed collections
| You proposed | In NexMine |
|---|---|
| users, miners | `users` (role = miner) |
| notifications, audit_logs | same names |
| documents | file metadata in `requests/{id}/files` plus Cloud Storage |
| mining_sites | `map_points_private` and `map_points` |
| licenses | `licences` (EIA licence uniqueness only) |
| environmental_assessments, compliance_records | `checklists` (self-assessment) and `rehab` (rehabilitation log) |
| mining_activities, projects, transactions | not created: the website has no screens for them yet. Add each when a screen needs it. |
