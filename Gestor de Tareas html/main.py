from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
import uvicorn
from fastapi.templating import Jinja2Templates
from moduls.tarea import Tareas
import json
# ----------------------------------------------------------------------------|

app = FastAPI()

# ----------------------------------------------------------------------------|

app.mount(
    "/static",
    StaticFiles(directory="static"),
    name="static"
)
templates = Jinja2Templates(directory="static/templates")

# ----------------------------------------------------------------------------|

try:
    with open("tareas/configs/libretas.json","r",encoding="utf-8") as f:
        libretas_nombres = json.load(f)
except FileNotFoundError:
    with open("tareas/configs/libretas.json","w",encoding="utf-8") as f:
        json.dump(["general"],f)
        libretas_nombres = ["general"]

libretas = {
    l: Tareas(nombre=l)
    for l in libretas_nombres
}



# ----------------------------------------------------------------------------|
@app.get("/")
async def index(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index_2.html"
    )


@app.post("/get_notebooks")
async def get_notebooks(request: Request):
    
    return libretas_nombres


@app.post("/get_tasks")
async def get_tasks(request: Request):
    data = await request.json()
    print(data)
    if data["libreta"] not in libretas_nombres:
        libretas_nombres.append(data["libreta"])
        with open("tareas/configs/libretas.json","w",encoding="utf-8") as f:
            json.dump(libretas_nombres,f)


    libretas[data["libreta"]] = Tareas(data["libreta"])
    libreta_act = libretas[data["libreta"]]


    if data["completas"] and data["incompletas"]:
        return {
        "libreta": libreta_act.nombre,
        "tareas": [
            {
                "tarea": x.tarea,
                "id": x.id,
                "completo": x.completo
                }
            for x in libreta_act.tareas
        ]
        }
    elif data["completas"]:
        return {
        "libreta": libreta_act.nombre,
        "tareas": [
            {
                "tarea": x.tarea,
                "id": x.id,
                "completo": x.completo
                }
            for x in libreta_act.tareas
            if x.completo
        ]
        }
    elif data["incompletas"]:
        return {
        "libreta": libreta_act.nombre,
        "tareas": [
            {
                "tarea": x.tarea,
                "id": x.id,
                "completo": x.completo
                }
            for x in libreta_act.tareas
            if not x.completo
        ]
        }

    


@app.post("/add_task")
async def add_task(request: Request):
    data = await request.json()
    libretas[data["libreta"]].agregar_tarea(data["tarea"])
    return 200


@app.post("/delete_task")
async def delete_task(request: Request):
    data = await request.json()
    libretas[data["libreta"]].quitar_tarea(data["id"])
    return 200


@app.post("/complete_task")
async def complete_task(request: Request):
    data = await request.json()
    print(data)
    libretas[data["libreta"]].completar_tarea(data["id"])
    return 200


@app.post("/uncomplete_task")
async def uncomplete_task(request: Request):
    data = await request.json()
    print(data)
    libretas[data["libreta"]].desmarcar_tarea(data["id"])
    return 200


# ----------------------------------------------------------------------------|
if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True
    )
