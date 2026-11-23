# um6pgram

COMPOSE = docker compose

.PHONY: all up down build logs ps clean fclean re nest sh-backend

all: build up

up:
	$(COMPOSE) up -d

down:
	$(COMPOSE) down

build:
	$(COMPOSE) build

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

nest:
	$(COMPOSE) exec --user node backend npx nest $(cmd)

sh-backend:
	$(COMPOSE) exec --user node backend bash

