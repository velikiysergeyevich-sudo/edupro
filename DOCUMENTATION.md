# EduPro LMS - Полная документация

## 📚 Содержание

1. [Обзор проекта](#-обзор-проекта)
2. [Архитектура системы](#-архитектура-системы)
3. [Технологический стек](#-технологический-стек)
4. [Установка и настройка](#-установка-и-настройка)
5. [Конфигурация](#-конфигурация)
6. [API документация](#-api-документация)
7. [Безопасность](#-безопасность)
8. [Мониторинг и логирование](#-мониторинг-и-логирование)
9. [Тестирование](#-тестирование)
10. [Развертывание](#-развертывание)
11. [Поддержка и обслуживание](#-поддержка-и-обслуживание)

## 🎯 Обзор проекта

EduPro LMS - это полнофункциональная платформа электронного обучения с поддержкой AI, платежами, сертификатами и аналитикой. Платформа позволяет создавать и продавать курсы, организовывать учебные процессы с поддержкой интерактивных материалов, системы заданий, чата с AI-ассистентом и других современных образовательных технологий.

### 🎓 Основные функции

#### Для студентов:
- Поиск и прохождение курсов
- Интерактивные уроки с различными типами контента
- Задания и квизы с автоматической проверкой
- AI-ассистент для помощи в обучении
- Система прогресса и достижений
- Сертификаты по окончании курсов
- Учебные группы для совместного обучения

#### Для преподавателей:
- Создание и редактирование курсов
- Управление уроками и заданиями
- Анализ успеваемости студентов
- Инструменты для интерактивного обучения
- Монетизация курсов

#### Для администраторов:
- Управление пользователями и курсами
- Аналитика платформы
- Финансовая отчетность
- Модерация контента

## 🏗️ Архитектура системы

### 📐 Общая архитектура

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

### 🧩 Микросервисы

#### 1. **Auth Service** - `backend/services/auth`
- Обработка аутентификации и авторизации
- JWT токены и сессии
- OAuth интеграции (Google, GitHub, Facebook)
- 2FA и безопасность

#### 2. **Course Service** - `backend/services/courses`
- Управление курсами и контентом
- Категории и теги
- Поиск и фильтрация
- Рейтинги и отзывы

#### 3. **Lesson Service** - `backend/services/lessons`
- Управление уроками и материалами
- Различные типы контента (видео, текст, интерактив)
- Прогресс и завершение

#### 4. **Assignment Service** - `backend/services/assignments`
- Управление заданиями и сабмитами
- Разные типы заданий (quiz, code, essay, file_upload)
- Автоматическая проверка и оценка

#### 5. **Payment Service** - `backend/services/payments`
- Обработка платежей (Stripe, YooKassa, PayPal)
- Подписки и членство
- Вебхуки и нотификации

#### 6. **AI Service** - `backend/services/ai`
- Интеграция с OpenAI и локальными моделями
- Персонализированные рекомендации
- AI-чата для обучения

#### 7. **Notification Service** - `backend/services/notifications`
- Система уведомлений
- Email, push, in-app уведомления
- Персонализированные уведомления

## 💻 Технологический стек

### 🎨 Frontend
| Технология | Назначение |
|------------|------------|
| Next.js 14 | SSR/SSG фреймворк |
| React 18 | UI библиотека |
| TypeScript | Строгая типизация |
| Tailwind CSS | Стилизация |
| Radix UI | Аccessible компоненты |
| Zustand | Менеджмент состояния |
| React Hook Form | Работа с формами |
| Recharts | Графики и диаграммы |

### ⚙️ Backend
| Технология | Назначение |
|------------|------------|
| Node.js 18+ | Runtime |
| Express.js | Web фреймворк |
| TypeScript | Строгая типизация |
| PostgreSQL | Основная БД |
| Redis | Кэширование и сессии |
| Sequelize | ORM |
| JWT | Аутентификация |
| Socket.IO | Real-time коммуникации |
| Bull | Очереди задач |

### 🗄️ Базы данных
| Технология | Назначение |
|------------|------------|
| PostgreSQL | Основная БД для хранения пользователей, курсов, заданий |
| Redis | Кэширование, сессии, очереди задач |
| MongoDB | Хранение бинарных данных, логов, файлов |

### 🚀 Инфраструктура
| Технология | Назначение |
|------------|------------|
| Docker | Контейнеризация |
| Docker Compose | Оркестрация |
| Nginx | Reverse proxy |
| PM2 | Процесс менеджмент |
| Prometheus | Мониторинг |
| Grafana | Визуализация |

## 🛠️ Установка и настройка

### 📋 Требования

#### Минимальные системные требования:
- **OS**: Linux (Ubuntu 20.04+, CentOS 8+), Windows 10+, macOS 12+
- **RAM**: 4GB (рекомендуется 8GB+)
- **CPU**: 2+ ядра (рекомендуется 4+)
- **Диск**: 10GB+ свободного места
- **Node.js**: 18.17.0 или выше
- **Docker**: 20.10+ (для контейнеризации)
- **Docker Compose**: v2.0+

#### Установка зависимостей:

```bash
# Установка Node.js (если не установлен)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Установка Docker (Ubuntu)
sudo apt update
sudo apt install ca-certificates curl gnupg lsb-release
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo usermod -aG docker $USER
```

### 🚀 Быстрый старт

```bash
# Клонирование репозитория
git clone https://github.com/your-org/edupro-lms.git
cd edupro-lms

# Установка зависимостей для backend
cd backend
npm install

# Установка зависимостей для frontend
cd ../frontend
npm install

# Возврат в корень проекта
cd ..

# Копирование файлов конфигурации
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Запуск с Docker Compose
docker-compose up -d --build
```

### 🐳 Запуск в Docker

```bash
# Разработка
docker-compose -f docker-compose.dev.yml up --build

# Продакшн
docker-compose -f docker-compose.prod.yml up -d --build
```

## ⚙️ Конфигурация

### 🗂️ Структура проекта

```
edupro-lms/
├── backend/                 # Бэкенд приложения
│   ├── src/                 # Исходный код
│   │   ├── controllers/     # Бизнес-логика
│   │   ├── models/          # Модели БД
│   │   ├── routes/          # API маршруты
│   │   ├── services/        # Бизнес-сервисы
│   │   ├── middleware/      # Middleware
│   │   ├── utils/           # Утилиты
│   │   ├── config/          # Конфигурации
│   │   └── types/           # TypeScript типы
│   ├── migrations/          # БД миграции
│   ├── seeders/             # БД сиды
│   ├── tests/               # Тесты
│   ├── Dockerfile           # Docker образ
│   └── package.json         # Зависимости
├── frontend/                # Фронтенд приложения
│   ├── src/                 # Исходный код
│   │   ├── app/             # Next.js app router
│   │   ├── components/      # React компоненты
│   │   ├── lib/             # Библиотеки
│   │   ├── hooks/           # Кастомные хуки
│   │   ├── types/           # TypeScript типы
│   │   └── styles/          # Глобальные стили
│   ├── public/              # Статические файлы
│   ├── Dockerfile           # Docker образ
│   └── package.json         # Зависимости
├── nginx/                   # Nginx конфигурации
├── docker/                  # Docker конфигурации
├── scripts/                 # Утилиты и скрипты
├── docs/                    # Документация
├── tests/                   # Тесты
├── docker-compose.yml       # Docker Compose конфигурация
└── README.md               # Основная документация
```

### 🔧 Конфигурационные файлы

#### .env файлы

**backend/.env**:
```env
# Environment
NODE_ENV=production
PORT=4000
FRONTEND_URL=https://edupro.com
BACKEND_URL=https://api.edupro.com

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=edupro_db
DB_USER=edupro
DB_PASSWORD=securepass123
DB_SSL=false

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redispass123
REDIS_DB=0

# Security
JWT_SECRET=your-super-long-secret-key-at-least-32-chars
JWT_EXPIRE=24h
JWT_REFRESH_SECRET=your-super-long-refresh-secret-key
JWT_REFRESH_EXPIRE=7d

# Payment Gateways
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=no-reply@edupro.com

# AI Service
OLLAMA_BASE_URL=http://localhost:11434
# Or for OpenAI:
OPENAI_API_KEY=your-openai-api-key

# File Storage
AWS_S3_BUCKET=edupro-uploads
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_REGION=us-east-1

# Security
RECAPTCHA_SECRET_KEY=your-recaptcha-secret
SENTRY_DSN=https://your-sentry-dsn
```

## 📡 API документация

### 🔐 Аутентификация

Все защищенные API эндпоинты требуют JWT токен в заголовке:

```
Authorization: Bearer <your-jwt-token>
```

### 📚 Основные эндпоинты

#### Аутентификация и пользователи
```
POST   /api/auth/register          # Регистрация
POST   /api/auth/login             # Вход
POST   /api/auth/refresh           # Обновление токена
POST   /api/auth/logout            # Выход
GET    /api/auth/me                # Профиль текущего пользователя
PUT    /api/auth/me                # Обновление профиля
POST   /api/auth/change-password   # Смена пароля
POST   /api/auth/forgot-password   # Восстановление пароля
POST   /api/auth/reset-password    # Сброс пароля через токен
POST   /api/auth/verify-email      # Подтверждение email
POST   /api/auth/resend-verification # Повторная отправка подтверждения
```

#### Курсы
```
GET    /api/courses                # Список курсов
POST   /api/courses                # Создание курса (для преподавателей)
GET    /api/courses/:id            # Детали курса
PUT    /api/courses/:id            # Обновление курса
DELETE /api/courses/:id            # Удаление курса
POST   /api/courses/:id/enroll     # Запись на курс
GET    /api/courses/:id/lessons    # Уроки курса
POST   /api/courses/:id/review     # Оставить отзыв о курсе
GET    /api/courses/:id/reviews    # Отзывы к курсу
```

#### Уроки
```
GET    /api/lessons/:id            # Детали урока
POST   /api/lessons                # Создание урока (для преподавателей)
PUT    /api/lessons/:id            # Обновление урока
DELETE /api/lessons/:id            # Удаление урока
POST   /api/lessons/:id/mark-complete # Отметить урок как завершенный
```

#### Задания и сабмиты
```
GET    /api/assignments/:id        # Детали задания
POST   /api/assignments            # Создание задания
PUT    /api/assignments/:id        # Обновление задания
DELETE /api/assignments/:id        # Удаление задания
POST   /api/assignments/:id/submit # Отправка решения
GET    /api/submissions            # Мои сабмиты
GET    /api/submissions/:id        # Детали сабмита
PUT    /api/submissions/:id/grade  # Оценка сабмита (для преподавателей)
```

#### Платежи
```
POST   /api/payments/create        # Создать платеж
POST   /api/payments/webhook       # Stripe webhook
GET    /api/payments/:id           # Детали платежа
GET    /api/payments/my            # Мои платежи
POST   /api/subscriptions/create   # Создать подписку
GET    /api/subscriptions          # Мои подписки
```

#### AI
```
POST   /api/ai/chat/send           # Отправить сообщение в AI чат
GET    /api/ai/chat/history/:courseId # История чата
POST   /api/ai/generate-hint       # Сгенерировать подсказку
POST   /api/ai/generate-practice   # Сгенерировать практическое задание
POST   /api/ai/personalize-content # Персонализировать контент
```

## 🔒 Безопасность

### 🛡️ Защита от атак

#### Защита от атак:
- **Rate Limiting** - ограничение количества запросов
- **CORS** - политики кросс-домена
- **CSRF** - защита от поддельных запросов
- **XSS** - очистка пользовательского ввода
- **SQL Injection** - подготовленные выражения
- **Authentication** - JWT токены с валидацией
- **Authorization** - ролевая система доступа

#### Безопасность данных:
- **Шифрование** - все чувствительные данные шифруются
- **Хеширование паролей** - bcrypt с 12 раундами
- **Сессии** - защищенные JWT токены с временем жизни
- **Валидация** - все входные данные валидируются на бэкенде

### 🔐 Аутентификация

#### JWT токены:
- **Access Token** - срок действия 24 часа
- **Refresh Token** - срок действия 7 дней
- **Secure Cookies** - для refresh токенов в production
- **Token Revocation** - возможность инвалидации токенов

#### OAuth:
- **Google OAuth 2.0** - для аутентификации через Google
- **GitHub OAuth** - для аутентификации через GitHub
- **Facebook OAuth** - для аутентификации через Facebook

## 📊 Мониторинг и логирование

### 📈 Метрики

#### Сбор метрик:
- **API Performance** - время ответа, ошибки, частота запросов
- **Database Performance** - время запросов, соединения
- **Cache Performance** - hit rate, размер кэша
- **User Engagement** - регистрация, входы, прохождение курсов
- **System Health** - CPU, RAM, диск, сеть

### 📝 Логирование

#### Уровни логирования:
- **Error** - ошибки приложения
- **Warn** - предупреждения
- **Info** - информационные сообщения
- **Debug** - отладочная информация

#### Формат логов:
```
{
  "timestamp": "2025-01-01T12:00:00Z",
  "level": "info",
  "service": "backend",
  "message": "User authenticated successfully",
  "meta": {
    "userId": "uuid",
    "ip": "127.0.0.1",
    "userAgent": "Mozilla/5.0...",
    "requestId": "uuid"
  }
}
```

## 🧪 Тестирование

### 🧪 Типы тестов

#### Unit тесты:
- Тестирование отдельных функций и классов
- Покрытие бизнес-логики
- Используем Jest и TypeScript

#### Integration тесты:
- Тестирование взаимодействия между компонентами
- API эндпоинты
- БД операции

#### E2E тесты:
- Сквозные тесты пользовательских сценариев
- Используем Cypress или Playwright

### 🧪 Покрытие кода

#### Цели покрытия:
- **Functions**: 90%+
- **Lines**: 85%+
- **Branches**: 80%+
- **Statements**: 85%+

## 🚀 Развертывание

### 🏗️ CI/CD Pipeline

#### GitHub Actions pipeline:
1. **Тестирование** - запуск всех тестов
2. **Сборка** - создание Docker образов
3. **Проверка уязвимостей** - сканирование зависимостей
4. **Деплоймент** - развертывание на продакшн
5. **Мониторинг** - проверка работоспособности

### ☁️ Облако

#### Поддерживаемые провайдеры:
- **AWS** - EC2, ECS, RDS, S3
- **GCP** - Compute Engine, Cloud SQL, Cloud Storage
- **Azure** - Virtual Machines, Database, Blob Storage
- **DigitalOcean** - Droplets, Spaces, Database Clusters

### 🚢 Docker Compose

#### Production конфигурация:
- **Nginx** - reverse proxy и SSL терминация
- **PostgreSQL** - основная БД с репликацией
- **Redis** - кэш и сессии
- **Backend** - API сервер
- **Frontend** - Next.js приложение
- **Ollama** - AI сервис
- **Monitoring** - Prometheus и Grafana

## 🔧 Поддержка и обслуживание

### 🛠️ Обслуживание

#### Регулярные задачи:
- **Обновления** - безопасность и зависимости
- **Резервное копирование** - БД и файлов
- **Мониторинг** - производительность и доступность
- **Логирование** - анализ ошибок и аномалий

### 📞 Поддержка

#### Каналы поддержки:
- **Email**: support@edupro.com
- **Документация**: https://docs.edupro.com
- **GitHub Issues**: bug reports и feature requests
- **Discord**: сообщество разработчиков

---

<div align="center">

**EduPro LMS** © 2025 | Полная документация

</div>