import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthPage } from './pages/AuthPage'
import { RecipesPage } from './pages/RecipesPage'
import { RecipeDetailsPage } from './pages/RecipeDetailsPage'
import { NewRecipePage } from './pages/NewRecipePage'
import { EditRecipePage } from './pages/EditRecipePage'
import { NotFoundPage } from './pages/NotFoundPage'
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/recipes" replace />} />
        <Route path="auth" element={<AuthPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="recipes" element={<RecipesPage />} />
          <Route path="recipes/new" element={<NewRecipePage />} />
          <Route path="recipes/:id" element={<RecipeDetailsPage />} />
          <Route path="recipes/:id/edit" element={<EditRecipePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
