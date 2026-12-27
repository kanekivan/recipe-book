import cors from 'cors'
import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'
import { calculateRecipeSummary, parseSummaryBody } from './summary.js'

export function createApp(frontendOrigin: string) {
  const app = express()

  app.use(
    cors({
      origin: frontendOrigin,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request: Request, response: Response) => {
    response.status(200).json({ status: 'ok' })
  })

  app.post('/api/summary/:kind', (request: Request, response: Response) => {
    if (request.params.kind !== 'recipes') {
      throw new HttpError(404, 'NOT_FOUND', 'Вид сводки не найден')
    }

    const items = parseSummaryBody(request.body)
    const data = calculateRecipeSummary(items)
    response.status(200).json({ data })
  })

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
