import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export function AppLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/auth')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app">
      <header>
        <div className="header-top">
          <p className="app-title">Кулинарная книга</p>
          {user && (
            <div className="user-bar">
              <span className="user-email">{user.email}</span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? 'Выходим…' : 'Выйти'}
              </button>
            </div>
          )}
        </div>
        <nav aria-label="Основная навигация">
          {user ? (
            <>
              <NavLink to="/recipes" end>
                Рецепты
              </NavLink>
              <NavLink to="/recipes/new">
                Создать
              </NavLink>
            </>
          ) : (
            <NavLink to="/auth">
              Вход и регистрация
            </NavLink>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
