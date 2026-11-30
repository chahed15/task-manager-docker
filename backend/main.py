from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database import Base, engine, get_db
from models import Task
from prometheus_fastapi_instrumentator import Instrumentator

Base.metadata.create_all(bind=engine)
app = FastAPI(title="Task Manager API", version="1.0.0")

Instrumentator().instrument(app).expose(app)

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""

class TaskUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    completed: bool = False

class TaskOut(BaseModel):
    id: int
    title: str
    description: str | None
    completed: bool
    class Config:
        from_attributes = True

@app.get("/api/tasks", response_model=list[TaskOut])
def list_tasks(db: Session = Depends(get_db)):
    return db.query(Task).order_by(Task.id.desc()).all()

@app.post("/api/tasks", response_model=TaskOut, status_code=201)
def create_task(data: TaskCreate, db: Session = Depends(get_db)):
    task = Task(title=data.title.strip(), description=data.description.strip())
    db.add(task); db.commit(); db.refresh(task)
    return task

@app.put("/api/tasks/{task_id}", response_model=TaskOut)
def update_task(task_id: int, data: TaskUpdate, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task: raise HTTPException(status_code=404, detail="Tâche introuvable")
    task.title = data.title.strip(); task.description = data.description.strip(); task.completed = data.completed
    db.commit(); db.refresh(task)
    return task

@app.patch("/api/tasks/{task_id}/toggle", response_model=TaskOut)
def toggle_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task: raise HTTPException(status_code=404, detail="Tâche introuvable")
    task.completed = not task.completed
    db.commit(); db.refresh(task)
    return task

@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task: raise HTTPException(status_code=404, detail="Tâche introuvable")
    db.delete(task); db.commit()

@app.get("/api/health")
def health():
    return {"status": "ok"}
