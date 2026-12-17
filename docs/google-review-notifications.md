# Google reviews for Royal Phuket City, TWIST and Yan Long

The production booking credentials resolve to DirectLine and the group RPC Notification for each brand. The signed-in Google Business Profile Manager lists all three as Verified. The manager profile numbers below are independent checks for the later owner-authorized API discovery. The account resource name comes from that API.

| Brand | Managed profile | Public listing |
| --- | --- | --- |
| Royal Phuket City Hotel | 5250094823292196965 | [Google listing](https://share.google/uDjMTxYIxTPOd7tJR) |
| TWIST Rooftop Restaurant & Bar | 13511211254530070771 | [Google listing](https://share.google/P7M6yj0hyRpN1RD2l) |
| Yan Long Phuket - An Authentic Chinese Restaurant | 17253985845429650711 | [Google listing](https://share.google/l4Ky8iaTXKJxlRh3y) |

## Preview and tests

On 25 November 2026 the authorized API confirmed all three managed locations. A synthetic event reached the authenticated webhook and all three deployed bindings matched their local previews. No location was activated at that check. Keep the account, Cloud project and subscription details in private deployment records.

Run `node scripts/preview-google-reviews.mjs` and open [the local preview](http://127.0.0.1:3017/). Each brand tab renders the four fictional payloads through the delivery builder. The preview has no send endpoint. Run `node --test scripts/google-review-regression.cjs` for reconstruction, routing and database recovery tests. The tests use local PostgreSQL in WASM and a simulated LINE endpoint.

Refresh the private, non-secret identity snapshot with `node --env-file=.secrets/google-review-admin.env scripts/configure-google-reviews.mjs sync-preview`. Each brand tab shows a preview code only when local sample payloads match the deployed samples for that bot and group ID. Include this code as `previewCode` in any explicitly approved test or production activation request.

## Connect the approved Google Cloud project

Use an installed-app OAuth client downloaded from the Business Profile API-approved project. Store it in the ignored file `.secrets/gbp-oauth-client.json`. Only the owner/manager's Business Profile grant is uploaded to Supabase. A separate Cloud operator grant stays on this machine. Chrome opens in the existing profile for consent. Keep these files private.

```powershell
node scripts/configure-google-reviews.mjs login cloud
node scripts/configure-google-reviews.mjs enable <approved-project-id>
node scripts/configure-google-reviews.mjs login owner
node scripts/configure-google-reviews.mjs discover
node --env-file=.secrets/google-review-admin.env scripts/configure-google-reviews.mjs configure <approved-project-id>
node --env-file=.secrets/google-review-admin.env scripts/configure-google-reviews.mjs trace <approved-project-id>
```

The setup checks a unique match against each signed-in profile or its Maps CID, confirms the place ID and review read access, and reads the current notification setting. Every distinct account gets a dedicated subscription. Existing topics and subscribers stay in place. The operator needs permission to attach a subscription to the chosen topic, update the topic and service account IAM policies, and act as the dedicated push identity. A topic owned by another project may require its owner's help.

The public endpoint is `https://crhzxvbubvyachauomlx.supabase.co/functions/v1/google-review-events/push`. Google signs the push token for this exact audience. Configure verifies the subscription, merges NEW_REVIEW with the existing event types and reads the setting back. Trace checks registration and the endpoint again, then publishes a connection-test nonce and matches the Pub/Sub message ID with its webhook receipt. Only a genuine review establishes review detection latency.

For translation, set the server-only Supabase secrets `GBP_TRANSLATION_KEY` and `GBP_TRANSLATION_MODEL` for a Gemini model supporting structured JSON output. Exercise the provider with fictional bilingual text before production activation. Only newly queued comments reach it. A provider outage releases the original and queues a later translation-only message. Paragraph counts and response completion are checked.

## Approval and operation

The private operations below are POST requests to sibling paths of the public push endpoint, authenticated with the dedicated `GBP_ADMIN_SECRET`. Keep tokens and request bodies out of logs.

- `identity`, `health`, `validate` read the routing, queue counts or LINE schema-validation results. Validation sends no chat messages.
- `binding` accepts `brand` (hotel, twist or yanlong). It verifies the signed-in listing, account review access, Google registration, current booking bot and group. It returns the binding and the approval digest.
- `test-plan` accepts `brand` and a zero-based `sample` in preview order. Compare the preview and exact payload hash. After explicit authorization for that sample and group, `test-send` takes those same fields, the plan's `approval` and `authorizeTest: true`. Repeating that approval resumes the same frozen test. A test cannot activate a business.
- `activate` takes the brand, its fresh binding approval, the successful transport test nonce, and `authorizeProduction: true`. Invoke only after explicit production authorization for that business and group. Reconfirm previews after changes. An existing activation cannot be silently overwritten.
- To pause one brand, remove its row from `rpc_reviews.activation` in a controlled database operation. Keep immutable bindings, jobs and receipts. Coordinate an in-flight request before changing credentials. Reconcile outstanding alerts for the original destination before authorizing another binding.

The five-minute cron does work only for activated bindings. A scan commits its page cursor with its review IDs. New alerts wait for the final page of the first successful baseline. Older creations, including subsequently edited or late-visible historical reviews, stay silent. Push ingestion records the message ID first and tries the authorized review API immediately. A delayed review remains queued. Backup discovery and push share the same unique business, location and review ID.

Use this metadata-only query after activation. All three timestamps can be displayed in Phuket time. The acceptance observation can be later than LINE's actual first acceptance when a retry recovers a prior receipt.

```sql
select b.brand, j.review_id, j.first_path, j.message_id, j.stage, j.last_error,
       j.created_at at time zone 'Asia/Bangkok' as created_phuket,
       j.detected_at at time zone 'Asia/Bangkok' as detected_phuket,
       p.part, p.accepted_at at time zone 'Asia/Bangkok' as acceptance_observed_phuket,
       p.receipt
from rpc_reviews.job j join rpc_reviews.binding b on b.id=j.binding_id
left join rpc_reviews.push p on p.job_id=j.id
where j.stage <> 'silent'
order by j.detected_at desc, p.part;

select brand, baseline_at, scan_at, last_scan_error from rpc_reviews.activation;
select status, start_time, end_time from cron.job_run_details
where jobid=(select jobid from cron.job where jobname='rpc-google-review-backup')
order by start_time desc limit 5;
```

Each push saves its exact body, group and UUID before the network request. Workers share database leases and persist receipts in sequence. An uncertain request older than 23 hours goes to attention within LINE's 24-hour retry window. Investigate its original receipt before any manual send. Google determines when reviews become visible. The LINE receipt records API acceptance and cannot establish device display or readership.

Implementation references include [Google notification registration](https://developers.google.com/my-business/content/notification-setup), [authenticated Pub/Sub push](https://docs.cloud.google.com/pubsub/docs/authenticate-push-subscriptions), [LINE Flex Message limits](https://developers.line.biz/en/reference/messaging-api/nojs/) and [LINE retry semantics](https://developers.line.biz/en/docs/messaging-api/retrying-api-request/).
