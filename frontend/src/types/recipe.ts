export type RecipeDifficulty = 'easy' | 'medium' | 'hard'

export type Recipe = {
  id: string
  ownerId: string
  title: string
  description: string
  category: string
  categoryName: string
  difficulty: RecipeDifficulty
  cookingTimeMinutes: number
  servings: number
  calories: number
  createdAt: string
}

export type RecipeDraft = Omit<Recipe, 'id' | 'ownerId' | 'categoryName'>

export type RecipeFilters = {
  query: string
  categoryId: 'all' | string
  difficulty: 'all' | RecipeDifficulty
}

export const emptyRecipeFilters: RecipeFilters = {
  query: '',
  categoryId: 'all',
  difficulty: 'all',
}

export const difficultyLabels: Record<RecipeDifficulty, string> = {
  easy: 'Простой',
  medium: 'Средний',
  hard: 'Сложный',
}
