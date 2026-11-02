import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './app/AppLayout'
import { RecipesPage } from './pages/RecipesPage'
import { RecipeDetailsPage } from './pages/RecipeDetailsPage'
import { NewRecipePage } from './pages/NewRecipePage'
import { EditRecipePage } from './pages/EditRecipePage'
import { NotFoundPage } from './pages/NotFoundPage'
import type { Recipe, RecipeDraft } from './types/recipe'
import { recipes as initialRecipes } from './data/recipes'
import './App.css'

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() =>
    initialRecipes.map((recipe) => ({ ...recipe }))
  )

  function createRecipe(draft: RecipeDraft): string {
    const id = crypto.randomUUID()
    setRecipes((current) => [...current, { ...draft, id }])
    return id
  }

  function updateRecipe(id: string, draft: RecipeDraft): void {
    setRecipes((current) =>
      current.map((recipe) =>
        recipe.id === id ? { ...draft, id: recipe.id } : recipe
      )
    )
  }

  function deleteRecipe(id: string): void {
    setRecipes((current) => current.filter((recipe) => recipe.id !== id))
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/recipes" replace />} />
        <Route path="recipes" element={<RecipesPage recipes={recipes} />} />
        <Route path="recipes/new" element={<NewRecipePage onCreate={createRecipe} />} />
        <Route
          path="recipes/:id"
          element={<RecipeDetailsPage recipes={recipes} onDelete={deleteRecipe} />}
        />
        <Route
          path="recipes/:id/edit"
          element={<EditRecipePage recipes={recipes} onUpdate={updateRecipe} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
