import { supabase } from '../lib/supabase'
import type {
  RecipeIngredient,
  RecipeIngredientDraft,
} from '../types/ingredient'

type IngredientRow = {
  id: string
  recipe_id: string
  owner_id: string
  name: string
  amount: string
  is_checked: boolean
  created_at: string
}

const INGREDIENT_COLUMNS =
  'id, recipe_id, owner_id, name, amount, is_checked, created_at'

function mapRowToIngredient(row: IngredientRow): RecipeIngredient {
  return {
    id: row.id,
    recipeId: row.recipe_id,
    ownerId: row.owner_id,
    name: row.name,
    amount: row.amount,
    isChecked: row.is_checked,
    createdAt: row.created_at,
  }
}

export async function getIngredientsByRecipeId(
  recipeId: string,
  signal?: AbortSignal
): Promise<RecipeIngredient[]> {
  let request = supabase
    .from('recipe_ingredients')
    .select(INGREDIENT_COLUMNS)
    .eq('recipe_id', recipeId)
    .order('created_at', { ascending: true })

  if (signal) {
    request = request.abortSignal(signal)
  }

  const { data, error } = await request.overrideTypes<
    IngredientRow[],
    { merge: false }
  >()

  if (signal?.aborted) {
    throw new DOMException('Запрос отменён', 'AbortError')
  }
  if (error) {
    throw new Error(`Не удалось загрузить ингредиенты: ${error.message}`)
  }

  return data.map(mapRowToIngredient)
}

export async function createIngredient(
  recipeId: string,
  ownerId: string,
  draft: RecipeIngredientDraft
): Promise<RecipeIngredient> {
  const { data, error } = await supabase
    .from('recipe_ingredients')
    .insert({
      recipe_id: recipeId,
      owner_id: ownerId,
      name: draft.name,
      amount: draft.amount,
    })
    .select(INGREDIENT_COLUMNS)
    .single()
    .overrideTypes<IngredientRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось добавить ингредиент: ${error.message}`)
  }

  return mapRowToIngredient(data)
}

export async function toggleIngredientChecked(
  id: string,
  isChecked: boolean
): Promise<RecipeIngredient> {
  const { data, error } = await supabase
    .from('recipe_ingredients')
    .update({ is_checked: isChecked })
    .eq('id', id)
    .select(INGREDIENT_COLUMNS)
    .single()
    .overrideTypes<IngredientRow, { merge: false }>()

  if (error) {
    throw new Error(`Не удалось обновить отметку: ${error.message}`)
  }

  return mapRowToIngredient(data)
}

export async function deleteIngredient(id: string): Promise<void> {
  const { error } = await supabase
    .from('recipe_ingredients')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Не удалось удалить ингредиент: ${error.message}`)
  }
}
