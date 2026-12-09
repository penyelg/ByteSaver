# Web push setup

The account page includes a per-device **Reservation alerts** control. Push delivery also needs a VAPID key pair, the migration below, a deployed Edge Function, and a Supabase Database Webhook. The VAPID private key and webhook secret must only be stored in Supabase Function secrets; only the public VAPID key belongs in the frontend build.

## 1. Generate keys

Run `npx web-push generate-vapid-keys` to create a VAPID pair. Generate a separate random webhook secret, for example with PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 2. Apply the migration manually

Run `supabase/migrations/20261206110000_web_push_subscriptions.sql` in the Supabase SQL Editor. It creates an RLS-protected table for each signed-in user’s device subscriptions and enables old-row data for reservation update webhooks.

## 3. Configure and deploy the sender

Set the edge function secrets (use your generated values and a real support email for the VAPID subject):

```sh
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com PUSH_WEBHOOK_SECRET=...
supabase functions deploy push-notifications --no-verify-jwt
```

The function checks `x-bytesaver-webhook-secret` itself. Do not expose the service-role key or private VAPID key to the browser.

## 4. Add a Database Webhook

In Supabase **Database → Webhooks**, create a webhook for `public.listing_reservations`, select **Insert** and **Update**, and use this URL:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/push-notifications
```

Add headers `Content-Type: application/json` and `x-bytesaver-webhook-secret: <the same generated secret>`. The update payload needs both `record` and `old_record`; the migration sets `REPLICA IDENTITY FULL` for that table. The function ignores updates that do not change reservation status or a party’s transaction approval.

## 5. Configure and rebuild the frontend

Add `VITE_WEB_PUSH_PUBLIC_KEY=<your VAPID public key>` to the deployment’s frontend build environment (and to `.env.local` for local development), then rebuild/redeploy the site. The production site must use HTTPS. Never commit real keys.

Each buyer or seller enables alerts on each device from **Account → Reservation alerts**. On iPhone/iPad, first install ByteSaver from Safari’s **Share → Add to Home Screen**, open the installed app, then enable alerts in Account. Desktop and Android users can enable them from a supported browser directly.
