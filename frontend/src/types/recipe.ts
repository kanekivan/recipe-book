export type RecipeCategory = string
export type RecipeDifficulty = 'easy' | 'medium' | 'hard'

export type Recipe = {
  id: string
  title: string
  description: string
  category: string
  difficulty: RecipeDifficulty
  cookingTimeMinutes: number
  servings: number
  calories: number
  createdAt: string
}

export type RecipeDraft = Omit<Recipe, 'id'>

export const difficultyLabels: Record<RecipeDifficulty, string> = {
  easy: 'Простой',
  medium: 'Средний',
  hard: 'Сложный',
}
