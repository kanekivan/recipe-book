import { supabase } from '../lib/supabase'
import type { Recipe, RecipeDifficulty, RecipeDraft } from '../types/recipe'

type RecipeRow = {
  id: string
  owner_id: string
  category_id: string
  title: string
  description: string
  difficulty: string
  cooking_time_minutes: number
  servings: number
  calories: number
  created_at: string
}

const RECIPE_COLUMNS =
  'id, owner_id, category_id, title, description, difficulty, cooking_time_minutes, servings, calories, created_at'

function isDifficulty(value: string): value is RecipeDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function mapRowToRecipe(row: RecipeRow): Recipe {
  return {
    id: row.id,
    ownerId: row.owner_id,
    category: row.category_id,
    title: row.title,
    description: row.description,
    difficulty: isDifficulty(row.difficulty) ? row.difficulty : 'medium',
    cookingTimeMinutes: row.cooking_time_minutes,
    servings: row.servings,
    calories: row.calories,
    createdAt: row.created_at,
  }
}

export async function getRecipes(signal?: AbortSignal): Promise<Recipe[]> {
  let query = supabase
    .from('recipes')
    .select(RECIPE_COLUMNS)
    .order('inserted_at', { ascending: false })

  if (signal) {
    query = query.abortSignal(signal)
  }

  const { data, error } = await query

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }
  if (error) {
    throw new Error(`Не удалось загрузить рецепты: ${error.message}`)
  }

  return (data as RecipeRow[]).map(mapRowToRecipe)
}

export async function getRecipeById(
  id: string,
  signal?: AbortSignal
): Promise<Recipe | null> {
  let query = supabase
    .from('recipes')
    .select(RECIPE_COLUMNS)
    .eq('id', id)

  if (signal) {
    query = query.abortSignal(signal)
  }

  const { data, error } = await query.maybeSingle()

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }
  if (error) {
    throw new Error(`Не удалось загрузить рецепт: ${error.message}`)
  }
  if (!data) {
    return null
  }

  return mapRowToRecipe(data as RecipeRow)
}

export async function createRecipe(
  draft: RecipeDraft,
  ownerId: string
): Promise<Recipe> {
  const { data, error } = await supabase
    .from('recipes')
    .insert({
      owner_id: ownerId,
      category_id: draft.category,
      title: draft.title,
      description: draft.description,
      difficulty: draft.difficulty,
      cooking_time_minutes: draft.cookingTimeMinutes,
      servings: draft.servings,
      calories: draft.calories,
      created_at: draft.createdAt,
    })
    .select(RECIPE_COLUMNS)
    .single()

  if (error) {
    throw new Error(`Не удалось сохранить рецепт: ${error.message}`)
  }

  return mapRowToRecipe(data as RecipeRow)
}

export async function updateRecipe(
  id: string,
  draft: RecipeDraft
): Promise<Recipe> {
  const { data, error } = await supabase
    .from('recipes')
    .update({
      category_id: draft.category,
      title: draft.title,
      description: draft.description,
      difficulty: draft.difficulty,
      cooking_time_minutes: draft.cookingTimeMinutes,
      servings: draft.servings,
      calories: draft.calories,
      created_at: draft.createdAt,
    })
    .eq('id', id)
    .select(RECIPE_COLUMNS)
    .single()

  if (error) {
    throw new Error(`Не удалось обновить рецепт: ${error.message}`)
  }

  return mapRowToRecipe(data as RecipeRow)
}

export async function deleteRecipe(id: string): Promise<void> {
  const { error } = await supabase.from('recipes').delete().eq('id', id)

  if (error) {
    throw new Error(`Не удалось удалить рецепт: ${error.message}`)
  }
}
