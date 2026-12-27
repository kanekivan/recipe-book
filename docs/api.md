# Контракт HTTP API (ЛР 9)

Базовый адрес локально: `http://localhost:3000`.

Успешные ответы данных возвращаются в конверте `{ "data": ... }`, ошибки — в конверте `{ "error": { "code": "...", "message": "...", "fields": { ... } } }` (`fields` необязателен).

> **Изменение относительно ЛР 8:** временный маршрут `POST /api/summary/:kind` **удалён**. Браузер больше не присылает список записей для итогового расчёта — сервер сам проверяет JWT, запрашивает разрешённые строки из Supabase под RLS и считает сводку.

## Авторизация

Защищённые маршруты требуют заголовок:
```http
Authorization: Bearer <access_token>
```

Backend не доверяет простому base64-декодированию JWT: middleware `requireUser` вызывает `authClient.auth.getUser(token)` и берёт `user.id` из ответа Supabase Auth. Для запросов к таблицам на каждый HTTP-запрос создаётся отдельный клиент Supabase с опцией `accessToken: async () => token` и `SUPABASE_PUBLISHABLE_KEY` (`service_role` / `secret` не используется).

Без заголовка, с пустым или недействительным токеном возвращается `401 Unauthorized` без различения причины («истёк», «подделан», «удалён») и без токена в ответе/логах.

## `GET /api/health` (публичный)

Проверка доступности API. Не требует `Authorization`, не возвращает переменные окружения.

**Ответ `200 OK`:**
```json
{ "status": "ok" }
```

## `POST /api/recipes` (защищён `requireUser`)

Создание нового рецепта по пути `React → Node → Supabase`.

**Заголовки:** `Content-Type: application/json`, `Authorization: Bearer <access_token>` (лимит тела — `100kb`).

**Тело запроса** (поля `owner_id`, `ownerId`, `id`, `inserted_at`, `insertedAt` запрещены и возвращают `400` с `fields`):
```json
{
  "category": "soup",
  "title": "Борщ домашний",
  "description": "Классический наваристый суп со свёклой и мясом.",
  "difficulty": "medium",
  "cookingTimeMinutes": 90,
  "servings": 4,
  "calories": 320,
  "createdAt": "2026-12-20"
}
```

Правила валидации (совпадают с `CHECK` и `FK` в PostgreSQL):
- `title`: строка после `trim`, длина `3–100`;
- `description`: строка после `trim`, длина `10–5000`;
- `category`: непустая строка до `100` символов (существование дополнительно проверяет `FK` в БД);
- `difficulty`: `'easy' | 'medium' | 'hard'`;
- `cookingTimeMinutes`: целое число `1–1440`;
- `servings`: целое число `1–100`;
- `calories`: целое число `0–5000`;
- если `difficulty === 'hard'`, то `cookingTimeMinutes >= 30`;
- `createdAt`: реальная календарная дата `YYYY-MM-DD`.

`owner_id` всегда назначается сервером из `res.locals.auth.userId` (возвращённого `getUser`) и дополнительно проверяется политикой RLS `WITH CHECK (auth.uid() = owner_id)`.

**Ответ `201 Created`:**
```json
{
  "data": {
    "id": "uuid",
    "owner_id": "uuid",
    "category_id": "soup",
    "title": "Борщ домашний",
    "description": "Классический наваристый суп со свёклой и мясом.",
    "difficulty": "medium",
    "cooking_time_minutes": 90,
    "servings": 4,
    "calories": 320,
    "created_at": "2026-12-20",
    "categories": { "id": "soup", "name": "Суп" }
  }
}
```

## `GET /api/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` (защищён `requireUser`)

Личная сводка по рецептам пользователя за включительный период `[from, to]`.

Правила параметров:
- `from` и `to` обязательны, реальные календарные даты `YYYY-MM-DD`;
- `from <= to`;
- длина периода не превышает `732` дня.

Сервер читает строки из Supabase постранично (`pageSize = 500`, `.order('inserted_at').order('id').range(...)`), пока не получит неполную страницу, и передаёт их в чистую функцию `calculateRecipeSummary`.

**Ответ `200 OK`:**
```json
{
  "data": {
    "total": 2,
    "quick": 1,
    "avgCookingTime": 45,
    "avgCalories": 425
  }
}
```

## Коды ошибок

| HTTP | `error.code` | Когда возвращается |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` / `INVALID_JSON` | Неверные поля, запрещённый `owner_id`, неверный период, битый JSON, нарушение `FK` (`23503`) / `CHECK` (`23514`) / формата (`22P02`) |
| `401` | `UNAUTHORIZED` | Нет `Authorization: Bearer ...`, пустой или недействительный токен |
| `403` | `FORBIDDEN` | Нарушение политик RLS (`42501`) |
| `404` | `NOT_FOUND` | Неизвестный маршрут (включая удалённый `POST /api/summary/recipes`) |
| `409` | `CONFLICT` | Нарушение ограничения `UNIQUE` (`23505`) |
| `413` | `PAYLOAD_TOO_LARGE` | Тело запроса превышает `100kb` |
| `500` | `INTERNAL_ERROR` | Непредвиденная ошибка сервера или БД (без SQL и stack trace) |

## Примеры проверки (`curl`, без коммита токенов)

```bash
# Публичный health
curl http://localhost:3000/api/health

# Удалённый маршрут ЛР 8 -> 404
curl -X POST http://localhost:3000/api/summary/recipes -H 'Content-Type: application/json' -d '{"items":[]}'

# Без токена -> 401
curl 'http://localhost:3000/api/summary?from=2026-01-01&to=2026-12-31'
curl -X POST http://localhost:3000/api/recipes -H 'Content-Type: application/json' -d '{}'

# Случайный токен -> 401
curl 'http://localhost:3000/api/summary?from=2026-01-01&to=2026-12-31' \
  -H 'Authorization: Bearer invalid-token'

# С реальным токеном аккаунта (не сохранять в Git!):
curl -X POST http://localhost:3000/api/recipes \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"category":"soup","title":"Тест","description":"Описание не короче десяти символов","difficulty":"easy","cookingTimeMinutes":25,"servings":2,"calories":200,"createdAt":"2026-12-20"}'
```
