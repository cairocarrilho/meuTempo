import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Check, Clock3, FolderKanban, Plus } from 'lucide-react'
import type { Project, WorkSession } from '../types'
import { formatDuration, getSessionDuration } from '../utils/time'

type ProjectsScreenProps = {
  projects: Project[]
  sessions: WorkSession[]
  now: number
  projectName: string
  projectDescription: string
  saving: boolean
  onProjectNameChange: (value: string) => void
  onProjectDescriptionChange: (value: string) => void
  onCreateProject: (event: FormEvent<HTMLFormElement>) => void
  onGoToDashboard: () => void
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export default function ProjectsScreen({
  projects,
  sessions,
  now,
  projectName,
  projectDescription,
  saving,
  onProjectNameChange,
  onProjectDescriptionChange,
  onCreateProject,
  onGoToDashboard,
}: ProjectsScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selectedProject = projects.find((project) => project.id === selectedId) ?? projects[0] ?? null

  const projectRecords = useMemo(
    () => selectedProject
      ? sessions
          .filter((session) => session.project_id === selectedProject.id)
          .sort((a, b) => b.started_at.localeCompare(a.started_at))
      : [],
    [selectedProject, sessions],
  )

  const totalSeconds = projectRecords.reduce(
    (total, session) => total + getSessionDuration(session, now),
    0,
  )

  return (
    <div className="projects-page">
      <header className="history-page-heading">
        <div>
          <div className="eyebrow"><FolderKanban size={13} /> ORGANIZE SUAS ENTREGAS</div>
          <h1>Projetos<span className="title-period">.</span></h1>
          <p>Reúna registros relacionados e acompanhe o tempo total investido.</p>
        </div>
      </header>

      <section className="project-create-card">
        <div className="project-create-heading">
          <span className="project-create-icon"><Plus size={17} /></span>
          <div>
            <h2>Novo projeto</h2>
            <p>Use um nome claro, como “Área do cliente” ou “MeuTempo”.</p>
          </div>
        </div>
        <form className="project-create-form" onSubmit={onCreateProject}>
          <input
            value={projectName}
            onChange={(event) => onProjectNameChange(event.target.value)}
            maxLength={80}
            placeholder="Nome do projeto"
            required
          />
          <input
            value={projectDescription}
            onChange={(event) => onProjectDescriptionChange(event.target.value)}
            maxLength={240}
            placeholder="Descrição opcional"
          />
          <button className="primary-button" type="submit" disabled={saving || !projectName.trim()}>
            <Plus size={15} /> Criar projeto
          </button>
        </form>
      </section>

      {projects.length === 0 ? (
        <section className="history-empty-state">
          <span className="empty-icon"><FolderKanban size={20} /></span>
          <strong>Nenhum projeto criado ainda</strong>
          <span>Crie um projeto acima ou inicie uma sessão sem vinculá-la a um projeto.</span>
          <button className="history-clear-button" onClick={onGoToDashboard}>Ir para o painel</button>
        </section>
      ) : (
        <div className="projects-layout">
          <section className="project-list" aria-label="Lista de projetos">
            {projects.map((project) => {
              const records = sessions.filter((session) => session.project_id === project.id)
              const seconds = records.reduce(
                (total, session) => total + getSessionDuration(session, now),
                0,
              )
              return (
                <button
                  key={project.id}
                  className={`project-card ${selectedProject?.id === project.id ? 'selected' : ''}`}
                  onClick={() => setSelectedId(project.id)}
                >
                  <span className="project-card-icon"><FolderKanban size={16} /></span>
                  <span className="project-card-copy">
                    <strong>{project.name}</strong>
                    <small>{records.length} {records.length === 1 ? 'registro' : 'registros'}</small>
                  </span>
                  <strong className="project-card-time">{formatDuration(seconds)}</strong>
                </button>
              )
            })}
          </section>

          {selectedProject && (
            <section className="project-detail" aria-label={`Projeto ${selectedProject.name}`}>
              <header className="project-detail-header">
                <div>
                  <div className="section-kicker">PROJETO SELECIONADO</div>
                  <h2>{selectedProject.name}</h2>
                  {selectedProject.description && <p>{selectedProject.description}</p>}
                </div>
                <div className="project-total">
                  <span><Clock3 size={14} /> Tempo total</span>
                  <strong>{formatDuration(totalSeconds)}</strong>
                </div>
              </header>

              {projectRecords.length > 0 ? (
                <div className="project-record-table-wrap">
                  <table className="project-record-table">
                    <thead>
                      <tr><th>ATIVIDADE</th><th>DATA</th><th>TEMPO</th><th>STATUS</th></tr>
                    </thead>
                    <tbody>
                      {projectRecords.map((session) => (
                        <tr key={session.id}>
                          <td><strong>{session.description}</strong></td>
                          <td><span className="project-date"><CalendarDays size={13} />{dateFormatter.format(new Date(session.started_at))}</span></td>
                          <td><strong className="duration-cell">{formatDuration(getSessionDuration(session, now))}</strong></td>
                          <td>
                            <span className={`history-status ${session.status}`}>
                              {session.status === 'completed' ? <><Check size={12} /> Concluída</> : session.status === 'paused' ? 'Pausada' : 'Em andamento'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="project-empty-records">
                  <Clock3 size={18} />
                  <strong>Sem registros neste projeto</strong>
                  <span>Selecione o projeto ao iniciar uma sessão no painel.</span>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
