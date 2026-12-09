import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-bytesaver-webhook-secret',
}

type Reservation = {
  id: string
  buyer_id: string
  seller_id: string
  item_name?: string | null
  status?: string | null
  buyer_approved_at?: string | null
  seller_approved_at?: string | null
}

type WebhookPayload = {
  type?: string
  table?: string
  record?: Reservation
  old_record?: Reservation
}

type Notice = { userId: string; title: string; message: string; reservationId: string }

function noticesFor(payload: WebhookPayload): Notice[] {
  const current = payload.record
  if (!current?.id || !current.buyer_id || !current.seller_id) return []
  const old = payload.old_record
  const item = current.item_name?.trim() || 'your item'
  const make = (userId: string, title: string, message: string): Notice => ({ userId, title, message, reservationId: current.id })

  if (payload.type === 'INSERT') return [
    make(current.seller_id, 'New reservation', `A buyer started a reservation for ${item}.`),
    make(current.buyer_id, 'Reservation started', `Your reservation for ${item} is awaiting payment confirmation.`),
  ]
  if (payload.type !== 'UPDATE' || !old) return []

  if (current.status !== old.status) {
    const statusNotices: Record<string, [string, string]> = {
      reserved: ['Reservation fee confirmed', `The reservation fee for ${item} is confirmed. Coordinate item payment and handover.`],
      sold: ['Transaction complete', `Both parties confirmed the transaction for ${item}.`],
      expired: ['Reservation expired', `The reservation for ${item} has expired.`],
      failed: ['Checkout failed', `Checkout for ${item} could not be completed.`],
      payment_review: ['Payment needs review', `The reservation fee for ${item} is being reviewed.`],
    }
    const [title, message] = statusNotices[current.status || ''] || ['Reservation updated', `There is an update to the reservation for ${item}.`]
    return [make(current.buyer_id, title, message), make(current.seller_id, title, message)]
  }
  if (current.buyer_approved_at !== old.buyer_approved_at && current.buyer_approved_at) {
    return [make(current.seller_id, 'Buyer confirmed the transaction', `The buyer confirmed ${item}. Confirm your side to complete the transaction.`)]
  }
  if (current.seller_approved_at !== old.seller_approved_at && current.seller_approved_at) {
    return [make(current.buyer_id, 'Seller confirmed the transaction', `The seller confirmed ${item}. Confirm your side to complete the transaction.`)]
  }
  return []
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders })

  const webhookSecret = Deno.env.get('PUSH_WEBHOOK_SECRET')
  if (!webhookSecret || request.headers.get('x-bytesaver-webhook-secret') !== webhookSecret) {
    return new Response('Unauthorized', { status: 401, headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')
  const vapidSubject = Deno.env.get('VAPID_SUBJECT')
  if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    return new Response('Push sender is not configured', { status: 500, headers: corsHeaders })
  }

  let payload: WebhookPayload
  try { payload = await request.json() } catch { return new Response('Invalid JSON', { status: 400, headers: corsHeaders }) }
  if (payload.table !== 'listing_reservations') return new Response('Ignored table', { status: 200, headers: corsHeaders })
  const notices = noticesFor(payload)
  if (!notices.length) return new Response('No notification required', { status: 200, headers: corsHeaders })

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)
  const results = await Promise.allSettled(notices.map(async (notice) => {
    const { data: subscriptions, error } = await admin
      .from('push_subscriptions')
      .select('endpoint,p256dh,auth')
      .eq('user_id', notice.userId)
    if (error) throw error
    await Promise.all((subscriptions || []).map(async (subscription) => {
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, JSON.stringify({
          title: notice.title,
          message: notice.message,
          reservation_id: notice.reservationId,
          url: `/reservations?reservation=${encodeURIComponent(notice.reservationId)}`,
        }))
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await admin.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
          return
        }
        throw error
      }
    }))
  }))
  const failures = results.filter((result) => result.status === 'rejected')
  if (failures.length) {
    console.error('Some push notifications failed', failures)
    return new Response(`Failed to send ${failures.length} notification group(s)`, { status: 500, headers: corsHeaders })
  }
  return new Response(JSON.stringify({ sent: notices.length }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
})
