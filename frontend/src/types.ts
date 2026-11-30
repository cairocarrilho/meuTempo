export type SessionStatus = 'running' | 'paused' | 'completed'

export type Project = {
  id: string
  user_id: string
  name: string
  description: string | null
  created_at: string
}

export type WorkSession = {
  id: string
  user_id: string
  description: string
  status: SessionStatus
  started_at: string
  segment_started_at: string | null
  paused_at: string | null
  ended_at: string | null
  elapsed_seconds: number
  project_id: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: Project
        Insert: Omit<Project, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<Project, 'id' | 'user_id' | 'created_at'>>
        Relationships: []
      }
      work_sessions: {
        Row: WorkSession
        Insert: Omit<WorkSession, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<WorkSession, 'id' | 'user_id' | 'created_at'>>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
