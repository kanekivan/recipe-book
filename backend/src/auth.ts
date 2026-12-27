import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'

export type AuthLocals = {
  token: string
  userId: string
}

export type AuthLocalsMap = {
  auth?: AuthLocals
}

export type VerifyTokenResult =
  | { userId: string; error?: undefined }
  | { userId?: undefined; error: { status?: number; name?: string } }

export type TokenVerifier = (token: string) => Promise<VerifyTokenResult>

export function createRequireUser(verifyToken: TokenVerifier) {
  return async function requireUser(
    req: Request,
    res: Response<unknown, AuthLocalsMap>,
    next: NextFunction,
  ): Promise<void> {
    const header = req.get('authorization')
    if (!header?.startsWith('Bearer ')) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))
      return
    }

    const token = header.slice('Bearer '.length).trim()
    if (!token) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Требуется вход'))
      return
    }

    try {
      const result = await verifyToken(token)
      if (!result.userId) {
        if (
          result.error?.name === 'AuthRetryableFetchError' ||
          (typeof result.error?.status === 'number' && result.error.status >= 500)
        ) {
          console.error('Supabase Auth unavailable:', result.error.name, result.error.status)
          next(new HttpError(500, 'INTERNAL_ERROR', 'Сервис проверки сессии временно недоступен'))
          return
        }
        next(new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна'))
        return
      }

      res.locals.auth = { token, userId: result.userId }
      next()
    } catch (error) {
      console.error('Auth verification error:', error instanceof Error ? error.message : 'unknown')
      next(new HttpError(500, 'INTERNAL_ERROR', 'Ошибка проверки сессии'))
    }
  }
}
