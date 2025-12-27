# Makefile for Project Tracking Application
# Docker management commands

.PHONY: help dev prod stop logs clean rebuild

# Default target
help:
	@echo "Project Tracking Application - Docker Commands"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Development:"
	@echo "  dev          Start development environment (with hot-reload)"
	@echo "  dev-build    Rebuild and start development environment"
	@echo "  dev-logs     View development logs"
	@echo "  dev-stop     Stop development environment"
	@echo ""
	@echo "Production:"
	@echo "  prod         Start production environment"
	@echo "  prod-build   Rebuild and start production environment"
	@echo "  prod-logs    View production logs"
	@echo "  prod-stop    Stop production environment"
	@echo ""
	@echo "Utilities:"
	@echo "  logs         View logs (all services)"
	@echo "  ps           List running containers"
	@echo "  clean        Stop and remove all containers and volumes"
	@echo "  shell-backend   Open shell in backend container"
	@echo "  shell-frontend  Open shell in frontend container"
	@echo "  shell-mongo     Open MongoDB shell"
	@echo ""

# ==================== Development ====================
dev:
	docker-compose -f docker-compose.dev.yml up -d
	@echo ""
	@echo "Development environment started!"
	@echo "  Frontend: http://localhost:3000"
	@echo "  Backend:  http://localhost:8001"
	@echo "  MongoDB:  localhost:27017"

dev-build:
	docker-compose -f docker-compose.dev.yml up -d --build

dev-logs:
	docker-compose -f docker-compose.dev.yml logs -f

dev-stop:
	docker-compose -f docker-compose.dev.yml down

# ==================== Production ====================
prod:
	docker-compose -f docker-compose.yml up -d
	@echo ""
	@echo "Production environment started!"
	@echo "  Application: http://localhost"

prod-build:
	docker-compose -f docker-compose.yml up -d --build

prod-logs:
	docker-compose -f docker-compose.yml logs -f

prod-stop:
	docker-compose -f docker-compose.yml down

# ==================== Utilities ====================
logs:
	docker-compose logs -f

ps:
	docker-compose ps

clean:
	docker-compose -f docker-compose.yml down -v --remove-orphans
	docker-compose -f docker-compose.dev.yml down -v --remove-orphans
	@echo "All containers and volumes removed"

rebuild:
	docker-compose down
	docker-compose build --no-cache
	docker-compose up -d

shell-backend:
	docker-compose exec backend /bin/bash || docker-compose exec backend /bin/sh

shell-frontend:
	docker-compose exec frontend /bin/sh

shell-mongo:
	docker-compose exec mongodb mongosh -u admin -p password123 --authenticationDatabase admin

# ==================== Backup/Restore ====================
backup:
	@mkdir -p ./backups
	docker-compose exec mongodb mongodump --out /tmp/backup
	docker cp $$(docker-compose ps -q mongodb):/tmp/backup ./backups/backup-$$(date +%Y%m%d-%H%M%S)
	@echo "Backup created in ./backups/"

restore:
	@echo "Usage: make restore BACKUP=./backups/backup-YYYYMMDD-HHMMSS"
	@test -n "$(BACKUP)" || (echo "Error: BACKUP not specified" && exit 1)
	docker cp $(BACKUP) $$(docker-compose ps -q mongodb):/tmp/restore
	docker-compose exec mongodb mongorestore /tmp/restore
	@echo "Restore completed"
