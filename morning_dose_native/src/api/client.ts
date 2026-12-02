/*
Small HTTP helpers for talking to the Flask backend.
Every topic adapter in this folder goes through these, so error handling
and the backend URL live in one place.
Ported from morning_dose/src/api/client.ts.

Author: Jamareon Davis
Creation Date: 2026-11-06
*/
import { platform } from './config'

export class BackendError extends Error {}

const backendDown = () =>
  `Can't reach the backend${platform.apiBase ? ` at ${platform.apiBase}` : ''}. ` +
  `Is backend.py running on port 5000? ${platform.offlineHint}`.trim()

/** POST a JSON body and return the parsed JSON response. */
export async function postJSON<T>(path: string, body: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${platform.apiBase}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new BackendError(backendDown())
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // backend.py returns {"error": "..."} on failure
    if (data?.error) throw new BackendError(data.error)
    throw new BackendError(res.status >= 500 ? backendDown() : `Backend returned ${res.status}`)
  }
  return data as T
}

/**
 * Call the generic poll route: POST /api/poll {"poller": name, ...preferences}
 * Use this for any poller registered in POLLER_FILES in backend.py.
 */
export function pollBackend<T>(poller: string, preferences: Record<string, unknown> = {}): Promise<T> {
  return postJSON<T>('/api/poll', { poller, ...preferences })
}
