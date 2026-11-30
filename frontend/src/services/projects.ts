import { supabase } from '../lib/supabase'
import type { Project } from '../types'

function getClient() {
  if (!supabase) throw new Error('Supabase não está configurado.')
  return supabase
}

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await getClient()
    .from('projects')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data
}

export async function createProject(name: string, description = ''): Promise<Project> {
  const client = getClient()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError) throw userError
  if (!userData.user) throw new Error('Sua sessão expirou. Entre novamente.')

  const { data, error } = await client
    .from('projects')
    .insert({
      user_id: userData.user.id,
      name: name.trim(),
      description: description.trim() || null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}
