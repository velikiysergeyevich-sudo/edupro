# EduPro LMS Platform - Makefile
# 
# Makefile для автоматизации задач в EduPro LMS проекте
# 
# Использование:
#   make setup            - Полная установка проекта
#   make dev              - Запуск в режиме разработки
#   make build            - Сборка проекта
#   make test             - Запуск тестов
#   make deploy           - Деплой проекта
#   make docker-build     - Сборка Docker образов
#   make docker-up        - Запуск Docker контейнеров
#   make docker-down      - Остановка Docker контейнеров
#   make clean            - Очистка проекта
#   make help             - Показать список команд

# Переменные
SHELL := /bin/bash
NODE_VERSION ?= 18.17.0
NPM_REGISTRY ?= https://registry.npmjs.org/
DOCKER_REGISTRY ?= eduprolms
PROJECT_NAME ?= edupro-lms
COMPOSE_FILE ?= docker-compose.yml
COMPOSE_DEV_FILE ?= docker-compose.dev.yml
COMPOSE_PROD_FILE ?= docker-compose.prod.yml

# Цвета для вывода
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
PURPLE := \033[0;35m
CYAN := \033[0;36m
WHITE := \033[1;37m
NC := \033[0m # No Color

# Проверка наличия необходимых инструментов
.PHONY: check-tools
check-tools:
	@echo "$(BLUE)Проверка наличия необходимых инструментов...$(NC)"
	@command -v node >/dev/null 2>&1 || { echo "$(RED)node не установлен$(NC)"; exit 1; }
	@command -v npm >/dev/null 2>&1 || { echo "$(RED)npm не установлен$(NC)"; exit 1; }
	@command -v docker >/dev/null 2>&1 || { echo "$(RED)docker не установлен$(NC)"; exit 1; }
	@command -v docker-compose >/dev/null 2>&1 || { echo "$(RED)docker-compose не установлен$(NC)"; exit 1; }
	@echo "$(GREEN)✓ Все инструменты установлены$(NC)"

# Установка проекта
.PHONY: setup
setup: check-tools
	@echo "$(BLUE)Установка EduPro LMS...$(NC)"
	@( \
		echo "$(YELLOW)Установка зависимостей для backend...$(NC)"; \
		cd backend && npm install --registry=$(NPM_REGISTRY); \
		echo "$(YELLOW)Установка зависимостей для frontend...$(NC)"; \
		cd ../frontend && npm install --registry=$(NPM_REGISTRY); \
		echo "$(GREEN)✓ Установка завершена$(NC)"; \
	)

# Установка с кэшированием
.PHONY: setup-cache
setup-cache: check-tools
	@echo "$(BLUE)Установка с кэшированием зависимостей...$(NC)"
	@( \
		if [ -d "backend/node_modules" ]; then \
			echo "$(YELLOW)Зависимости backend уже установлены, пропуск...$(NC)"; \
		else \
			echo "$(YELLOW)Установка зависимостей для backend...$(NC)"; \
			cd backend && npm ci --registry=$(NPM_REGISTRY); \
		fi; \
		if [ -d "frontend/node_modules" ]; then \
			echo "$(YELLOW)Зависимости frontend уже установлены, пропуск...$(NC)"; \
		else \
			echo "$(YELLOW)Установка зависимостей для frontend...$(NC)"; \
			cd ../frontend && npm ci --registry=$(NPM_REGISTRY); \
		fi; \
		echo "$(GREEN)✓ Установка завершена$(NC)"; \
	)

# Запуск в режиме разработки
.PHONY: dev
dev: check-tools
	@echo "$(BLUE)Запуск EduPro LMS в режиме разработки...$(NC)"
	@( \
		echo "$(YELLOW)Запуск backend...$(NC)"; \
		( cd backend && npm run dev ) & \
		echo "$(YELLOW)Запуск frontend...$(NC)"; \
		( cd frontend && npm run dev ) & \
		wait; \
	)

# Параллельный запуск в режиме разработки
.PHONY: dev-parallel
dev-parallel: check-tools
	@echo "$(BLUE)Параллельный запуск EduPro LMS в режиме разработки...$(NC)"
	@docker-compose -f $(COMPOSE_DEV_FILE) up --build

# Сборка проекта
.PHONY: build
build: check-tools
	@echo "$(BLUE)Сборка EduPro LMS...$(NC)"
	@( \
		echo "$(YELLOW)Сборка backend...$(NC)"; \
		cd backend && npm run build; \
		echo "$(YELLOW)Сборка frontend...$(NC)"; \
		cd ../frontend && npm run build; \
		echo "$(GREEN)✓ Сборка завершена$(NC)"; \
	)

# Запуск тестов
.PHONY: test
test: check-tools
	@echo "$(BLUE)Запуск тестов...$(NC)"
	@( \
		echo "$(YELLOW)Запуск тестов backend...$(NC)"; \
		cd backend && npm run test; \
		echo "$(YELLOW)Запуск тестов frontend...$(NC)"; \
		cd ../frontend && npm run test; \
		echo "$(GREEN)✓ Тестирование завершено$(NC)"; \
	)

# Запуск тестов с покрытием
.PHONY: test-coverage
test-coverage: check-tools
	@echo "$(BLUE)Запуск тестов с покрытием...$(NC)"
	@( \
		echo "$(YELLOW)Запуск тестов backend с покрытием...$(NC)"; \
		cd backend && npm run test:coverage; \
		echo "$(YELLOW)Запуск тестов frontend с покрытием...$(NC)"; \
		cd ../frontend && npm run test:coverage; \
		echo "$(GREEN)✓ Тестирование с покрытием завершено$(NC)"; \
	)

# Запуск линтеров
.PHONY: lint
lint: check-tools
	@echo "$(BLUE)Запуск линтеров...$(NC)"
	@( \
		echo "$(YELLOW)Линтинг backend...$(NC)"; \
		cd backend && npm run lint; \
		echo "$(YELLOW)Линтинг frontend...$(NC)"; \
		cd ../frontend && npm run lint; \
		echo "$(GREEN)✓ Линтинг завершен$(NC)"; \
	)

# Форматирование кода
.PHONY: format
format: check-tools
	@echo "$(BLUE)Форматирование кода...$(NC)"
	@( \
		echo "$(YELLOW)Форматирование backend...$(NC)"; \
		cd backend && npm run format; \
		echo "$(YELLOW)Форматирование frontend...$(NC)"; \
		cd ../frontend && npm run format; \
		echo "$(GREEN)✓ Форматирование завершено$(NC)"; \
	)

# Проверка типов
.PHONY: type-check
type-check: check-tools
	@echo "$(BLUE)Проверка типов...$(NC)"
	@( \
		echo "$(YELLOW)Проверка типов backend...$(NC)"; \
		cd backend && npx tsc --noEmit; \
		echo "$(YELLOW)Проверка типов frontend...$(NC)"; \
		cd ../frontend && npx tsc --noEmit; \
		echo "$(GREEN)✓ Проверка типов завершена$(NC)"; \
	)

# Запуск миграций
.PHONY: migrate
migrate: check-tools
	@echo "$(BLUE)Запуск миграций...$(NC)"
	@( \
		cd backend && npm run migrate; \
		echo "$(GREEN)✓ Миграции завершены$(NC)"; \
	)

# Запуск сидов
.PHONY: seed
seed: check-tools
	@echo "$(BLUE)Запуск сидов...$(NC)"
	@( \
		cd backend && npm run seed; \
		echo "$(GREEN)✓ Сиды завершены$(NC)"; \
	)

# Сборка Docker образов
.PHONY: docker-build
docker-build: check-tools
	@echo "$(BLUE)Сборка Docker образов...$(NC)"
	@docker-compose -f $(COMPOSE_FILE) build
	@echo "$(GREEN)✓ Сборка Docker образов завершена$(NC)"

# Запуск Docker контейнеров
.PHONY: docker-up
docker-up: check-tools
	@echo "$(BLUE)Запуск Docker контейнеров...$(NC)"
	@docker-compose -f $(COMPOSE_FILE) up -d
	@echo "$(GREEN)✓ Docker контейнеры запущены$(NC)"

# Остановка Docker контейнеров
.PHONY: docker-down
docker-down: check-tools
	@echo "$(BLUE)Остановка Docker контейнеров...$(NC)"
	@docker-compose -f $(COMPOSE_FILE) down
	@echo "$(GREEN)✓ Docker контейнеры остановлены$(NC)"

# Перезапуск Docker контейнеров
.PHONY: docker-restart
docker-restart: docker-down docker-up

# Сборка и запуск Docker
.PHONY: docker-run
docker-run: docker-build docker-up

# Просмотр логов Docker
.PHONY: docker-logs
docker-logs:
	@echo "$(BLUE)Просмотр логов Docker...$(NC)"
	@docker-compose -f $(COMPOSE_FILE) logs -f

# Очистка проекта
.PHONY: clean
clean: check-tools
	@echo "$(BLUE)Очистка проекта...$(NC)"
	@( \
		echo "$(YELLOW)Очистка backend...$(NC)"; \
		cd backend && rm -rf dist && rm -rf node_modules && rm -rf coverage; \
		echo "$(YELLOW)Очистка frontend...$(NC)"; \
		cd ../frontend && rm -rf dist && rm -rf node_modules && rm -rf coverage && rm -rf .next; \
		rm -rf docker-volumes/*; \
		echo "$(GREEN)✓ Очистка завершена$(NC)"; \
	)

# Полная очистка
.PHONY: clean-all
clean-all: clean
	@echo "$(BLUE)Полная очистка проекта...$(NC)"
	@( \
		echo "$(YELLOW)Удаление кэша npm...$(NC)"; \
		npm cache clean --force; \
		echo "$(YELLOW)Удаление docker images...$(NC)"; \
		docker rmi -f $$(docker images -q $(DOCKER_REGISTRY)/* 2>/dev/null || true) 2>/dev/null || true; \
		echo "$(GREEN)✓ Полная очистка завершена$(NC)"; \
	)

# Сборка документации
.PHONY: docs
docs: check-tools
	@echo "$(BLUE)Сборка документации...$(NC)"
	@( \
		cd backend && npx typedoc --out docs/api src; \
		cd ../frontend && npx typedoc --out docs/api src; \
		echo "$(GREEN)✓ Документация собрана$(NC)"; \
	)

# Запуск безопасности
.PHONY: security
security: check-tools
	@echo "$(BLUE)Аудит безопасности...$(NC)"
	@( \
		echo "$(YELLOW)Аудит backend...$(NC)"; \
		cd backend && npm audit; \
		echo "$(YELLOW)Аудит frontend...$(NC)"; \
		cd ../frontend && npm audit; \
		echo "$(GREEN)✓ Аудит безопасности завершен$(NC)"; \
	)

# Запуск локального окружения
.PHONY: local-setup
local-setup: check-tools
	@echo "$(BLUE)Настройка локального окружения...$(NC)"
	@( \
		echo "$(YELLOW)Установка локальных зависимостей...$(NC)"; \
		make setup-cache; \
		echo "$(YELLOW)Настройка env файлов...$(NC)"; \
		cp backend/.env.example backend/.env; \
		cp frontend/.env.example frontend/.env; \
		echo "$(YELLOW)Запуск базы данных...$(NC)"; \
		docker-compose -f docker-compose.dev.yml up -d postgres redis; \
		sleep 10; \
		echo "$(YELLOW)Выполнение миграций...$(NC)"; \
		cd backend && npm run migrate; \
		echo "$(GREEN)✓ Локальное окружение настроено$(NC)"; \
	)

# Запуск в продакшене
.PHONY: deploy
deploy: check-tools
	@echo "$(BLUE)Деплой EduPro LMS...$(NC)"
	@( \
		echo "$(YELLOW)Сборка проекта...$(NC)"; \
		make build; \
		echo "$(YELLOW)Сборка Docker образов...$(NC)"; \
		make docker-build; \
		echo "$(YELLOW)Запуск контейнеров...$(NC)"; \
		make docker-up; \
		echo "$(GREEN)✓ Деплой завершен$(NC)"; \
	)

# Запуск в продакшене с ssl
.PHONY: deploy-ssl
deploy-ssl: check-tools
	@echo "$(BLUE)Деплой EduPro LMS с SSL...$(NC)"
	@( \
		echo "$(YELLOW)Настройка SSL...$(NC)"; \
		mkdir -p nginx/ssl 2>/dev/null || true; \
		if [ ! -f "nginx/ssl/edupro.com.crt" ] || [ ! -f "nginx/ssl/edupro.com.key" ]; then \
			echo "$(YELLOW)SSL сертификаты отсутствуют, генерация самоподписанного сертификата...$(NC)"; \
			openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
				-keyout nginx/ssl/edupro.com.key \
				-out nginx/ssl/edupro.com.crt \
				-subj "/C=RU/ST=Moscow/L=Moscow/O=EduPro/OU=IT/CN=edupro.com"; \
		fi; \
		echo "$(YELLOW)Деплой с SSL...$(NC)"; \
		make deploy; \
		echo "$(GREEN)✓ Деплой с SSL завершен$(NC)"; \
	)

# Проверка состояния системы
.PHONY: health-check
health-check:
	@echo "$(BLUE)Проверка состояния системы...$(NC)"
	@( \
		BACKEND_STATUS=$$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/health 2>/dev/null || echo "DOWN"); \
		FRONTEND_STATUS=$$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null || echo "DOWN"); \
		if [ "$$BACKEND_STATUS" = "200" ]; then \
			echo "$(GREEN)✓ Backend: ONLINE (Status: $$BACKEND_STATUS)$(NC)"; \
		else \
			echo "$(RED)✗ Backend: OFFLINE (Status: $$BACKEND_STATUS)$(NC)"; \
		fi; \
		if [ "$$FRONTEND_STATUS" = "200" ]; then \
			echo "$(GREEN)✓ Frontend: ONLINE (Status: $$FRONTEND_STATUS)$(NC)"; \
		else \
			echo "$(RED)✗ Frontend: OFFLINE (Status: $$FRONTEND_STATUS)$(NC)"; \
		fi; \
	)

# Информация о проекте
.PHONY: info
info:
	@echo "$(BLUE)Информация о проекте EduPro LMS$(NC)"
	@echo "$(CYAN)===================================$(NC)"
	@echo "$(YELLOW)Имя проекта:$(NC) $(WHITE)$(PROJECT_NAME)$(NC)"
	@echo "$(YELLOW)Node.js версия:$(NC) $(WHITE)$(NODE_VERSION)$(NC)"
	@echo "$(YELLOW)Docker Registry:$(NC) $(WHITE)$(DOCKER_REGISTRY)$(NC)"
	@echo "$(YELLOW)Compose файлы:$(NC) $(WHITE)$(COMPOSE_FILE)$(NC)"
	@echo "$(YELLOW)Разработчики:$(NC) $(WHITE)EduPro Development Team$(NC)"
	@echo "$(YELLOW)Версия:$(NC) $(WHITE)2.0.0$(NC)"
	@echo "$(CYAN)===================================$(NC)"

# Список команд
.PHONY: help
help:
	@echo "$(BLUE)EduPro LMS - Makefile$(NC)"
	@echo "$(CYAN)========================$(NC)"
	@echo "$(YELLOW)Доступные команды:$(NC)"
	@echo "$(GREEN)  setup$(NC)           - Полная установка проекта"
	@echo "$(GREEN)  setup-cache$(NC)     - Установка с кэшированием зависимостей"
	@echo "$(GREEN)  dev$(NC)             - Запуск в режиме разработки"
	@echo "$(GREEN)  dev-parallel$(NC)    - Параллельный запуск в режиме разработки"
	@echo "$(GREEN)  build$(NC)           - Сборка проекта"
	@echo "$(GREEN)  test$(NC)            - Запуск тестов"
	@echo "$(GREEN)  test-coverage$(NC)   - Запуск тестов с покрытием"
	@echo "$(GREEN)  lint$(NC)            - Запуск линтеров"
	@echo "$(GREEN)  format$(NC)          - Форматирование кода"
	@echo "$(GREEN)  type-check$(NC)      - Проверка типов"
	@echo "$(GREEN)  migrate$(NC)         - Запуск миграций"
	@echo "$(GREEN)  seed$(NC)            - Запуск сидов"
	@echo "$(GREEN)  docker-build$(NC)    - Сборка Docker образов"
	@echo "$(GREEN)  docker-up$(NC)       - Запуск Docker контейнеров"
	@echo "$(GREEN)  docker-down$(NC)     - Остановка Docker контейнеров"
	@echo "$(GREEN)  docker-restart$(NC)  - Перезапуск Docker контейнеров"
	@echo "$(GREEN)  docker-run$(NC)      - Сборка и запуск Docker"
	@echo "$(GREEN)  docker-logs$(NC)     - Просмотр логов Docker"
	@echo "$(GREEN)  clean$(NC)           - Очистка проекта"
	@echo "$(GREEN)  clean-all$(NC)       - Полная очистка проекта"
	@echo "$(GREEN)  docs$(NC)            - Сборка документации"
	@echo "$(GREEN)  security$(NC)        - Аудит безопасности"
	@echo "$(GREEN)  local-setup$(NC)     - Настройка локального окружения"
	@echo "$(GREEN)  deploy$(NC)          - Деплой проекта"
	@echo "$(GREEN)  deploy-ssl$(NC)      - Деплой проекта с SSL"
	@echo "$(GREEN)  health-check$(NC)    - Проверка состояния системы"
	@echo "$(GREEN)  info$(NC)            - Информация о проекте"
	@echo "$(GREEN)  help$(NC)            - Показать этот список"
	@echo "$(CYAN)========================$(NC)"

# Запуск с определением целевой системы
.PHONY: run-target
run-target:
ifeq ($(TARGET),production)
	@echo "$(BLUE)Запуск в продакшене...$(NC)"
	@make deploy
else ifeq ($(TARGET),staging)
	@echo "$(BLUE)Запуск в staging...$(NC)"
	@make docker-run
else
	@echo "$(BLUE)Запуск в разработке...$(NC)"
	@make dev
endif

# Запуск мониторинга
.PHONY: monitor
monitor:
	@echo "$(BLUE)Запуск мониторинга системы...$(NC)"
	@( \
		echo "$(YELLOW)Запуск Prometheus...$(NC)"; \
		docker-compose -f $(COMPOSE_FILE) exec prometheus; \
		echo "$(YELLOW)Запуск Grafana...$(NC)"; \
		docker-compose -f $(COMPOSE_FILE) exec grafana; \
	)

# Обновление зависимостей
.PHONY: update-deps
update-deps: check-tools
	@echo "$(BLUE)Обновление зависимостей...$(NC)"
	@( \
		echo "$(YELLOW)Обновление зависимостей backend...$(NC)"; \
		cd backend && npm update; \
		echo "$(YELLOW)Обновление зависимостей frontend...$(NC)"; \
		cd ../frontend && npm update; \
		echo "$(GREEN)✓ Обновление зависимостей завершено$(NC)"; \
	)