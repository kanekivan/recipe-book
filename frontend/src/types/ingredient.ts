export type RecipeIngredient = {
  id: string
  recipeId: string
  ownerId: string
  name: string
  amount: string
  isChecked: boolean
  createdAt: string
}

export type RecipeIngredientDraft = {
  name: string
  amount: string
}
