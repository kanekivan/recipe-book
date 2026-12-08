import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export function AuthPage() {
  const { user, loading, signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/recipes" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setInfo('')

    const normalizedEmail = email.trim()
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Введите корректный адрес электронной почты.')
      return
    }
    if (password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(normalizedEmail, password)
        navigate('/recipes', { replace: true })
      } else {
        const result = await signUp(normalizedEmail, password)
        if (result.needsEmailConfirmation) {
          setInfo(
            'Аккаунт создан! Проверьте почту для подтверждения email (или отключите Confirm email в настройках Supabase Auth).'
          )
        } else {
          navigate('/recipes', { replace: true })
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section>
      <h1>{mode === 'login' ? 'Вход в личную книгу' : 'Регистрация аккаунта'}</h1>
      <div className="auth-switch">
        <button
          type="button"
          className={mode === 'login' ? 'btn-active' : ''}
          onClick={() => {
            setMode('login')
            setError('')
            setInfo('')
          }}
        >
          У меня есть аккаунт
        </button>
        <button
          type="button"
          className={mode === 'register' ? 'btn-active' : ''}
          onClick={() => {
            setMode('register')
            setError('')
            setInfo('')
          }}
        >
          Создать аккаунт
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="auth-password">Пароль (от 6 символов)</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p role="alert">{error}</p>}
        {info && <p role="status">{info}</p>}

        <button type="submit" disabled={submitting}>
          {submitting
            ? 'Подождите…'
            : mode === 'login'
              ? 'Войти'
              : 'Зарегистрироваться'}
        </button>
      </form>
    </section>
  )
}
