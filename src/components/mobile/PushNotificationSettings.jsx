import React, { useEffect, useState } from 'react'
import { BellRing, Check, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import './pushNotificationSettings.css'

function decodeKey(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const decoded = window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0))
}

function subscriptionRow(subscription, userId) {
  const json = subscription.toJSON()
  return {
    user_id: userId,
    endpoint: json.endpoint,
    p256dh: json.keys?.p256dh,
    auth: json.keys?.auth,
  }
}

export default function PushNotificationSettings({ userId }) {
  const [status, setStatus] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const supported = typeof window !== 'undefined'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window

  useEffect(() => {
    let active = true
    async function load() {
      if (!supported || !supabase || !userId) {
        if (active) setStatus('unsupported')
        return
      }
      try {
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        if (subscription) {
          const { error } = await supabase.from('push_subscriptions').upsert(subscriptionRow(subscription, userId), { onConflict: 'endpoint' })
          if (error) throw error
        }
        if (active) setStatus(subscription ? 'enabled' : 'disabled')
      } catch {
        if (active) setStatus('error')
      }
    }
    load()
    return () => { active = false }
  }, [supported, userId])

  async function toggle() {
    setBusy(true)
    setMessage('')
    try {
      const registration = await navigator.serviceWorker.ready
      const current = await registration.pushManager.getSubscription()
      if (current) {
        const endpoint = current.endpoint
        await current.unsubscribe()
        const { error } = await supabase.from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', endpoint)
        if (error) throw error
        setStatus('disabled')
        return
      }

      if (Notification.permission === 'denied') {
        setMessage('Notifications are blocked in your browser settings. Allow them there, then try again.')
        return
      }
      const permission = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()
      if (permission !== 'granted') {
        setMessage('Allow notifications to receive reservation updates while ByteSaver is closed.')
        return
      }
      const publicKey = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY
      if (!publicKey) throw new Error('Push notifications are not configured yet.')
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) })
      const { error } = await supabase.from('push_subscriptions').upsert(subscriptionRow(subscription, userId), { onConflict: 'endpoint' })
      if (error) {
        await subscription.unsubscribe()
        throw error
      }
      setStatus('enabled')
      setMessage('')
    } catch (error) {
      setMessage(error?.message || 'Unable to update notification settings. Please try again.')
      setStatus('error')
    } finally {
      setBusy(false)
    }
  }

  if (status === 'unsupported') return <p className="push-settings-help">Push notifications are not available in this browser. On iPhone, add ByteSaver to your Home Screen and open it there first.</p>

  return (
    <div className="push-settings">
      <BellRing className="push-settings-icon" aria-hidden="true" />
      <div className="push-settings-copy">
        <strong>Reservation alerts</strong>
        <span>{busy ? 'Saving your preference…' : status === 'enabled' ? 'Enabled on this device' : status === 'loading' ? 'Checking this device…' : status === 'error' ? 'Could not enable alerts' : 'Get updates even when ByteSaver is closed'}</span>
        {message && <span className="push-settings-message" role="status">{message}</span>}
      </div>
      <label className="push-switch">
        <input
          type="checkbox"
          role="switch"
          aria-label="Enable reservation alerts"
          checked={status === 'enabled'}
          disabled={busy || status === 'loading'}
          onChange={toggle}
        />
        <span className="push-switch-track" aria-hidden="true">
          <span className="push-switch-knob">
            <X className="push-switch-off" />
            <Check className="push-switch-on" />
          </span>
        </span>
      </label>
    </div>
  )
}
