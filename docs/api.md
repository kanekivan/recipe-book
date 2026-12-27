# Контракт HTTP API (ЛР 8)

Базовый адрес локально: `http://localhost:3000`.

Успешные ответы данных возвращаются в конверте `{ "data": ... }`, ошибки — в конверте `{ "error": { "code": "...", "message": "..." } }`.

> **Важно:** маршрут `POST /api/summary/:kind` существует **только в ЛР 8**. Он принимает уже открытый в браузере набор записей без обращения к Supabase и без авторизации. В ЛР 9 он будет заменён серверным маршрутом `GET /api/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`, читающим данные из Supabase под RLS.

## `GET /api/health`

Проверка доступности процесса API. Переменные окружения не возвращаются.

**Ответ `200 OK`:**
```json
{ "status": "ok" }
```

## `POST /api/summary/recipes`

Расчёт сводки по переданному списку рецептов.

Поддерживается только параметр `kind = recipes`. Любой другой `kind` возвращает `404`.

**Заголовки:** `Content-Type: application/json` (лимит тела — `100kb`).

**Тело запроса:**
```json
{
  "items": [
    { "difficulty": "easy", "cookingTimeMinutes": 30, "calories": 250 },
    { "difficulty": "hard", "cookingTimeMinutes": 60, "calories": 600 }
  ]
}
```

Правила валидации (runtime):
- тело должно быть JSON-объектом;
- `items` — массив длиной не более `500`;
- каждый элемент содержит:
  - `difficulty`: `'easy' | 'medium' | 'hard'`;
  - `cookingTimeMinutes`: целое число от `1` до `1440`;
  - `calories`: целое число от `0` до `5000`;
  - если `difficulty === 'hard'`, то `cookingTimeMinutes >= 30`.

Лишние поля (например `owner_id`, `email`, токены) с frontend не отправляются.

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

Где `quick` — количество рецептов с `cookingTimeMinutes <= 30`.

**Ошибки:**
- `400 Bad Request` (`VALIDATION_ERROR` или `INVALID_JSON`):
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "items должен быть массивом до 500 элементов" } }
```
- `404 Not Found` (`NOT_FOUND`) — неизвестный `kind` или маршрут:
```json
{ "error": { "code": "NOT_FOUND", "message": "Вид сводки не найден" } }
```
- `413 Payload Too Large` (`PAYLOAD_TOO_LARGE`) — тело превышает `100kb`:
```json
{ "error": { "code": "PAYLOAD_TOO_LARGE", "message": "Размер тела запроса превышает 100 КБ" } }
```
- `500 Internal Server Error` (`INTERNAL_ERROR`) — непредвиденная ошибка без stack trace:
```json
{ "error": { "code": "INTERNAL_ERROR", "message": "Ошибка сервера" } }
```

## Примеры проверки (`curl`)

```bash
curl http://localhost:3000/api/health

curl -X POST http://localhost:3000/api/summary/recipes \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"difficulty":"easy","cookingTimeMinutes":30,"calories":250}]}'

curl -X POST http://localhost:3000/api/summary/recipes \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"difficulty":"bad","cookingTimeMinutes":10,"calories":-1}]}'

curl -X POST http://localhost:3000/api/summary/recipes \
  -H 'Content-Type: application/json' \
  -d '{bad-json'

curl http://localhost:3000/api/unknown
```
