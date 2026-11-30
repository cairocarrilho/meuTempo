import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  RefreshCw,
  Search,
} from 'lucide-react'
import type { WorkSession } from '../types'
import { formatDuration, getSessionDuration } from '../utils/time'

type HistoryScreenProps = {
  sessions: WorkSession[]
  now: number
  loading: boolean
  loadingMore: boolean
  hasMore: boolean
  onRefresh: () => void
  onLoadMore: () => void
  onGoToDashboard: () => void
}

type PeriodFilter = 'all' | 'today' | 'week' | 'month'
type StatusFilter = 'all' | WorkSession['status']

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
})

const statusLabels: Record<WorkSession['status'], string> = {
  running: 'Em andamento',
  paused: 'Pausada',
  completed: 'Concluída',
}

function HistoryScreen({
  sessions,
  now,
  loading,
  loadingMore,
  hasMore,
  onRefresh,
  onLoadMore,
  onGoToDashboard,
}: HistoryScreenProps) {
  const [query, setQuery] = useState('')
  const [period, setPeriod] = useState<PeriodFilter>('all')
  const [status, setStatus] = useState<StatusFilter>('all')

  const filteredSessions = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase('pt-BR')
    const startOfPeriod = new Date(now)

    if (period === 'today') {
      startOfPeriod.setHours(0, 0, 0, 0)
    } else if (period === 'week') {
      startOfPeriod.setDate(startOfPeriod.getDate() - 7)
    } else if (period === 'month') {
      startOfPeriod.setDate(1)
      startOfPeriod.setHours(0, 0, 0, 0)
    }

    return sessions.filter((session) => {
      const startedAt = new Date(session.started_at)
      const matchesPeriod = period === 'all' || startedAt >= startOfPeriod
      const matchesStatus = status === 'all' || session.status === status
      const matchesQuery =
        !searchTerm || session.description.toLocaleLowerCase('pt-BR').includes(searchTerm)
      return matchesPeriod && matchesStatus && matchesQuery
    })
  }, [now, period, query, sessions, status])

  const filteredSeconds = filteredSessions.reduce(
    (total, session) => total + getSessionDuration(session, now),
    0,
  )
  const completedCount = filteredSessions.filter((session) => session.status === 'completed').length
  const filtersApplied = query.trim() !== '' || period !== 'all' || status !== 'all'

  function clearFilters() {
    setQuery('')
    setPeriod('all')
    setStatus('all')
  }

  return (
    <div className="history-page">
      <header className="history-page-heading">
        <div>
          <div className="eyebrow"><CalendarDays size={13} /> SEU TEMPO, EM PERSPECTIVA</div>
          <h1>Histórico de sessões<span className="title-period">.</span></h1>
          <p>Encontre uma tarefa e acompanhe o tempo que você dedicou a ela.</p>
        </div>
        <button className="history-back-button" onClick={onGoToDashboard}>
          <ArrowLeft size={15} /> Voltar ao painel
        </button>
      </header>

      <section className="history-summary" aria-label="Resumo do histórico filtrado">
        <article className="history-summary-card">
          <span className="history-summary-icon purple"><Clock3 size={17} /></span>
          <span className="history-summary-label">TEMPO NO PERÍODO</span>
          <strong>{formatDuration(filteredSeconds)}</strong>
        </article>
        <article className="history-summary-card">
          <span className="history-summary-icon mint"><Check size={17} /></span>
          <span className="history-summary-label">SESSÕES CONCLUÍDAS</span>
          <strong>{completedCount}</strong>
        </article>
        <article className="history-summary-card">
          <span className="history-summary-icon peach"><CalendarDays size={17} /></span>
          <span className="history-summary-label">REGISTROS CARREGADOS</span>
          <strong>{sessions.length}</strong>
        </article>
      </section>

      <section className="history-browser" aria-label="Lista de sessões">
        <div className="history-browser-heading">
          <div>
            <h2>Suas sessões</h2>
            <p>As mais recentes aparecem primeiro.</p>
          </div>
          <button className="history-refresh-button" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'refresh-spinning' : ''} />
            {loading ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>

        <div className="history-filters">
          <label className="history-search">
            <Search size={16} />
            <span className="sr-only">Buscar tarefa</span>
            <input
              type="search"
              placeholder="Buscar uma tarefa..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="history-select">
            <CalendarDays size={15} />
            <span className="sr-only">Filtrar por período</span>
            <select value={period} onChange={(event) => setPeriod(event.target.value as PeriodFilter)}>
              <option value="all">Todo o período</option>
              <option value="today">Hoje</option>
              <option value="week">Últimos 7 dias</option>
              <option value="month">Este mês</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <label className="history-select">
            <span className="sr-only">Filtrar por status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
              <option value="all">Todos os status</option>
              <option value="running">Em andamento</option>
              <option value="paused">Pausadas</option>
              <option value="completed">Concluídas</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>

        {filteredSessions.length > 0 ? (
          <>
            <div className="history-results-note">
              Exibindo {filteredSessions.length} de {sessions.length} sessões carregadas
            </div>
            <div className="history-full-table-wrap">
              <table className="history-full-table">
                <thead>
                  <tr>
                    <th>ATIVIDADE</th>
                    <th>DATA</th>
                    <th>INÍCIO</th>
                    <th>FIM</th>
                    <th>TEMPO</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSessions.map((session) => (
                    <tr key={session.id}>
                      <td className="history-task-cell">
                        <span className={`history-task-marker ${session.status}`}>
                          {session.status === 'completed' ? <Check size={13} /> : <Clock3 size={13} />}
                        </span>
                        <strong title={session.description}>{session.description}</strong>
                      </td>
                      <td>{dateFormatter.format(new Date(session.started_at))}</td>
                      <td>{timeFormatter.format(new Date(session.started_at))}</td>
                      <td>{session.ended_at ? timeFormatter.format(new Date(session.ended_at)) : '—'}</td>
                      <td><strong className="duration-cell">{formatDuration(getSessionDuration(session, now))}</strong></td>
                      <td><span className={`history-status ${session.status}`}>{statusLabels[session.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="history-empty-state">
            <span className="empty-icon"><Clock3 size={20} /></span>
            <strong>
              {loading && sessions.length === 0
                ? 'Carregando sessões...'
                : sessions.length === 0
                  ? 'Nenhuma sessão registrada ainda'
                  : 'Nenhuma sessão encontrada'}
            </strong>
            <span>
              {loading && sessions.length === 0
                ? 'Buscando seus registros salvos.'
                : sessions.length === 0
                  ? 'Inicie uma sessão no painel e ela aparecerá aqui.'
                  : 'Tente ajustar a busca ou os filtros selecionados.'}
            </span>
            {filtersApplied && <button className="history-clear-button" onClick={clearFilters}>Limpar filtros</button>}
            {sessions.length === 0 && !loading && <button className="history-clear-button" onClick={onGoToDashboard}>Ir para o painel</button>}
          </div>
        )}

        {hasMore && (
          <div className="history-load-more">
            <button className="history-back-button" onClick={onLoadMore} disabled={loadingMore}>
              {loadingMore ? 'Carregando...' : 'Carregar mais sessões'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

export default HistoryScreen
