import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Clock3, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getErrorMessage } from '../utils/errors'

function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setLoading(true)
    setMessage('')
    setError('')
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({ email, password })
        if (authError) throw authError
        if (!data.session) {
          setMessage('Conta criada! Confira seu e-mail para confirmar o cadastro e entrar.')
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
        if (authError) throw authError
      }
    } catch (caught) {
      setError(getErrorMessage(caught, 'Não foi possível autenticar. Tente novamente.'))
    } finally {
      setLoading(false)
    }
  }

  function changeMode(nextMode: 'login' | 'signup') {
    setMode(nextMode)
    setError('')
    setMessage('')
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <a className="brand auth-brand" href="#" aria-label="Hora, início">
          <span className="brand-mark"><Clock3 size={19} strokeWidth={2.2} /></span>
          <span>hora<span className="brand-dot">.</span></span>
        </a>
        <div className="story-content">
          <span className="story-tag"><span className="live-dot" /> MAIS PRESENÇA. MAIS PROGRESSO.</span>
          <h1>Seu tempo é<br />seu maior <span>projeto.</span></h1>
          <p>Encontre clareza no seu dia. Registre cada sessão, acompanhe seu ritmo e veja seu trabalho ganhar forma.</p>
          <div className="story-quote">
            <span className="quote-mark">“</span>
            <p>O segredo de seguir em frente é começar.</p>
            <span className="quote-credit">— Mark Twain</span>
          </div>
        </div>
        <div className="story-footer"><span>Seu espaço de foco, só seu.</span><span>01 — 03</span></div>
        <div className="story-orb orb-one" /><div className="story-orb orb-two" />
      </section>

      <section className="auth-form-side">
        <div className="auth-form-container">
          <div className="auth-mobile-brand"><span className="brand-mark"><Clock3 size={19} /></span> hora<span className="brand-dot">.</span></div>
          <div className="auth-heading">
            <span className="eyebrow">BEM-VINDO AO SEU ESPAÇO</span>
            <h2>{mode === 'login' ? 'Que bom ter você de volta.' : 'Vamos começar?'}</h2>
            <p>{mode === 'login' ? 'Entre para continuar de onde parou.' : 'Crie sua conta e comece a cuidar do seu tempo.'}</p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Acesso à conta">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')} role="tab" aria-selected={mode === 'login'}>Entrar</button>
            <button className={mode === 'signup' ? 'active' : ''} onClick={() => changeMode('signup')} role="tab" aria-selected={mode === 'signup'}>Criar conta</button>
          </div>

          <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
            <label htmlFor="email">E-mail</label>
            <div className="input-with-icon"><Mail size={17} /><input id="email" type="email" placeholder="voce@exemplo.com" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <label htmlFor="password">Senha</label>
            <div className="input-with-icon"><LockKeyhole size={17} /><input id="password" type={showPassword ? 'text' : 'password'} placeholder="Mínimo de 6 caracteres" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} /><button className="password-toggle" type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {error && <div className="auth-alert error-alert" role="alert">{error}</div>}
            {message && <div className="auth-alert success-alert" role="status">{message}</div>}
            <button className="primary-button auth-submit" type="submit" disabled={loading}>
              {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar na minha conta' : 'Criar minha conta'} {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="privacy-note"><LockKeyhole size={14} /><span>Seus dados são privados e protegidos.</span></div>
        </div>
        <div className="auth-bottom"><span>© {new Date().getFullYear()} Hora.</span><span>Feito com intenção.</span></div>
      </section>
    </main>
  )
}

export default AuthScreen
