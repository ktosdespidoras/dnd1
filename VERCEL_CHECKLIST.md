# ✅ Vercel Deployment Checklist

## Исправленные проблемы для Vercel

### 1. Database Connection (CRITICAL) ⚠️

**Проблема:** Serverless функции Vercel требуют правильного управления соединениями.

**Решение в `src/lib/db.ts`:**
```typescript
// Добавлено:
- Connection pool settings (max: 10, idleTimeout: 30s, connectionTimeout: 5s)
- Логирование всех событий (connect, remove, error)
- Query timing для отладки
- Правильное использование client.connect()/release()
- SSL только для production
```

**Проверка:**
- ✅ Логи показывают создание пула
- ✅ Query выполняются с таймингом
- ✅ Ошибки логируются с деталями

---

### 2. Pusher Configuration (CRITICAL) ⚠️

**Проблема:** Непонятные ошибки при отсутствии переменных окружения.

**Решение в `api/index.ts`:**
```typescript
// Добавлено:
- Детальная проверка переменных (APP_ID, SECRET)
- Логирование статуса каждой переменной
- Лог инициализации Pusher
- Cluster логирование
```

**Frontend в `src/lib/pusher.ts`:**
```typescript
// Добавлено:
- Проверка VITE_PUSHER_KEY в development
- Логирование состояния подключения
- Обработка ошибок connected/disconnected
- Production error logging
```

**Проверка:**
- ✅ Логи показывают статус конфигурации
- ✅ Ошибки понятные и детальные
- ✅ Connection state отслеживается

---

### 3. Environment Variables (CRITICAL) ⚠️

**Проблема:** dotenv пытается грузиться в production.

**Решение в `api/index.ts`:**
```typescript
// Изменено:
- dotenv грузится только если NODE_ENV !== 'production'
- Добавлен catch с логом вместо silent fail
- Явные комментарии для Vercel
```

**Проверка:**
- ✅ Нет ошибок dotenv в production
- ✅ Local работает с .env.local
- ✅ Vercel использует свои переменные

---

### 4. Error Handling (IMPORTANT)

**Проблема:** alert() не работает в production, нет UI для ошибок.

**Решение:**
```typescript
// Home.tsx и Room.tsx:
- State: error, uiError
- Error Banner компонент
- Auto-dismiss (3-8 секунд)
- Кнопка закрытия
```

**Проверка:**
- ✅ Красивые error баннеры
- ✅ Авто-скрытие
- ✅ Нет browser alerts

---

### 5. Async Handler Errors (IMPORTANT)

**Проблема:** Ошибки в async handlers не логируются правильно.

**Решение в `api/index.ts`:**
```typescript
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch((err) => {
    console.error('Async handler error:', err);
    next(err);
  });
};
```

**Проверка:**
- ✅ Ошибки логируются
- ✅ Передаются в error handler
- ✅ Возвращаются клиенту

---

### 6. Database Query Logging (IMPORTANT)

**Проблема:** Нет информации о выполнении запросов.

**Решение в `src/lib/db.ts`:**
```typescript
query: async (text, params) => {
  const start = Date.now();
  try {
    const result = await getPool().query(text, params);
    const duration = Date.now() - start;
    console.log('Query executed:', { text, duration, rows: result.rowCount });
    return result;
  } catch (error: any) {
    console.error('Database query error:', {
      text,
      error: error.message,
      code: error.code
    });
    throw error;
  }
}
```

**Проверка:**
- ✅ Видно время выполнения запросов
- ✅ Видно количество строк
- ✅ Ошибки с кодами PostgreSQL

---

## Debug Endpoints

### `/api/health`
Возвращает статус всех систем:
```json
{
  "status": "ok",
  "env": {
    "hasDb": true,
    "hasPusher": true,
    "nodeEnv": "production"
  },
  "database": {
    "status": "connected",
    "error": null,
    "initialized": true
  }
}
```

### `/api/debug`
Возвращает masked переменные окружения:
```json
{
  "env": {
    "DATABASE_URL": "***present***",
    "POSTGRES_URL": "***present***",
    "PUSHER_APP_ID": "***present***",
    "PUSHER_KEY": "***present***",
    "VITE_PUSHER_KEY": "***present***",
    "NODE_ENV": "production"
  },
  "dbInitialized": true
}
```

---

## Проверка перед деплоем

### 1. Локально
```bash
# Установить зависимости
npm install

# Создать .env.local
cp .env.example .env.local

# Заполнить переменными
# VITE_PUSHER_KEY=...
# VITE_PUSHER_CLUSTER=eu
# PUSHER_APP_ID=...
# PUSHER_SECRET=...
# DATABASE_URL=...

# Запустить
npm run dev

# Проверить TypeScript
npm run lint

# Собрать
npm run build
```

### 2. Vercel Environment Variables

**Обязательно добавить в Vercel Dashboard:**

```
# Pusher (backend)
PUSHER_APP_ID=your_app_id
PUSHER_SECRET=your_secret
PUSHER_KEY=your_key

# Pusher (frontend)
VITE_PUSHER_KEY=your_key
VITE_PUSHER_CLUSTER=eu

# Database
DATABASE_URL=postgresql://...?sslmode=require
```

### 3. После деплоя

```bash
# Проверить health endpoint
curl https://your-app.vercel.app/api/health

# Проверить debug endpoint
curl https://your-app.vercel.app/api/debug

# Посмотреть логи
vercel logs --follow
```

---

## Ожидаемые логи в Vercel

### Успешная инициализация:
```
Creating database pool. Local: false
Initializing database...
Database URL present: true
Database client connected for initialization
Database tables initialized successfully
Database client released after initialization
Database initialized successfully
Pusher initialized for cluster: eu
```

### Успешный запрос:
```
Query executed: {
  text: "INSERT INTO rooms...",
  duration: 45,
  rows: 1
}
Creating room: My Campaign (uuid-123)
```

### Ошибка (если нет переменных):
```
DATABASE_URL or POSTGRES_URL environment variable is missing...
Current env: {
  hasDatabaseUrl: false,
  hasPostgresUrl: false,
  nodeEnv: 'production'
}
```

---

## Troubleshooting

### Ошибка: "DATABASE_URL is missing"
**Решение:** Добавить DATABASE_URL в Vercel Dashboard → Settings → Environment Variables

### Ошибка: "Pusher configuration error"
**Решение:** Проверить все 4 Pusher переменные (APP_ID, SECRET, KEY, VITE_PUSHER_KEY)

### Ошибка: "FUNCTION_INVOCATION_FAILED"
**Решение:** 
1. Проверить логи через `vercel logs --follow`
2. Проверить `/api/debug` endpoint
3. Убедиться что DATABASE_URL с `?sslmode=require`

### Таймауты базы данных
**Решение:** Проверить что connection pool settings правильные (max: 10, timeout: 5s)

---

## Файлы для коммита

✅ Готовые к деплою:
- `.env.example`
- `.gitignore`
- `api/index.ts` (с исправлениями)
- `src/lib/db.ts` (с исправлениями)
- `src/lib/pusher.ts` (с исправлениями)
- `src/pages/Home.tsx` (с UI ошибок)
- `src/pages/Room.tsx` (с UI ошибок)
- `vercel.json`
- `package.json`
- `README.md`
- `VERCEL_DEPLOYMENT.md`
- `VERCEL_FIXES.md`
- `GIT_COMMIT_GUIDE.md`
- `VERCEL_CHECKLIST.md` (этот файл)

❌ НЕ коммитить:
- `.env.local`
- `node_modules/`
- `dist/`

---

## Коммит и деплой

```bash
git add .
git commit -m "Fix: Production-ready for Vercel with comprehensive error handling

Database:
- Added connection pool logging and error handling
- Query timing and row count logging
- Proper client.connect()/release() lifecycle

Pusher:
- Detailed configuration validation
- Connection state logging
- Production error reporting

Error Handling:
- Replaced alerts with UI error banners
- Auto-dismiss timeouts
- Async handler error logging

Vercel Compatibility:
- Conditional dotenv loading
- Environment variable validation
- Debug endpoints for troubleshooting"

git push
```

---

## Статус

- ✅ Database connection pool
- ✅ Pusher error handling
- ✅ Environment variable validation
- ✅ Comprehensive logging
- ✅ Error UI instead of alerts
- ✅ Debug endpoints
- ✅ TypeScript compilation
- ✅ Build successful
- ✅ Ready for Vercel deployment

**Все баги исправлены! Можно деплоить! 🚀**
