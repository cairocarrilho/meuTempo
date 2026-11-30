import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Coffee,
  Command,
  FolderKanban,
  LogOut,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import AuthScreen from './components/AuthScreen'
import HistoryScreen from './components/HistoryScreen'
import ProjectsScreen from './components/ProjectsScreen'
import { supabase } from './lib/supabase'
import {
  createSession,
  finishSession,
  getAllSessions,
  getSessions,
  pauseSession,
  resumeSession,
  SESSIONS_PAGE_SIZE,
} from './services/sessions'
import { createProject, getProjects } from './services/projects'
import type { Project, WorkSession } from './types'
import { getErrorMessage } from './utils/errors'
import { formatDuration, getSessionDuration } from './utils/time'
import './App.css'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

type AppPage = 'dashboard' | 'projects' | 'history'

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [sessions, setSessions] = useState<WorkSession[]>([])
  const [allSessions, setAllSessions] = useState<WorkSession[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [nextSessionsOffset, setNextSessionsOffset] = useState(0)
  const [hasMoreSessions, setHasMoreSessions] = useState(false)
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [loadingMoreSessions, setLoadingMoreSessions] = useState(false)
  const [currentPage, setCurrentPage] = useState<AppPage>('dashboard')
  const [description, setDescription] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [projectName, setProjectName] = useState('')
  const [now, setNow] = useState(Date.now())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message)
      setUser(data.session?.user ?? null)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setSessions([])
      setAllSessions([])
      setProjects([])
      setSelectedProjectId(null)
      setNextSessionsOffset(0)
      setHasMoreSessions(false)
      setCurrentPage('dashboard')
      setAuthLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const refreshSessions = useCallback(async () => {
    if (!user || !supabase) return
    setSessionsLoading(true)
    setError('')
    try {
      const loadedSessions = await getSessions()
      setSessions(loadedSessions)
      setNextSessionsOffset(loadedSessions.length)
      setHasMoreSessions(loadedSessions.length === SESSIONS_PAGE_SIZE)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Não foi possível carregar as sessões.'))
    } finally {
      setSessionsLoading(false)
    }
  }, [user])

  const loadMoreSessions = useCallback(async () => {
    if (!user || !supabase || !hasMoreSessions || loadingMoreSessions) return
    setLoadingMoreSessions(true)
    setError('')
    try {
      const nextSessions = await getSessions(nextSessionsOffset)
      setSessions((current) => {
        const existingIds = new Set(current.map((session) => session.id))
        return [...current, ...nextSessions.filter((session) => !existingIds.has(session.id))]
          .sort((a, b) => b.started_at.localeCompare(a.started_at))
      })
      setNextSessionsOffset((current) => current + nextSessions.length)
      setHasMoreSessions(nextSessions.length === SESSIONS_PAGE_SIZE)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Não foi possível carregar mais sessões.'))
    } finally {
      setLoadingMoreSessions(false)
    }
  }, [hasMoreSessions, loadingMoreSessions, nextSessionsOffset, user])

  useEffect(() => {
    if (user) void refreshSessions()
  }, [user, refreshSessions])

  const refreshProjects = useCallback(async () => {
    if (!user || !supabase) return
    try {
      const [loadedProjects, loadedSessions] = await Promise.all([
        getProjects(),
        getAllSessions(),
      ])
      setProjects(loadedProjects)
      setAllSessions(loadedSessions)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Não foi possível carregar os projetos.'))
    }
  }, [user])

  useEffect(() => {
    if (user) void refreshProjects()
  }, [user, refreshProjects])

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const activeSession = sessions.find((session) => session.status !== 'completed') ?? null
  const todaySessions = useMemo(() => {
    const today = new Date().toDateString()
    return sessions.filter((session) => new Date(session.started_at).toDateString() === today)
  }, [sessions])
  const todaySeconds = todaySessions.reduce(
    (total, session) => total + getSessionDuration(session, now),
    0,
  )
  const weekSessions = sessions.filter((session) => {
    const started = new Date(session.started_at)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return started >= weekAgo
  })
  const weekSeconds = weekSessions.reduce(
    (total, session) => total + getSessionDuration(session, now),
    0,
  )
  const chartDays = useMemo(() => {
    const dayLabels = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - (6 - index))
      const seconds = sessions
        .filter((session) => new Date(session.started_at).toDateString() === date.toDateString())
        .reduce((total, session) => total + getSessionDuration(session, now), 0)
      return { label: dayLabels[date.getDay()], seconds }
    })
    const maximum = Math.max(...days.map((day) => day.seconds), 1)
    return days.map((day) => ({
      ...day,
      height: day.seconds ? Math.max(12, Math.round((day.seconds / maximum) * 92)) : 5,
    }))
  }, [sessions, now])
  const timerSeconds = activeSession ? getSessionDuration(activeSession, now) : 0

  async function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const task = description.trim()
    if (!task || activeSession) return
    await runAction(async () => {
      const session = await createSession(task, selectedProjectId)
      setSessions((current) => [session, ...current])
      setAllSessions((current) => [session, ...current])
      setNextSessionsOffset((current) => current + 1)
      setDescription('')
      setNotice('Sessão iniciada. Bom trabalho!')
    })
  }

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = projectName.trim()
    if (!name) return
    await runAction(async () => {
      const project = await createProject(name, projectDescription)
      setProjects((current) => [...current, project].sort((a, b) => a.name.localeCompare(b.name)))
      setSelectedProjectId(project.id)
      setProjectName('')
      setProjectDescription('')
      setNotice(`Projeto "${project.name}" criado.`)
    })
  }

  async function handlePause() {
    if (!activeSession) return
    await runAction(async () => {
      const updated = await pauseSession(activeSession)
      replaceSession(updated)
      setNotice('Sessão pausada.')
    })
  }

  async function handleResume() {
    if (!activeSession) return
    await runAction(async () => {
      const updated = await resumeSession(activeSession)
      replaceSession(updated)
      setNotice('Sessão retomada.')
    })
  }

  async function handleFinish() {
    if (!activeSession) return
    await runAction(async () => {
      const updated = await finishSession(activeSession)
      replaceSession(updated)
      setNotice('Sessão finalizada e salva.')
    })
  }

  function replaceSession(updated: WorkSession) {
    setSessions((current) =>
      current
        .map((session) => (session.id === updated.id ? updated : session))
        .sort((a, b) => b.started_at.localeCompare(a.started_at)),
    )
    setAllSessions((current) =>
      current
        .map((session) => (session.id === updated.id ? updated : session))
        .sort((a, b) => b.started_at.localeCompare(a.started_at)),
    )
  }

  async function runAction(action: () => Promise<void>) {
    setSaving(true)
    setError('')
    try {
      await action()
    } catch (caught) {
      setError(getErrorMessage(caught, 'Algo deu errado. Tente novamente.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    const client = supabase
    if (!client) return
    await runAction(async () => {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) throw signOutError
    })
  }

  function navigateTo(page: AppPage) {
    setCurrentPage(page)
    if (page === 'dashboard') void refreshProjects()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!supabase) {
    return (
      <div className="setup-screen">
        <div className="setup-card">
          <div className="brand-mark"><Clock3 size={22} /></div>
          <span className="eyebrow">QUASE LÁ</span>
          <h1>Conecte seu Supabase</h1>
          <p>Adicione as credenciais do projeto no arquivo <code>frontend/.env</code> para começar a registrar suas horas.</p>
          
          <p className="setup-footnote">Depois, execute o script <code>supabase/schema.sql</code> no SQL Editor do seu projeto.</p>
        </div>
      </div>
    )
  }

  if (authLoading) {
    return <div className="loading-screen"><div className="loader" />Carregando seu espaço...</div>
  }

  if (!user) return <AuthScreen />

  const initials = (user.email ?? 'D').slice(0, 1).toUpperCase()
  const history = sessions.filter((session) => session.status === 'completed')

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Hora, início">
          <span className="brand-mark"><Clock3 size={19} strokeWidth={2.2} /></span>
          <span>hora<span className="brand-dot">.</span></span>
        </a>

        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <button className="workspace-switcher">
          <span className="workspace-avatar">D</span>
          <span className="workspace-copy"><strong>Meu espaço</strong><small>Plano pessoal</small></span>
          <ChevronDown size={15} />
        </button>

        <div className="sidebar-label">MENU</div>
        <nav className="sidebar-nav" aria-label="Menu principal">
          <button className={`nav-link ${currentPage === 'dashboard' ? 'selected' : ''}`} onClick={() => navigateTo('dashboard')} aria-current={currentPage === 'dashboard' ? 'page' : undefined}>
            <Command size={17} /> Painel
          </button>
          <button className={`nav-link ${currentPage === 'history' ? 'selected' : ''}`} onClick={() => navigateTo('history')} aria-current={currentPage === 'history' ? 'page' : undefined}>
            <CalendarDays size={17} /> Histórico
          </button>
          <button className={`nav-link ${currentPage === 'projects' ? 'selected' : ''}`} onClick={() => navigateTo('projects')} aria-current={currentPage === 'projects' ? 'page' : undefined}>
            <FolderKanban size={17} /> Projetos
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Sparkles size={16} /></span>
            <strong>Pequenos passos,<br />grandes entregas.</strong>
            <p>Acompanhe seu foco, uma sessão de cada vez.</p>
          </div>
          <button className="nav-link help-link" onClick={() => setNotice('Suas sessões são privadas e salvas na sua conta.')}>
            <CircleHelp size={17} /> Ajuda
          </button>
          <div className="sidebar-profile">
            <span className="profile-avatar">{initials}</span>
            <span className="profile-copy"><strong>{user.email?.split('@')[0]}</strong><small>{user.email}</small></span>
            <button className="icon-button logout-button" title="Sair" onClick={() => void handleSignOut()}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content" id="painel">
        <header className="topbar">
          <div className="breadcrumb"><span>Meu espaço</span><span className="breadcrumb-slash">/</span><strong>{currentPage === 'dashboard' ? 'Painel' : currentPage === 'projects' ? 'Projetos' : 'Histórico'}</strong></div>
          <div className="topbar-right">
            <span className="today-date"><CalendarDays size={15} />{new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</span>
            <span className="topbar-avatar">{initials}</span>
          </div>
        </header>

        {currentPage === 'dashboard' ? (
        <div className="dashboard">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="live-dot" /> SEU ESPAÇO DE FOCO</div>
              <h1>Bom trabalho<span className="title-period">.</span></h1>
              <p className="welcome-subtitle">Cada hora conta. Vamos nessa?</p>
            </div>
            <div className="date-chip"><CalendarDays size={16} />{dateFormatter.format(new Date())}</div>
          </section>

          {error && <div className="alert error-alert" role="alert">{error}</div>}
          {notice && <div className="alert success-alert" role="status"><Check size={16} />{notice}</div>}

          <section className="overview-grid" aria-label="Resumo de horas">
            <article className="stat-card">
              <div className="stat-heading"><span className="stat-icon purple"><Clock3 size={17} /></span><span>FOCO DE HOJE</span><MoreHorizontal size={18} className="stat-more" /></div>
              <strong className="stat-value">{formatDuration(todaySeconds)}</strong>
              <span className="stat-note">{todaySessions.length ? `${todaySessions.length} ${todaySessions.length === 1 ? 'sessão registrada' : 'sessões registradas'}` : 'Seu dia começa com um passo'}</span>
              <div className="stat-accent accent-purple" />
            </article>
            <article className="stat-card">
              <div className="stat-heading"><span className="stat-icon mint"><CalendarDays size={17} /></span><span>ÚLTIMOS 7 DIAS</span><MoreHorizontal size={18} className="stat-more" /></div>
              <strong className="stat-value">{formatDuration(weekSeconds)}</strong>
              <span className="stat-note">{weekSessions.length} {weekSessions.length === 1 ? 'sessão registrada' : 'sessões registradas'}</span>
              <div className="stat-accent accent-mint" />
            </article>
            <article className="stat-card stat-card-tip">
              <div className="stat-heading"><span className="stat-icon peach"><Sparkles size={17} /></span><span>LEMBRETE DO DIA</span></div>
              <strong className="tip-title">Foco no que<br />faz a diferença.</strong>
              <span className="stat-note">Uma tarefa por vez, sem pressa.</span>
              <div className="tip-sparkle"><Sparkles size={52} /></div>
            </article>
          </section>

          <section className="work-area">
            <article className="timer-card">
              <div className="timer-card-top">
                <div>
                  <div className="section-kicker"><span className={`status-pip ${activeSession?.status ?? 'idle'}`} />{activeSession ? activeSession.status === 'paused' ? 'SESSÃO PAUSADA' : 'SESSÃO EM ANDAMENTO' : 'PRONTO PARA COMEÇAR'}</div>
                  <h2>{activeSession ? activeSession.description : 'O que vamos construir?'}</h2>
                </div>
                <span className="timer-clock-icon"><Clock3 size={20} /></span>
              </div>

              <div className={`timer-display ${activeSession?.status === 'running' ? 'is-running' : ''}`} aria-live="polite">
                {formatDuration(timerSeconds, true)}
              </div>

              {activeSession ? (
                <div className="session-meta">
                  <span><Play size={13} /> Iniciada às {timeFormatter.format(new Date(activeSession.started_at))}</span>
                  {activeSession.status === 'paused' && activeSession.paused_at && <span><Coffee size={13} /> Pausada às {timeFormatter.format(new Date(activeSession.paused_at))}</span>}
                </div>
              ) : (
                <p className="timer-hint">Descreva sua tarefa e inicie o contador.</p>
              )}

              {!activeSession ? (
                <form className="start-form" onSubmit={(event) => void handleStart(event)}>
                  <div className="project-picker">
                    <label htmlFor="project-selection">
                      <FolderKanban size={13} />
                      Projeto
                    </label>
                    <select
                      id="project-selection"
                      className="project-select"
                      value={selectedProjectId ?? ''}
                      onChange={(event) => setSelectedProjectId(event.target.value || null)}
                    >
                      <option value="">Sem projeto</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>{project.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="task-input-row">
                    <label className="sr-only" htmlFor="task-description">Descreva o que está fazendo</label>
                    <input
                      id="task-description"
                      maxLength={120}
                      placeholder="Ex.: Feature de WhatsApp"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      required
                    />
                    <button className="primary-button start-button" type="submit" disabled={!description.trim() || saving}>
                      <Play size={16} fill="currentColor" />{saving ? 'Iniciando...' : 'Iniciar sessão'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="timer-actions">
                  {activeSession.status === 'running' ? (
                    <button className="secondary-button" onClick={() => void handlePause()} disabled={saving}><Pause size={16} fill="currentColor" /> Pausar</button>
                  ) : (
                    <button className="primary-button" onClick={() => void handleResume()} disabled={saving}><Play size={16} fill="currentColor" /> Retomar</button>
                  )}
                  <button className="finish-button" onClick={() => void handleFinish()} disabled={saving}><Square size={14} fill="currentColor" /> Finalizar sessão</button>
                </div>
              )}
              <div className="timer-footer"><span><span className="secure-dot" /> Seus registros são privados</span><span>O tempo continua salvo ao sair</span></div>
            </article>

            <article className="insight-card">
              <div className="insight-header"><div><div className="section-kicker">VISÃO GERAL</div><h2>Seu ritmo</h2></div><span className="insight-icon"><ArrowUpRight size={17} /></span></div>
              <div className="insight-highlight">
                <span>Foco acumulado hoje</span>
                <strong>{formatDuration(todaySeconds)}</strong>
                <small><span className="trend-badge"><ArrowUpRight size={12} /> em andamento</span> cada minuto importa</small>
              </div>
              <div className="mini-chart" aria-label="Atividade dos últimos sete dias">
                {chartDays.map((day, index) => (
                  <div className="chart-column" key={index}>
                    <span className={`chart-bar ${index === 6 ? 'chart-today' : ''}`} style={{ height: `${day.height}%` }} />
                    <small>{day.label}</small>
                  </div>
                ))}
              </div>
              <div className="insight-footer"><span>Últimos 7 dias</span><span><ArrowDownRight size={13} /> Visão semanal</span></div>
            </article>
          </section>

          <section className="history-section" id="historico">
            <div className="history-heading">
              <div><div className="section-kicker">SUAS ATIVIDADES</div><h2>Últimas sessões</h2></div>
              <div className="history-heading-actions">
                <button className="text-button" onClick={() => navigateTo('history')}>Ver histórico <ArrowUpRight size={15} /></button>
                <button className="text-button" onClick={() => void refreshSessions()} disabled={sessionsLoading}>
                  {sessionsLoading ? 'Atualizando...' : 'Atualizar'} <RefreshCw size={14} />
                </button>
              </div>
            </div>
            {history.length ? (
              <div className="history-table-wrap">
                <table className="history-table">
                  <thead><tr><th>TAREFA</th><th>DATA</th><th>HORÁRIO</th><th>DURAÇÃO</th><th>STATUS</th></tr></thead>
                  <tbody>
                    {history.slice(0, 8).map((session) => (
                      <tr key={session.id}>
                        <td><span className="task-marker"><Check size={13} /></span><strong>{session.description}</strong></td>
                        <td>{dateFormatter.format(new Date(session.started_at))}</td>
                        <td>{timeFormatter.format(new Date(session.started_at))}{session.ended_at && ` — ${timeFormatter.format(new Date(session.ended_at))}`}</td>
                        <td><strong className="duration-cell">{formatDuration(getSessionDuration(session, now))}</strong></td>
                        <td><span className="completed-pill"><span /> Concluída</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-history">
                <span className="empty-icon"><Clock3 size={20} /></span>
                <strong>{sessionsLoading ? 'Carregando suas sessões...' : 'Sua primeira sessão começa agora'}</strong>
                <span>{sessionsLoading ? 'Buscando seus registros salvos.' : 'Quando finalizar uma sessão, ela aparecerá aqui.'}</span>
                {!sessionsLoading && <button onClick={() => document.getElementById('task-description')?.focus()}><Plus size={14} /> Começar uma tarefa</button>}
              </div>
            )}
          </section>
          <footer className="page-footer"><span>Feito para respeitar seu tempo <span className="footer-heart">♥</span></span><span>Hora. · Seu tempo, com intenção.</span></footer>
        </div>
        ) : currentPage === 'projects' ? (
          <div className="dashboard">
            {error && <div className="alert error-alert" role="alert">{error}</div>}
            {notice && <div className="alert success-alert" role="status"><Check size={16} />{notice}</div>}
            <ProjectsScreen
              projects={projects}
              sessions={allSessions}
              now={now}
              projectName={projectName}
              projectDescription={projectDescription}
              saving={saving}
              onProjectNameChange={setProjectName}
              onProjectDescriptionChange={setProjectDescription}
              onCreateProject={(event) => void handleCreateProject(event)}
              onGoToDashboard={() => navigateTo('dashboard')}
            />
            <footer className="page-footer"><span>Feito para respeitar seu tempo <span className="footer-heart">♥</span></span><span>Hora. · Seu tempo, com intenção.</span></footer>
          </div>
        ) : (
          <div className="dashboard">
            {error && <div className="alert error-alert" role="alert">{error}</div>}
            {notice && <div className="alert success-alert" role="status"><Check size={16} />{notice}</div>}
            <HistoryScreen
              sessions={sessions}
              now={now}
              loading={sessionsLoading}
              loadingMore={loadingMoreSessions}
              hasMore={hasMoreSessions}
              onRefresh={() => void refreshSessions()}
              onLoadMore={() => void loadMoreSessions()}
              onGoToDashboard={() => navigateTo('dashboard')}
            />
            <footer className="page-footer"><span>Feito para respeitar seu tempo <span className="footer-heart">♥</span></span><span>Hora. · Seu tempo, com intenção.</span></footer>
          </div>
        )}
      </main>
      {saving && <div className="saving-indicator"><div className="loader small-loader" /> Salvando sessão</div>}
    </div>
  )
}

export default App
