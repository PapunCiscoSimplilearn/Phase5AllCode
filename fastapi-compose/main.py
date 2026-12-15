from fastapi import FastAPI

app = FastAPI()


@app.get("/")
def home():
    return {"message": "Welcome to Docker Compose"}


@app.get("/employees")
def get_employees():
    return [
        {"id": 101, "name": "Rahul"},
        {"id": 102, "name": "Amit"},
        {"id": 103, "name": "Priya"},
    ]