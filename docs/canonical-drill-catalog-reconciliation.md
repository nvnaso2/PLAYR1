# Production drill catalog reconciliation

## Live diagnosis on 2026-12-28

The development database contained all 164 canonical drill IDs. Production had 78 canonical rows before reconciliation. The production database had 387 drill rows total, including 14 user-owned drills and 101 AI-generated drills; those rows are outside the canonical seed.

A fresh, read-only preview request was sent from the development sender to the production receiver using the configured sync credential. The credential value was not recorded. The request contained 164 drills and was 320,448 bytes.

The receiver returned HTTP 200 with a valid JSON preview:

| Result | Count |
| --- | ---: |
| Source drills | 164 |
| Existing canonical rows to update | 78 |
| Missing canonical rows to insert | 86 |
| ID conflicts | 0 |
| Other existing global non-AI rows left unchanged | 194 |

This request passed authorization, the 20 MB JSON body limit, and payload validation. The receiver reported no ID conflicts. A separate production media check requested all 59 unique catalog object paths with a one-byte range; all returned HTTP 206 with `video/mp4`.

The historical failed `apply` request and its receiver response are not present in the available deployment logs. Those logs contain no drill-catalog sync request entries. Therefore the exact cause of that earlier failure cannot be established from retained evidence. The fresh preview confirms that the currently configured sender and receiver accept the 164-drill payload and that the current production plan has no conflicts; it does not prove why the older attempt failed.

No production apply or publish was performed during this change. Production remains at 78 canonical rows until the updated application starts there. The production-only startup seed is expected to insert the missing 86 rows, reconcile fields and metric associations, and leave non-catalog rows untouched.

## Updating the committed seed

When canonical drill content changes in the development database, regenerate and commit the seed package before publishing:

```sh
npm run catalog:export
```

The exporter verifies the 164 canonical IDs and includes drill fields, tags, metric-template definitions, metric associations, and media references. Production startup consumes that committed package; development startup does not replay it over editable development data.
