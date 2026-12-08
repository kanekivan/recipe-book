export type RecipeDifficulty = 'easy' | 'medium' | 'hard'

export type Recipe = {
  id: string
  ownerId: string
  title: string
  description: string
  category: string
  difficulty: RecipeDifficulty
  cookingTimeMinutes: number
  servings: number
  calories: number
  createdAt: string
}

export type RecipeDraft = Omit<Recipe, 'id' | 'ownerId'>

export const difficultyLabels: Record<RecipeDifficulty, string> = {
  easy: 'Простой',
  medium: 'Средний',
  hard: 'Сложный',
}
