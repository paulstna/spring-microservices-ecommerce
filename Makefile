.PHONY: build up start down down-v down-vi logs \
        up-prod start-prod down-prod logs-prod rebuild

# =========================================================
# Paths
# =========================================================

COMPOSE_DEV  := docker/default/compose.yaml
COMPOSE_PROD := docker/prod/compose.yaml

# =========================================================
# Services
# =========================================================

INFRA_SERVICES := \
	infrastructure/config-server \
	infrastructure/eureka-server \
	infrastructure/gateway-server

BUSINESS_SERVICES := \
	services/inventory \
	services/user \
	services/payment \
	services/delivery \
	services/order \
	services/notification \
	services/cart

SERVICES := $(INFRA_SERVICES) $(BUSINESS_SERVICES)

# =========================================================
# Build Docker images
# =========================================================

build:
	@echo ">>> Building Docker images..."
	@set -e; \
	for service in $(SERVICES); do \
		echo "Building $$service"; \
		(cd $$service && mvn clean package jib:dockerBuild -q -DskipTests); \
	done

# =========================================================
# Development
# =========================================================

up: build
	docker compose -f $(COMPOSE_DEV) up -d

start:
	docker compose -f $(COMPOSE_DEV) up -d

down:
	docker compose -f $(COMPOSE_DEV) down

down-v:
	docker compose -f $(COMPOSE_DEV) down -v

down-vi:
	docker compose -f $(COMPOSE_DEV) down -v --rmi all

logs:
	docker compose -f $(COMPOSE_DEV) logs -f

# =========================================================
# Production
# =========================================================

up-prod: build
	docker compose -f $(COMPOSE_PROD) up -d

start-prod:
	docker compose -f $(COMPOSE_PROD) up -d

down-prod:
	docker compose -f $(COMPOSE_PROD) down

logs-prod:
	docker compose -f $(COMPOSE_PROD) logs -f

# =========================================================
# Rebuild a single service
# Usage:
#   make rebuild svc=services/order
#   make rebuild svc=infrastructure/eureka-server
# =========================================================

rebuild:
	@if [ -z "$(svc)" ]; then \
		echo "Usage: make rebuild svc=<service-path>"; \
		exit 1; \
	fi
	cd $(svc) && mvn jib:dockerBuild -q
	docker compose -f $(COMPOSE_DEV) up -d --no-deps $(notdir $(svc))