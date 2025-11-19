# 🎓 EduPro LMS Platform

**Платформа электронного обучения нового поколения** с поддержкой AI, интерактивных курсов, системой сертификации и аналитикой.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14%2B-blue)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-blueviolet)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-0db7ed)](https://www.docker.com/)

## 🚀 Особенности

### 🧠 Интеллектуальное обучение
- **AI-помощник** с поддержкой локальных моделей (Ollama) и OpenAI
- **Персонализированные рекомендации** на основе прогресса и стиля обучения
- **Контекстное обучение** с историей разговоров и памятью
- **Генерация практики** по темам с адаптивной сложностью

### 👥 Обширные возможности пользователей
- **Ролевая система**: студент, преподаватель, админ, тестер
- **Социальное обучение**: учебные группы, чаты, рейтинг
- **Гибкие тарифы**: подписки, разовые покупки, инвайт-коды
- **Многоязычность**: поддержка RU, EN, ES, FR, DE

### 📚 Образовательные инструменты
- **Многоформатные уроки**: видео, текст, интерактив, квизы
- **Разные типы заданий**: квизы, код, эссе, загрузка файлов
- **Система сертификации** с верифицируемыми сертификатами
- **Прогресс-трекинг** с подробной аналитикой

### 🔐 Безопасность и масштабируемость
- **Современная аутентификация**: OAuth, 2FA, JWT
- **Защита от атак**: rate limiting, CSRF, XSS, SQL injection
- **Микросервисная архитектура** с Redis, PostgreSQL, MongoDB
- **Готовность к продакшену** с Docker и CI/CD

## 📋 Содержание

- [Технологии](#-технологии)
- [Архитектура](#-архитектура)
- [Быстрый старт](#-быстрый-старт)
- [Конфигурация](#-конфигурация)
- [Разработка](#-разработка)
- [Деплоймент](#-деплоймент)
- [API Документация](#-api-документация)
- [Тестирование](#-тестирование)
- [Безопасность](#-безопасность)
- [Сообщество](#-сообщество)

## 🛠️ Технологии

### Backend
- **Node.js** (v18+) - серверная платформа
- **Express.js** - веб-фреймворк
- **TypeScript** - строгая типизация
- **PostgreSQL** - основная БД
- **Redis** - кэширование и сессии
- **MongoDB** - документо-ориентированная БД
- **Sequelize** - ORM
- **JWT** - аутентификация
- **Socket.IO** - WebSocket
- **Bull** - очереди задач
- **OpenAI/Ollama** - AI интеграция

### Frontend
- **Next.js 14** - фреймворк
- **React 18** - UI библиотека
- **TypeScript** - строгая типизация
- **Tailwind CSS** - стилизация
- **Radix UI** - компоненты
- **Zustand** - состояние
- **React Hook Form** - формы
- **Lucide React** - иконки
- **Recharts** - графики
- **React Player** - видео
- **Stripe** - платежи

### Инфраструктура
- **Docker** - контейнеризация
- **Docker Compose** - оркестрация
- **Nginx** - reverse proxy
- **Prometheus** - мониторинг
- **Grafana** - визуализация
- **Elasticsearch** - поиск

## 🏗️ Архитектура

```
┌─────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   Frontend      │    │     Backend      │    │   Infrastructure │
│   (Next.js)     │◄──►│   (Express.js)   │◄──►│   (PostgreSQL,   │
│                 │    │                  │    │    Redis, etc.)  │
└─────────────────┘    └──────────────────┘    └──────────────────┘
        │                       │
        │              ┌──────────────────┐
        └─────────────►│      AI API      │
                       │   (OpenAI/Ollama)│
                       └──────────────────┘
                               │
                               │
                       ┌──────────────────┐
                       │   Socket.IO      │
                       │  (Real-time Comm)│
                       └──────────────────┘
```

### Микросервисы
- **Auth Service** - аутентификация и авторизация
- **Course Service** - управление курсами
- **Lesson Service** - уроки и контент
- **Assignment Service** - задания и сабмиты
- **Payment Service** - платежи и подписки
- **Notification Service** - уведомления
- **AI Service** - интеллектуальные функции
- **Analytics Service** - аналитика и метрики

## 🚀 Быстрый старт

### Требования
- [Node.js](https://nodejs.org/) (v18+)
- [Docker](https://www.docker.com/) и [Docker Compose](https://docs.docker.com/compose/)
- [PostgreSQL](https://www.postgresql.org/) (если запускать локально)
- [Redis](https://redis.io/) (если запускать локально)

### Установка

1. **Клонирование репозитория**
```bash
git clone https://github.com/your-org/edupro-lms.git
cd edupro-lms
```

2. **Конфигурация переменных окружения**
```bash
cp .env.example .env
# Отредактируйте .env файл с вашими настройками
```

3. **Установка зависимостей**
```bash
# Установка зависимостей для бэкенда
cd backend
npm install

# Установка зависимостей для фронтенда
cd ../frontend
npm install
```

4. **Запуск через Docker Compose (рекомендуется)**
```bash
# Запуск всех сервисов
docker-compose up -d

# Инициализация базы данных
docker-compose exec backend npm run migrate

# Создание первых пользователей
docker-compose exec backend npm run seed
```

5. **Запуск в режиме разработки**
```bash
# В одном терминале запустите бэкенд
cd backend && npm run dev

# В другом терминале запустите фронтенд
cd frontend && npm run dev
```

### Запуск с локальным PostgreSQL и Redis
```bash
# Установка локальных сервисов (если не используете Docker)
docker run -d --name edupro-postgres -p 5432:5432 -e POSTGRES_DB=edupro_db -e POSTGRES_USER=edupro -e POSTGRES_PASSWORD=securepass123 postgres:15-alpine
docker run -d --name edupro-redis -p 6379:6379 -e REDIS_PASSWORD=redispass123 redis:7-alpine

# Запуск приложения
cd backend && npm run dev
cd frontend && npm run dev
```

## ⚙️ Конфигурация

### Обязательные переменные окружения

#### База данных
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=edupro_db
DB_USER=edupro
DB_PASSWORD=securepass123
```

#### Безопасность
```env
JWT_SECRET=your-super-secret-key-change-in-prod
JWT_REFRESH_SECRET=refresh-secret-key-change-in-prod
```

#### AI
```env
USE_LOCAL_LLAMA=true
OLLAMA_BASE_URL=http://localhost:11434
# Или для OpenAI:
OPENAI_API_KEY=your-openai-api-key
```

#### Платежи
```env
STRIPE_SECRET_KEY=sk_test_your_stripe_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_key
```

### Дополнительные опции
Смотрите полный список в файле [`.env.example`](./.env.example)

## 🛠️ Разработка

### Структура проекта
```
edupro-lms/
├── backend/                 # Бэкенд приложения
│   ├── src/
│   │   ├── controllers/     # Бизнес-логика
│   │   ├── models/          # Модели БД
│   │   ├── routes/          # Роуты API
│   │   ├── services/        # Бизнес-сервисы
│   │   ├── middleware/      # Middleware
│   │   ├── utils/           # Утилиты
│   │   ├── config/          # Конфигурации
│   │   └── types/           # TypeScript типы
│   ├── Dockerfile           # Docker образ
│   ├── package.json         # Зависимости
│   └── .env.example         # Пример env файла
├── frontend/                # Фронтенд приложения
│   ├── src/
│   │   ├── app/             # Next.js app router
│   │   ├── components/      # React компоненты
│   │   ├── hooks/           # Кастомные хуки
│   │   ├── lib/             # Библиотеки
│   │   ├── types/           # TypeScript типы
│   │   └── styles/          # Глобальные стили
│   ├── public/              # Статические файлы
│   ├── Dockerfile           # Docker образ
│   └── package.json         # Зависимости
├── docker-compose.yml      # Docker оркестрация
├── nginx/                  # Конфигурации Nginx
├── docs/                   # Документация
└── .github/                # CI/CD конфигурации
```

### Стиль кодирования
- TypeScript для типизации
- ESLint и Prettier для форматирования
- Commitizen для семантических коммитов
- Husky для git hooks

### Команды разработки

#### Backend
```bash
npm run dev            # Запуск в режиме разработки
npm run build          # Сборка для продакшена
npm run test           # Запуск тестов
npm run lint           # Проверка линтером
npm run migrate        # Миграции БД
npm run seed           # Сиды данных
```

#### Frontend
```bash
npm run dev            # Запуск в режиме разработки
npm run build          # Сборка для продакшена
npm run test           # Запуск тестов
npm run lint           # Проверка линтером
npm run type-check     # Проверка типов
```

## 🚀 Деплоймент

### На VPS с Docker

```bash
# Установка Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Клонирование проекта
git clone https://github.com/your-org/edupro-lms.git
cd edupro-lms

# Настройка .env
cp .env.example .env
# Редактируем .env под продакшен

# Запуск
docker-compose up -d

# Миграции
docker-compose exec backend npm run migrate

# Проверка статуса
docker-compose ps
```

### С Nginx reverse proxy

Создайте файл `/etc/nginx/sites-available/edupro`:

```nginx
upstream backend {
    server backend:4000;
}

upstream frontend {
    server frontend:3000;
}

server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### CI/CD Pipeline
Смотрите примеры в [`.github/workflows/`](./.github/workflows/)

## 📚 API Документация

API автоматически документирован через Swagger и доступен по адресу:
- `http://localhost:4000/api-docs` (в режиме разработки)
- `/api-docs` (в продакшене)

Также смотрите файл [swagger.yaml](./swagger.yaml) для полной спецификации.

### Основные эндпоинты

#### Аутентификация
```
POST   /api/auth/register          # Регистрация
POST   /api/auth/login             # Вход
POST   /api/auth/refresh           # Обновление токена
POST   /api/auth/logout            # Выход
POST   /api/auth/oauth/:provider   # OAuth
```

#### Курсы
```
GET    /api/courses                # Список курсов
POST   /api/courses                # Создание курса
GET    /api/courses/:id            # Детали курса
PUT    /api/courses/:id            # Обновление курса
DELETE /api/courses/:id            # Удаление курса
POST   /api/courses/:id/enroll     # Запись на курс
```

#### Уроки
```
GET    /api/courses/:courseId/lessons        # Уроки курса
POST   /api/courses/:courseId/lessons        # Создание урока
GET    /api/lessons/:id                      # Детали урока
PUT    /api/lessons/:id                      # Обновление урока
DELETE /api/lessons/:id                      # Удаление урока
```

#### Задания
```
POST   /api/lessons/:lessonId/assignments    # Создание задания
GET    /api/assignments/:id                  # Детали задания
POST   /api/assignments/:id/submit           # Отправка решения
GET    /api/submissions?assignmentId=:id     # Сабмиты задания
```

#### Платежи
```
POST   /api/payments/create                  # Создание платежа
POST   /api/payments/webhook                 # Stripe webhook
GET    /api/payments/:id                     # Детали платежа
GET    /api/my-payments                      # Мои платежи
```

#### AI
```
POST   /api/ai/chat/send                     # Чат с AI
GET    /api/ai/chat/history/:courseId        # История чата
POST   /api/ai/generate-hint/:assignmentId   # Генерация подсказки
POST   /api/ai/generate-practice/:topic      # Генерация практики
```

## 🧪 Тестирование

### Backend тестирование
```bash
# Запуск всех тестов
npm run test

# Запуск с покрытием
npm run test:coverage

# Запуск в watch режиме
npm run test:watch
```

### Frontend тестирование
```bash
# Unit тесты
npm run test

# E2E тесты (Playwright)
npm run test:e2e

# Тестирование UI (Storybook)
npm run storybook
```

### Типы тестов
- **Unit** - тестирование индивидуальных функций
- **Integration** - тестирование взаимодействия между компонентами
- **E2E** - тестирование сценариев пользователя
- **Load** - тестирование производительности
- **Security** - тестирование безопасности

## 🔐 Безопасность

### Защита от атак
- **Rate Limiting** - ограничение запросов
- **CORS** - политики кросс-домена
- **CSRF** - защита от поддельных запросов
- **XSS** - очистка сценариев
- **SQL Injection** - подготовленные выражения
- **Authentication** - JWT токены с валидацией
- **Authorization** - ролевая система доступа

### Рекомендации по безопасности
1. Используйте strong passwords
2. Включите 2FA для админов
3. Регулярно обновляйте зависимости
4. Используйте HTTPS везде
5. Регулярно ротируйте токены
6. Ограничивайте доступ к API
7. Мониторьте логи аномалий

### Регулярные аудиты
```bash
# Аудит уязвимостей
npm audit

# Проверка устаревших пакетов
npm outdated

# Сканирование безопасности
npm run security:scan  # если настроено
```

## 🤝 Сообщество

### Вклад в проект
Смотрите [CONTRIBUTING.md](./CONTRIBUTING.md) для подробной информации о том, как внести вклад.

### Кодекс поведения
Смотрите [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) для правил поведения в сообществе.

### Поддержка
- 💬 [GitHub Discussions](https://github.com/your-org/edupro-lms/discussions) - обсуждения и вопросы
- 🐛 [GitHub Issues](https://github.com/your-org/edupro-lms/issues) - баг-репорты
- 📧 support@edupro.com - техническая поддержка
- 📚 [Документация](./docs/) - руководства и гайды

## 📄 Лицензия

MIT License - смотрите файл [LICENSE](./LICENSE) для подробностей.

## 🙏 Благодарности

- [Next.js](https://nextjs.org/) - замечательный фреймворк для React
- [Tailwind CSS](https://tailwindcss.com/) - отличная утилита для стилей
- [PostgreSQL](https://www.postgresql.org/) - мощная и надежная БД
- [Redis](https://redis.io/) - быстрое хранилище данных
- [OpenAI](https://openai.com/) - платформа для AI
- [Ollama](https://ollama.ai/) - локальные LLM
- [Stripe](https://stripe.com/) - платежная инфраструктура

---

<div align="center">

**EduPro LMS** © 2025 | Построено для лучшего образования

[🏠 Домой](.) | [📖 Документация](./docs/) | [🐛 Баг-трекер](./issues) | [💬 Чат](./discussions)

</div>