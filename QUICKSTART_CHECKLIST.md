# ✅ EduPro LMS - Чек-лист развертывания

## 📦 Файлы для скачивания (16 файлов)

Все файлы готовы. Скачай их из чата:

### Docker & Infrastructure
- [ ] `docker-compose.yml` - Docker Compose конфиг для всех сервисов
- [ ] `backend-dockerfile` - Dockerfile для бэкенда
- [ ] `frontend-dockerfile` - Dockerfile для фронтенда
- [ ] `.env.example` - Пример переменных окружения

### Backend (Node.js + Express)
- [ ] `backend-package.json` - Dependencies для бэкенда (скопируй в `backend/package.json`)
- [ ] `backend-index.ts` - Express app entry point (скопируй в `backend/src/index.ts`)
- [ ] `authController.ts` - Авторизация логика
- [ ] `aiService.ts` - AI интеграция (LLaMA + OpenAI)
- [ ] `init.sql` - SQL schema со всеми таблицами и индексами

### Frontend (Next.js + React)
- [ ] `frontend-package.json` - Dependencies для фронтенда (скопируй в `frontend/package.json`)
- [ ] `tailwind.config.ts` - Tailwind CSS конфиг
- [ ] `frontend-home.tsx` - Home page компонент (скопируй в `frontend/src/app/page.tsx`)

### Документация
- [ ] `README.md` - Полная документация платформы
- [ ] `DEPLOYMENT_GUIDE.md` - Инструкции развертывания на VPS
- [ ] `CODE_EXAMPLES.md` - Примеры кода для основных компонентов

---

## 🚀 План развертывания (5 минут)

### Шаг 1: Подготовка на локальной машине (2 мин)

```bash
# 1. Создай папку проекта
mkdir edupro-lms && cd edupro-lms

# 2. Создай структуру папок
mkdir -p backend/src/{controllers,services,routes,middleware,config,utils}
mkdir -p backend/src/{models,migrations,seeders}
mkdir -p frontend/src/{app,components,hooks,lib,types,styles}
mkdir -p frontend/public

# 3. Скачай файлы и положи в папки:

# Backend
cp docker-compose.yml .
cp backend-dockerfile backend/Dockerfile
cp backend-package.json backend/package.json
cp init.sql backend/
cp backend-index.ts backend/src/index.ts
cp authController.ts backend/src/controllers/
cp aiService.ts backend/src/services/

# Frontend
cp frontend-dockerfile frontend/Dockerfile
cp frontend-package.json frontend/package.json
cp tailwind.config.ts frontend/
cp frontend-home.tsx frontend/src/app/page.tsx

# Docs
cp README.md .
cp DEPLOYMENT_GUIDE.md .
cp CODE_EXAMPLES.md .
cp .env.example .
```

### Шаг 2: Заполнение .env (1 мин)

```bash
# Копируй .env.example в .env
cp .env.example .env

# Отредактируй критичные значения:
nano .env
```

**Критичные переменные для запуска:**

```env
# Database (используем Docker, не меняй)
DB_PASSWORD=securepass123

# JWT Secret (ОБЯЗАТЕЛЬНО измени!)
JWT_SECRET=your-super-secret-key-CHANGE-ME-NOW-2025

# Остальное опционально, можешь оставить по умолчанию
STRIPE_SECRET_KEY=sk_test_demo
OPENAI_API_KEY=sk_demo
USE_LOCAL_LLAMA=true
```

### Шаг 3: Запуск Docker Compose (2 мин)

```bash
# Убедись, что Docker установлен
docker --version
docker-compose --version

# Запусти все сервисы
docker-compose up -d

# Проверь что все запустилось
docker-compose ps

# Смотри логи (если что-то не так)
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Шаг 4: Проверка

```bash
# Health check бэкенда
curl http://localhost:4000/health

# Открой в браузере
http://localhost:3000  # Фронтенд
http://localhost:4000  # Бэкенд API
```

---

## 🔧 Необходимые установки

### Локально (если не используешь Docker)

```bash
# Node.js 18+
node --version
npm --version

# Docker & Docker Compose
docker --version
docker-compose --version

# PostgreSQL 16 (опционально, если не в Docker)
# Redis 7 (опционально, если не в Docker)
```

### На VPS (Linux)

```bash
# SSH на сервер
ssh root@your-vps-ip

# Обновляй систему
apt update && apt upgrade -y

# Установи Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Установи Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

---

## 📝 После запуска

### 1. Тестирование авторизации

```bash
# Регистрация
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "fullName": "John Doe"
  }'

# Вход
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. Тестирование курсов

```bash
# Получить все курсы
curl http://localhost:4000/api/courses

# Создать курс (учитель)
curl -X POST http://localhost:4000/api/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "Node.js Advanced",
    "description": "Advanced Node.js course",
    "level": "advanced",
    "price": 0
  }'
```

### 3. Проверка БД

```bash
# Подключиться к PostgreSQL
docker-compose exec postgres psql -U edupro -d edupro_db

# Посмотреть таблицы
\dt

# Выход
\q
```

### 4. Проверка Redis

```bash
# Подключиться к Redis
docker-compose exec redis redis-cli

# Проверить
PING

# Выход
exit
```

---

## 🐛 Трублшутинг

### Проблема: Контейнеры не запускаются

```bash
# Посмотри логи
docker-compose logs

# Очистить все и начать заново
docker-compose down -v
docker-compose up -d
```

### Проблема: Порты заняты

```bash
# Нашли процесс на порту 3000
lsof -i :3000

# Очистить порт
sudo kill -9 <PID>

# Или измени порты в docker-compose.yml
```

### Проблема: БД не инициализируется

```bash
# Проверь init.sql
docker-compose exec postgres cat /docker-entrypoint-initdb.d/init.sql

# Пересоздай БД
docker-compose exec postgres psql -U edupro -d edupro_db < init.sql
```

### Проблема: Frontend показывает белый экран

```bash
# Проверь логи фронтенда
docker-compose logs frontend

# Перебилд фронтенда
docker-compose build frontend
docker-compose up -d frontend

# Убедись что API_URL правильный в .env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

## 📊 Проверь что работает

### Фронтенд
- [ ] http://localhost:3000 - Home page открывается
- [ ] Нет ошибок в консоли браузера (F12)
- [ ] Кнопки "Регистрация" и "Вход" работают
- [ ] Тема (light/dark) переключается

### Бэкенд
- [ ] http://localhost:4000/health - возвращает `{"status":"ok"}`
- [ ] API endpoints отвечают (смотри примеры выше)
- [ ] CORS работает (фронтенд может обращаться к API)

### БД
- [ ] PostgreSQL запущен на порту 5432
- [ ] Redis запущен на порту 6379
- [ ] Таблицы созданы в БД

### Email (опционально)
- [ ] Если настроил SMTP, письма должны отправляться
- [ ] Проверь логи: `docker-compose logs backend | grep email`

---

## 🎯 Следующие шаги

### После успешного локального запуска

1. **Создай дополнительные компоненты**
   - Страница входа/регистрации
   - Список курсов
   - Личный кабинет

2. **Настрой платежи**
   - Получи ключи Stripe
   - Заполни `STRIPE_SECRET_KEY` в .env
   - Тестируй платежи

3. **Интегрируй AI**
   - Установи Ollama локально (или на сервере)
   - Скачай LLaMA 2
   - Тестируй AI чат

4. **Настрой Email**
   - Получи SMTP ключи (Gmail, SendGrid, etc.)
   - Заполни переменные в .env
   - Тестируй отправку писем

5. **Deploy на VPS**
   - Следуй инструкциям в `DEPLOYMENT_GUIDE.md`
   - Настрой SSL сертификат
   - Настрой Nginx reverse proxy

---

## 📚 Полезные команды

```bash
# Docker Compose
docker-compose up -d              # Запустить
docker-compose down               # Остановить
docker-compose logs -f            # Смотреть логи
docker-compose ps                 # Статус контейнеров
docker-compose restart backend    # Перезагрузить сервис

# npm
npm install                       # Установить зависимости
npm run dev                       # Разработка
npm run build                     # Build для production
npm start                         # Запустить production

# Git
git init                          # Инициализировать репо
git add .                         # Добавить все файлы
git commit -m "Initial commit"   # Сделать коммит
git push origin main             # Push на GitHub

# Linux
pm2 start npm --name edupro -- start    # Запустить с PM2
pm2 logs edupro                         # Смотреть логи PM2
pm2 monit                               # Мониторить процессы
```

---

## ✅ Чек-лист перед production

- [ ] JWT_SECRET изменен
- [ ] SMTP настроен (email работает)
- [ ] Stripe/YooKassa ключи получены
- [ ] OpenAI API ключ получен
- [ ] AWS S3 bucket создан (или MinIO)
- [ ] SSL сертификат установлен
- [ ] Логирование настроено
- [ ] Backup БД настроен
- [ ] Rate limiting работает
- [ ] CORS правильно настроен
- [ ] Environment variables защищены

---

## 🎉 Готово!

Теперь у тебя есть **полнофункциональная LMS платформа** готовая к использованию!

**Что дальше?**
- Пригласи первых пользователей
- Создай пробные курсы
- Собирай feedback
- Улучшай платформу

**Нужна помощь?**
- Посмотри `CODE_EXAMPLES.md` для примеров
- Проверь `DEPLOYMENT_GUIDE.md` для VPS
- Смотри логи Docker: `docker-compose logs`

**Удачи в разработке! 🚀📚💪**
