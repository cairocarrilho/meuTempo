import { supabase } from '../lib/supabase'
import type { Database, WorkSession } from '../types'

export const SESSIONS_PAGE_SIZE = 50

function getClient() {
  if (!supabase) throw new Error('Supabase não está configurado.')
  return supabase
}

export async function getSessions(offset = 0): Promise<WorkSession[]> {
  const { data, error } = await getClient()
    .from('work_sessions')
    .select('*')
    .order('started_at', { ascending: false })
    .range(offset, offset + SESSIONS_PAGE_SIZE - 1)

  if (error) throw error
  return data
}

export async function getAllSessions(): Promise<WorkSession[]> {
  const { data, error } = await getClient()
    .from('work_sessions')
    .select('*')
    .order('started_at', { ascending: false })

  if (error) throw error
  return data
}

export async function createSession(description: string, projectId: string | null = null): Promise<WorkSession> {
  const client = getClient()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError) throw userError
  if (!userData.user) throw new Error('Sua sessão expirou. Entre novamente.')

  const startedAt = new Date().toISOString()
  const { data, error } = await client
    .from('work_sessions')
    .insert({
      user_id: userData.user.id,
      description,
      started_at: startedAt,
      segment_started_at: startedAt,
      paused_at: null,
      ended_at: null,
      status: 'running',
      elapsed_seconds: 0,
      project_id: projectId,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function pauseSession(session: WorkSession): Promise<WorkSession> {
  if (session.status !== 'running' || !session.segment_started_at) {
    throw new Error('Esta sessão não está em andamento.')
  }
  const pausedAt = new Date()
  const elapsedSeconds =
    session.elapsed_seconds +
    Math.max(0, Math.floor((pausedAt.getTime() - new Date(session.segment_started_at).getTime()) / 1000))

  return updateSession(session.id, {
    status: 'paused',
    elapsed_seconds: elapsedSeconds,
    paused_at: pausedAt.toISOString(),
    segment_started_at: null,
  })
}

export async function resumeSession(session: WorkSession): Promise<WorkSession> {
  if (session.status !== 'paused') throw new Error('Esta sessão não está pausada.')
  return updateSession(session.id, {
    status: 'running',
    paused_at: null,
    segment_started_at: new Date().toISOString(),
  })
}

export async function finishSession(session: WorkSession): Promise<WorkSession> {
  if (session.status === 'completed') throw new Error('Esta sessão já foi finalizada.')
  const endedAt = new Date()
  const elapsedSeconds =
    session.elapsed_seconds +
    (session.status === 'running' && session.segment_started_at
      ? Math.max(0, Math.floor((endedAt.getTime() - new Date(session.segment_started_at).getTime()) / 1000))
      : 0)

  return updateSession(session.id, {
    status: 'completed',
    elapsed_seconds: elapsedSeconds,
    ended_at: endedAt.toISOString(),
    paused_at: null,
    segment_started_at: null,
  })
}

async function updateSession(id: string, values: Database['public']['Tables']['work_sessions']['Update']) {
  const { data, error } = await getClient()
    .from('work_sessions')
    .update(values)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}
