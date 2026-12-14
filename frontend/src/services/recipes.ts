import { supabase } from '../lib/supabase'
import type {
  Recipe,
  RecipeDifficulty,
  RecipeDraft,
  RecipeFilters,
} from '../types/recipe'

type CategoryRelation = {
  id: string
  name: string
}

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
  categories: CategoryRelation | CategoryRelation[] | null
}

const RECIPE_COLUMNS = `
  id, owner_id, category_id, title, description,
  difficulty, cooking_time_minutes, servings, calories, created_at,
  categories(id, name)
`

const MAX_SEARCH_QUERY_LENGTH = 100

function isDifficulty(value: string): value is RecipeDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

function mapRowToRecipe(row: RecipeRow): Recipe {
  const linkedCategory = Array.isArray(row.categories)
    ? row.categories[0] ?? null
    : row.categories

  if (!linkedCategory) {
    throw new Error(
      `Несогласованные данные: у рецепта «${row.title}» отсутствует связанная категория (${row.category_id}).`
    )
  }

  return {
    id: row.id,
    ownerId: row.owner_id,
    category: row.category_id,
    categoryName: linkedCategory.name,
    title: row.title,
    description: row.description,
    difficulty: isDifficulty(row.difficulty) ? row.difficulty : 'medium',
    cookingTimeMinutes: row.cooking_time_minutes,
    servings: row.servings,
    calories: row.calories,
    createdAt: row.created_at,
  }
}

export async function getRecipes(
  filters: RecipeFilters,
  signal?: AbortSignal
): Promise<Recipe[]> {
  let request = supabase
    .from('recipes')
    .select(RECIPE_COLUMNS)
    .order('inserted_at', { ascending: false })

  const normalizedQuery = filters.query.trim().slice(0, MAX_SEARCH_QUERY_LENGTH)
  if (normalizedQuery) {
    request = request.ilike('title', `%${escapeIlikePattern(normalizedQuery)}%`)
  }
  if (filters.categoryId !== 'all') {
    request = request.eq('category_id', filters.categoryId)
  }
  if (filters.difficulty !== 'all') {
    request = request.eq('difficulty', filters.difficulty)
  }

  if (signal) {
    request = request.abortSignal(signal)
  }

  const { data, error } = await request.overrideTypes<RecipeRow[], { merge: false }>()

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }
  if (error) {
    throw new Error(`Не удалось загрузить рецепты: ${error.message}`)
  }

  return data.map(mapRowToRecipe)
}

export async function getRecipeById(
  id: string,
  signal?: AbortSignal
): Promise<Recipe | null> {
  let request = supabase
    .from('recipes')
    .select(RECIPE_COLUMNS)
    .eq('id', id)

  if (signal) {
    request = request.abortSignal(signal)
  }

  const { data, error } = await request
    .maybeSingle()
    .overrideTypes<RecipeRow, { merge: false }>()

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }
  if (error) {
    throw new Error(`Не удалось загрузить рецепт: ${error.message}`)
  }
  if (!data) {
    return null
  }

  return mapRowToRecipe(data)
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
    .overrideTypes<RecipeRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось сохранить рецепт: ${error.message}`)
  }

  return mapRowToRecipe(data)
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
    .overrideTypes<RecipeRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось обновить рецепт: ${error.message}`)
  }

  return mapRowToRecipe(data)
}

export async function deleteRecipe(id: string): Promise<void> {
  const { error } = await supabase.from('recipes').delete().eq('id', id)

  if (error) {
    throw new Error(`Не удалось удалить рецепт: ${error.message}`)
  }
}
