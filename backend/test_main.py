
import os

# Use SQLite instead of MySQL during tests
os.environ["DATABASE_URL"] = "sqlite://"

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from main import app
from database import Base, get_db

# Temporary test database
test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine
)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture
def client():
    Base.metadata.create_all(bind=test_engine)

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=test_engine)


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_task(client):
    response = client.post(
        "/api/tasks",
        json={"title": "Learn Docker", "description": "Practice"}
    )
    assert response.status_code == 201
    assert response.json()["title"] == "Learn Docker"


def test_list_tasks(client):
    client.post(
        "/api/tasks",
        json={"title": "Task 1", "description": "Test"}
    )

    response = client.get("/api/tasks")
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_update_task(client):
    created = client.post(
        "/api/tasks",
        json={"title": "Old title", "description": "Test"}
    )

    task_id = created.json()["id"]

    response = client.put(
        f"/api/tasks/{task_id}",
        json={
            "title": "New title",
            "description": "Updated",
            "completed": True
        }
    )

    assert response.status_code == 200
    assert response.json()["title"] == "New title"
    assert response.json()["completed"] is True


def test_toggle_task(client):
    created = client.post(
        "/api/tasks",
        json={"title": "Toggle test", "description": ""}
    )

    task_id = created.json()["id"]
    response = client.patch(f"/api/tasks/{task_id}/toggle")

    assert response.status_code == 200
    assert response.json()["completed"] is True


def test_delete_task(client):
    created = client.post(
        "/api/tasks",
        json={"title": "Delete me", "description": ""}
    )

    task_id = created.json()["id"]
    response = client.delete(f"/api/tasks/{task_id}")

    assert response.status_code == 204


def test_create_task_invalid(client):
    response = client.post(
        "/api/tasks",
        json={"title": "", "description": ""}
    )

    assert response.status_code == 422
