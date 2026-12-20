# Hotel live chat operations

## Entry points

The four sites use the official Chatwoot website SDK. The Siriya (New) bot receives signed Chatwoot events and calls the OpenAI Responses API from the hotel server. Set NEXT_PUBLIC_GUEST_CHAT_ENABLED=true for production and redeploy. Set it to false and redeploy to turn off the launcher and API. Local development enables the widget by default.

- Guests open **Chat with us** at the bottom right of the hotel website or guest app. There is no registration form. The first message starts a conversation.
- Staff dashboard at /admin/guest-chat. The existing hotel administrator session is required.
- Staff should monitor the conversations list for follow-up requests. Reply outside chat using the guest’s preferred method. The guest dashboard cannot send chat replies. A public staff reply in Chatwoot pauses Siriya (New) on that conversation.

## Managing guest information

Open **Live chat → Guest information** and select the brand before adding or editing an entry. The hotel retains its imported pages, including descriptions of hotel dining and spa services. Each other brand uses its website catalogue and its own published staff entries. An empty list means there are no staff entries for the brand yet. It can still answer from its catalogue. Updates to a venue do not update hotel pages or other venues.

Select a category, enter the guest-facing information and choose availability. Check **Published for guest answers** and save to make the entry available to Siriya (New). Leave it unchecked for a draft. Existing entries stay with their original brand. When adding an entry, changing the brand resets its category and publication checkbox. Use **Test Siriya (New)** to test the selected brand. Switching brands starts a fresh conversation.

## Installation and data

Apply the royal_guest_chat and venue_guest_information migrations to the hotel’s linked Supabase project. The migration adds restricted tables, a request budget, an idle-session schedule and a completion trigger. The production LINE path depends on the existing brand_line_outbox and deployed delivery worker.

Use the existing Supabase environment settings and a server-only OPENAI_API_KEY. OPENAI_CHAT_MODEL defaults to gpt-5.4 for writing replies. A separate gpt-5.4-mini call checks each draft before display. Both calls are billed for accepted generated replies. RPC_CHAT_HOURLY_LIMIT defaults to 300 model-eligible turns across the hotel. Individual sessions and network origins have separate burst limits. The bot needs its two server credentials, the hotel OpenAI key and service access to each site’s own menu endpoint. The former custom chat API is disabled when the Chatwoot bot credential exists.

Import website information with Node 24 or later:

```powershell
node scripts/import-guest-information.mjs
node --env-file=.env.local scripts/import-guest-information.mjs --apply
```

The first command checks the crawl. The second imports current pages, refreshes website-owned entries and preserves staff-edited records. Review and retire removed or outdated pages from the staff dashboard. Guest transcripts are separate from published knowledge and are never automatically promoted to public facts.

## Chatwoot channels

| Site | Website inbox | Knowledge |
| --- | --- | --- |
| Hotel | 167128 | Hotel essentials and published guest information |
| TWIST | 167360 | Dinner menu, hours, offers and festive checkout rules |
| Yan Long | 167361 | Published dishes, dim sum service and private rooms |
| Royal Wellness Spa | 167362 | Treatment durations, base prices, add-ons and hotel discount |

Siriya (New) uses the same knowledge on the following verified Chatwoot inboxes in account 203140.

| Brand | Facebook Messenger | LINE |
| --- | --- | --- |
| Hotel | 167171, Weddings 167166 | 167259, Sales 167227, Weddings 167228 |
| TWIST | 167167 | 167275 |
| Yan Long | 167170 | 167221 |
| Royal Wellness Spa | 167169 | No connected inbox |

Keep new channels out of the allowlist until their business is verified. The chatwoot_channels migration records the originating channel on summaries and callback alerts. Private tests use the website catalogues. The original webhook path and credential variable names stay stable. The webhook at /api/chatwoot/lisa verifies the signature and timestamp. Keep LISA_CHATWOOT_BOT and LISA_CHATWOOT_SIGNING in sensitive Vercel production settings. The site identifiers embedded in the official SDK are public. Each non-hotel site serves its own /api/lisa-menu to the hotel server with a separate service key. Menu requests contain no guest information. Keep the deployment sources for all four projects together when planning subsequent releases.

Leave channel greeting, automatic contact collection, email continuity and automatic human assignment off. In Chatwoot select Pending and All to see bot conversations. A human can take over by opening or assigning the conversation before responding. Siriya (New) does not transfer chats. Typing activity alone does not reliably indicate staff takeover. The guest dashboard is a secondary record of Siriya (New)’s exchanges and follow-ups. Chatwoot is the authoritative conversation.

## LINE

Apply the lisa_follow_up_alerts and lisa_chat_summaries migrations and deploy the shared LINE worker before activating the website bot changes. The connected production inboxes queue a callback alert for RPC Notification once Siriya (New) records a specific request and a validated reply contact. The guest keeps chatting with Siriya (New). Staff reply separately and mark the follow-up handled in Live chat.

Each new Siriya (New) session with a guest message also queues one chat summary at closure. A verified resolved event or a public staff reply closes the session. Otherwise the idle schedule closes it after 30 minutes. Returning after closure starts a new discussion. Empty sessions, past chats, Test Siriya (New) and preview deployments are excluded. A summary is informational and does not create another callback.

Apply the guest_reply_details migration before deploying the chat service. A guest reporting lost property can leave their own name and one contact method for staff to check and reply. Do not collect identity documents or reveal third-party records. The immediate alert and closing summary show supplied details separately from the summary text. Use the indicated reply method. A summary with no guest information means there are no supplied details for staff to use. Never infer a phone number from an ID or an account profile.

The summary worker uses its current job ID and temporary lease to call the production /api/chatwoot/summary route. That route reads only the matching closed chat and summarizes the guest's questions and Siriya (New)'s replies in English. After repeated model failures staff receive a notice to check the conversation in Chatwoot. The queue freezes the Flex payload before sending and retries with the same LINE retry key. For a fictional local preview run node scripts/preview-line.mjs --guest-chat and node scripts/serve-line-preview.cjs 3049, then open http://127.0.0.1:3049/chat.

The worker checks the DirectLine bot and RPC Notification group against LINE_LISA_DESTINATION_SHA256 (SHA-256 of the bot user ID, a colon and the group ID) before each push. Use the authenticated GET /verify-follow-ups on brand-line-notifications to verify without sending. The shared worker polls every minute. Check brand_line_outbox by source_table rpc_guest_chats and request_id beginning with the chat UUID. A provider receipt means LINE accepted the alert. It does not mark the guest request handled. Keep test sends separate and obtain approval for the exact localhost preview first.

## Verification before public launch

Check the site at narrow mobile, tablet and desktop widths with cookie consent outstanding. Start a conversation, minimize, reload and resume. Check the staff transcript and follow-up status. Try a question with a published answer, an off-topic question, a private booking question and a request for tonight’s availability. Confirm the model key works in the target environment. Verify the intended LINE destination without sending, and obtain approval before any actual test notification.

The widget resumes on the same browser. Hotel staff can read contact details in the protected dashboard. Retention of transcripts follows the hotel’s database operation and deletion process. Production should adopt its own retention period before collecting guest data at scale.
