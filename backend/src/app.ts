import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import type { AuthLocalsMap, TokenVerifier } from './auth.js'
import { createRequireUser } from './auth.js'
import { HttpError } from './errors.js'
import type { SummarySupabaseClientLike, SupabaseErrorLike } from './recipes.js'
import {
  RECIPE_COLUMNS,
  loadAllRecipesForSummary,
  mapSupabaseError,
  parseCreateRecipe,
  parseDateRange,
} from './recipes.js'
import { calculateRecipeSummary } from './summary.js'

export type RecipeInsertClientLike = {
  from: (table: string) => ReturnType<SummarySupabaseClientLike['from']> & {
    insert: (values: Record<string, unknown>) => {
      select: (columns: string) => {
        single: () => PromiseLike<{ data: unknown; error: SupabaseErrorLike | null }>
      }
    }
  }
}

export type AppDependencies = {
  frontendOrigin: string
  verifyToken: TokenVerifier
  createUserClient: (token: string) => RecipeInsertClientLike
}

export function createApp(deps: AppDependencies) {
  const app = express()
  const requireUser = createRequireUser(deps.verifyToken)

  const allowedOrigins = new Set(
    deps.frontendOrigin
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  )

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true)
          return
        }
        callback(null, false)
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request: Request, response: Response) => {
    response.status(200).json({ status: 'ok' })
  })

  app.post(
    '/api/recipes',
    requireUser,
    async (request: Request, response: Response<unknown, AuthLocalsMap>) => {
      const input = parseCreateRecipe(request.body)
      const auth = response.locals.auth
      if (!auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Требуется вход')
      }

      const supabase = deps.createUserClient(auth.token)
      const { data, error } = await supabase
        .from('recipes')
        .insert({
          owner_id: auth.userId,
          category_id: input.category,
          title: input.title,
          description: input.description,
          difficulty: input.difficulty,
          cooking_time_minutes: input.cookingTimeMinutes,
          servings: input.servings,
          calories: input.calories,
          created_at: input.createdAt,
        })
        .select(RECIPE_COLUMNS)
        .single()

      if (error) {
        throw mapSupabaseError(error)
      }

      response.status(201).json({ data })
    },
  )

  app.get(
    '/api/summary',
    requireUser,
    async (request: Request, response: Response<unknown, AuthLocalsMap>) => {
      const range = parseDateRange(request.query)
      const auth = response.locals.auth
      if (!auth) {
        throw new HttpError(401, 'UNAUTHORIZED', 'Требуется вход')
      }

      const supabase = deps.createUserClient(auth.token)
      const items = await loadAllRecipesForSummary(supabase, range)
      const data = calculateRecipeSummary(items)
      response.status(200).json({ data })
    },
  )

  app.use((_request: Request, response: Response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Маршрут не найден' },
    })
  })

  app.use(
    (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
      if (error instanceof HttpError) {
        response.status(error.status).json({
          error: {
            code: error.code,
            message: error.message,
            ...(error.fields ? { fields: error.fields } : {}),
          },
        })
        return
      }

      if (error instanceof SyntaxError && 'body' in error) {
        response.status(400).json({
          error: {
            code: 'INVALID_JSON',
            message: 'Некорректный JSON в теле запроса',
          },
        })
        return
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'type' in error &&
        (error as { type?: unknown }).type === 'entity.too.large'
      ) {
        response.status(413).json({
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Размер тела запроса превышает 100 КБ',
          },
        })
        return
      }

      console.error(error)
      response.status(500).json({
        error: { code: 'INTERNAL_ERROR', message: 'Ошибка сервера' },
      })
    },
  )

  return app
}
