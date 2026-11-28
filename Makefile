# um6pgram

COMPOSE = docker compose

.PHONY: all up down build logs ps clean fclean re

all: up

up: build
	$(COMPOSE) up -d

down:
	$(COMPOSE) down

build: .env
	$(COMPOSE) build

.env:
	umask 077 && cp -n .env.example .env

logs:
	$(COMPOSE) logs -f

ps:
	$(COMPOSE) ps

clean:
	$(COMPOSE) down -v

fclean:
	$(COMPOSE) down -v --rmi all --remove-orphans
	docker system prune -af --volumes

re: fclean all
