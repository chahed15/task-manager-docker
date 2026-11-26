# TaskFlow - Application Full Stack Docker

## Stack
- Frontend: HTML, CSS, JavaScript, served by Nginx
- Backend: FastAPI + SQLAlchemy (REST API)
- Database: MySQL 8.4
- Containerization: Docker Compose

## Run
From this project folder:

```bash
docker compose up --build
```
Open http://localhost:8080
API docs (Swagger): http://localhost:8000/docs

## Useful commands
```bash
docker compose up --build -d
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose down
docker compose down -v # removes database data too
```

## API endpoints
- GET `/api/tasks` : list tasks
- POST `/api/tasks` : create task (JSON title, description)
- PUT `/api/tasks/{id}` : update task (title, description, completed)
- PATCH `/api/tasks/{id}/toggle` : toggle completed status
- DELETE `/api/tasks/{id}` : delete task
- GET `/api/health` : health check

The API is proxied through the frontend Nginx at `/api`.
