import { HttpError } from './errors.js'
import type { RecipeDifficulty, SummaryRecipe } from './summary.js'

export const RECIPE_COLUMNS = `
  id, owner_id, category_id, title, description,
  difficulty, cooking_time_minutes, servings, calories, created_at,
  categories(id, name)
`

export type CreateRecipeInput = {
  category: string
  title: string
  description: string
  difficulty: RecipeDifficulty
  cookingTimeMinutes: number
  servings: number
  calories: number
  createdAt: string
}

export type DateRange = {
  from: string
  to: string
}

export type SupabaseErrorLike = {
  code?: string
  message?: string
}

export type SummaryQueryRow = {
  difficulty: string
  cooking_time_minutes: number
  calories: number
}

export type SummaryQueryResult = {
  data: SummaryQueryRow[] | null
  error: SupabaseErrorLike | null
}

export type SummarySupabaseClientLike = {
  from: (table: string) => {
    select: (columns: string) => {
      gte: (column: string, value: string) => {
        lte: (column: string, value: string) => {
          order: (column: string, options: { ascending: boolean }) => {
            order: (column: string, options: { ascending: boolean }) => {
              range: (from: number, to: number) => PromiseLike<SummaryQueryResult>
            }
          }
        }
      }
    }
  }
}

export const SUMMARY_PAGE_SIZE = 500
export const MAX_RANGE_DAYS = 732

const FORBIDDEN_INPUT_FIELDS = ['owner_id', 'ownerId', 'id', 'inserted_at', 'insertedAt']
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_DESCRIPTION_LENGTH = 5000
const MAX_CATEGORY_LENGTH = 100

function isDifficulty(value: unknown): value is RecipeDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

export function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false
  }
  const [yearStr, monthStr, dayStr] = value.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function diffDaysInclusive(from: string, to: string): number {
  const fromMs = Date.parse(`${from}T00:00:00Z`)
  const toMs = Date.parse(`${to}T00:00:00Z`)
  return Math.floor((toMs - fromMs) / 86_400_000) + 1
}

export function parseCreateRecipe(value: unknown): CreateRecipeInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Ожидается JSON-объект')
  }

  const raw = value as Record<string, unknown>
  const fields: Record<string, string> = {}

  for (const key of FORBIDDEN_INPUT_FIELDS) {
    if (key in raw) {
      fields[key] = 'Это поле назначается сервером и не должно передаваться в запросе.'
    }
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (typeof raw.title !== 'string' || title.length < 3 || title.length > 100) {
    fields.title = 'Название должно содержать от 3 до 100 символов.'
  }

  const description = typeof raw.description === 'string' ? raw.description.trim() : ''
  if (
    typeof raw.description !== 'string' ||
    description.length < 10 ||
    description.length > MAX_DESCRIPTION_LENGTH
  ) {
    fields.description = `Описание должно содержать от 10 до ${MAX_DESCRIPTION_LENGTH} символов.`
  }

  const category = typeof raw.category === 'string' ? raw.category.trim() : ''
  if (
    typeof raw.category !== 'string' ||
    category.length === 0 ||
    category.length > MAX_CATEGORY_LENGTH
  ) {
    fields.category = 'Выберите допустимую категорию.'
  }

  const difficulty = raw.difficulty
  if (!isDifficulty(difficulty)) {
    fields.difficulty = 'Сложность должна быть одной из: easy, medium, hard.'
  }

  const cookingTimeMinutes = raw.cookingTimeMinutes
  if (
    typeof cookingTimeMinutes !== 'number' ||
    !Number.isFinite(cookingTimeMinutes) ||
    !Number.isInteger(cookingTimeMinutes) ||
    cookingTimeMinutes < 1 ||
    cookingTimeMinutes > 1440
  ) {
    fields.cookingTimeMinutes = 'Время приготовления должно быть целым числом от 1 до 1440 минут.'
  }

  const servings = raw.servings
  if (
    typeof servings !== 'number' ||
    !Number.isFinite(servings) ||
    !Number.isInteger(servings) ||
    servings < 1 ||
    servings > 100
  ) {
    fields.servings = 'Количество порций должно быть целым числом от 1 до 100.'
  }

  const calories = raw.calories
  if (
    typeof calories !== 'number' ||
    !Number.isFinite(calories) ||
    !Number.isInteger(calories) ||
    calories < 0 ||
    calories > 5000
  ) {
    fields.calories = 'Калорийность должна быть целым числом от 0 до 5000 ккал.'
  }

  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt.trim() : ''
  if (typeof raw.createdAt !== 'string' || !isValidCalendarDate(createdAt)) {
    fields.createdAt = 'Дата должна быть корректной календарной датой YYYY-MM-DD.'
  }

  if (
    isDifficulty(difficulty) &&
    typeof cookingTimeMinutes === 'number' &&
    Number.isInteger(cookingTimeMinutes) &&
    difficulty === 'hard' &&
    cookingTimeMinutes < 30
  ) {
    fields.cookingTimeMinutes =
      'Для рецепта высокой сложности время приготовления должно быть не менее 30 минут.'
  }

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Проверьте поля рецепта.', fields)
  }

  return {
    category,
    title,
    description,
    difficulty: difficulty as RecipeDifficulty,
    cookingTimeMinutes: cookingTimeMinutes as number,
    servings: servings as number,
    calories: calories as number,
    createdAt,
  }
}

export function parseDateRange(query: unknown): DateRange {
  if (!query || typeof query !== 'object' || Array.isArray(query)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Передайте параметры from и to в формате YYYY-MM-DD.')
  }

  const raw = query as Record<string, unknown>
  const from = typeof raw.from === 'string' ? raw.from.trim() : ''
  const to = typeof raw.to === 'string' ? raw.to.trim() : ''
  const fields: Record<string, string> = {}

  if (!isValidCalendarDate(from)) {
    fields.from = 'Укажите дату начала в формате YYYY-MM-DD.'
  }
  if (!isValidCalendarDate(to)) {
    fields.to = 'Укажите дату окончания в формате YYYY-MM-DD.'
  }

  if (Object.keys(fields).length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Проверьте границы периода.', fields)
  }

  if (from > to) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Дата начала не может быть позже даты окончания.', {
      from: 'Должна быть не позже даты окончания.',
    })
  }

  if (diffDaysInclusive(from, to) > MAX_RANGE_DAYS) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      `Период сводки не может превышать ${MAX_RANGE_DAYS} дней.`,
    )
  }

  return { from, to }
}

export function mapSupabaseError(error: SupabaseErrorLike): HttpError {
  switch (error.code) {
    case '23505':
      return new HttpError(409, 'CONFLICT', 'Запись с такими данными уже существует.')
    case '23503':
      return new HttpError(400, 'VALIDATION_ERROR', 'Указанная категория не найдена.', {
        category: 'Выберите существующую категорию из справочника.',
      })
    case '23514':
      return new HttpError(400, 'VALIDATION_ERROR', 'Данные не удовлетворяют ограничениям базы данных.')
    case '22P02':
      return new HttpError(400, 'VALIDATION_ERROR', 'Неверный формат одного из полей.')
    case '42501':
      return new HttpError(403, 'FORBIDDEN', 'Операция запрещена политиками доступа.')
    default:
      console.error('Supabase error code:', error.code ?? 'unknown')
      return new HttpError(500, 'INTERNAL_ERROR', 'Ошибка базы данных.')
  }
}

export async function loadAllRecipesForSummary(
  supabase: SummarySupabaseClientLike,
  range: DateRange,
  pageSize = SUMMARY_PAGE_SIZE,
): Promise<SummaryRecipe[]> {
  const result: SummaryRecipe[] = []

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('recipes')
      .select('difficulty, cooking_time_minutes, calories')
      .gte('created_at', range.from)
      .lte('created_at', range.to)
      .order('inserted_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw mapSupabaseError(error)
    }

    const rows = data ?? []
    for (const row of rows) {
      const difficulty = isDifficulty(row.difficulty) ? row.difficulty : 'medium'
      result.push({
        difficulty,
        cookingTimeMinutes: Number(row.cooking_time_minutes),
        calories: Number(row.calories),
      })
    }

    if (rows.length < pageSize) {
      return result
    }
  }
}
