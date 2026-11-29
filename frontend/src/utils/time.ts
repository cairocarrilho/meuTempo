import type { WorkSession } from '../types'

export function getSessionDuration(session: WorkSession, now = Date.now()): number {
  if (session.status === 'running' && session.segment_started_at) {
    return session.elapsed_seconds + Math.max(
      0,
      Math.floor((now - new Date(session.segment_started_at).getTime()) / 1000),
    )
  }
  return session.elapsed_seconds
}

export function formatDuration(totalSeconds: number, showSeconds = false): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  const paddedHours = String(hours).padStart(2, '0')
  const paddedMinutes = String(minutes).padStart(2, '0')

  return showSeconds
    ? `${paddedHours}:${paddedMinutes}:${String(remainingSeconds).padStart(2, '0')}`
    : hours > 0
      ? `${hours}h ${String(minutes).padStart(2, '0')}min`
      : `${minutes}min`
}
