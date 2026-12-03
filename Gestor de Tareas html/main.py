from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
import uvicorn
from fastapi.templating import Jinja2Templates
from moduls.tarea import Tareas
from moduls import password
import json
from pathlib import Path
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
        general_template = {
            "general":{"privada":False,"token":"","contra_hash":""}}

        json.dump(general_template,f)
        libretas_nombres = general_template

libretas = {
    l: Tareas(
        nombre=l,
        privada=v["privada"],
        contra_hash=v["contra_hash"],
        token=v["token"])
    for l,v in libretas_nombres.items()
}

def guardar_libreta_nombres():
    global libretas

    libretas = {
    l: Tareas(
        nombre=l,
        privada=v["privada"],
        contra_hash=v["contra_hash"],
        token=v["token"])
    for l,v in libretas_nombres.items()
}

    libretas_dict = {
        x: {"privada": v.privada,"token": v.token,"contra_hash": v.contra_hash}
        for x,v in libretas.items()
    }
    with open("tareas/configs/libretas.json","w",encoding="utf-8") as f:
        json.dump(libretas_dict,f)
    

# ----------------------------------------------------------------------------|
@app.get("/")
async def index(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html"
    )


@app.post("/get_notebooks")
async def get_notebooks(request: Request):
    global libretas
    print(libretas)
    if not libretas:
        libreta_template: dict = {"privada": False, "token":"","contra_hash":""}
        libretas_nombres["general"] = libreta_template
        libretas["general"] = Tareas("general")
        with open("tareas/configs/libretas.json","w",encoding="utf-8") as f:
            json.dump(libretas_nombres,f)
        guardar_libreta_nombres()
    return {
        "libretas": [
            {"libreta": l.nombre,
            "privada": l.privada
            }for l in libretas.values()
        ]
    }


# ============================================================================|
#                                                                 GET TASKS   |
# ============================================================================|
@app.post("/get_tasks")
async def get_tasks(request: Request):
    data = await request.json()
    d_libreta = data["libreta"]
    d_completas = data["completas"]
    d_incompletas = data["incompletas"]
    token:str|None = request.headers.get("X-Libreta-Token")


    if d_libreta not in libretas_nombres:
        libreta_template: dict = {"privada": False, "token":"","contra_hash":""}
        libretas_nombres[d_libreta] = libreta_template
        
        libretas[d_libreta] = Tareas(nombre=d_libreta)
        
        with open("tareas/configs/libretas.json","w",encoding="utf-8") as f:
            json.dump(libretas_nombres,f)


    libreta_act = libretas[d_libreta]


    if token is not None:
        if token != libreta_act.token:
            print("llegue aca, token incorrecto")
            return JSONResponse(status_code=401,content={"detail":"Token invalido"})


    if d_completas and d_incompletas:
        return JSONResponse(status_code=200,
        content={
                    "libreta": libreta_act.nombre,
                    "tareas": [
                                {
                                "tarea": x.tarea,
                                "id": x.id,
                                "completo": x.completo
                                }
                        for x in libreta_act.tareas
                            ]
                })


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
    elif d_incompletas:
        return JSONResponse(status_code=200,
            content={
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
                    })
# ---------------------------------------------------------------------------||
    


# ============================================================================|
#                                                                 ADD TASK    |
# ============================================================================|
@app.post("/add_task")
async def add_task(request: Request):
    data = await request.json()
    libretas[data["libreta"]].agregar_tarea(data["tarea"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                                 DELETE TASK |  
# ============================================================================|
@app.post("/delete_task")
async def delete_task(request: Request):
    data = await request.json()
    libretas[data["libreta"]].quitar_tarea(data["id"])

    return 200
# ---------------------------------------------------------------------------||




# ============================================================================|
#                                                             DELETE NOTEBOOK |  
# ============================================================================|
@app.post("/delete_notebook")
async def delete_notebook(request: Request):
    data = await request.json()
    d_libreta = data["libreta"]
    d_passw = data["password"]
    tarea_path = Path(f"tareas/{d_libreta}.json")

    if d_passw is not None:
        match_passw = password.verificar_hash(d_passw,libretas[d_libreta].contra_hash)
        if not match_passw:
            return JSONResponse(status_code=403,content={"detail":"contraseña incorrecta"})
    print(libretas_nombres.pop(d_libreta))
    guardar_libreta_nombres()
    tarea_path.unlink()
    return JSONResponse(status_code=200,content={})


    print(data)
# ---------------------------------------------------------------------------||


# ============================================================================|
#                                                               COMPLETE TASK |
# ============================================================================|
@app.post("/complete_task")
async def complete_task(request: Request):
    data = await request.json()
    libretas[data["libreta"]].completar_tarea(data["id"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                             UNCOMPLETE TASK |
# ============================================================================|
@app.post("/uncomplete_task")
async def uncomplete_task(request: Request):
    data = await request.json()
    print(data)
    libretas[data["libreta"]].desmarcar_tarea(data["id"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                                SET PASSWORD |
# ============================================================================|
@app.post("/set_password")
async def set_password(request: Request):
    data = await request.json()
    print(data)
    libretas_nombres[data["libreta"]]["contra_hash"] = password.generar_hash(data["password"])
    libretas_nombres[data["libreta"]]["privada"] = True

    guardar_libreta_nombres()
    if data["recordar"]:
        token = password.get_token()
        libretas_nombres[data["libreta"]]["token"] = token
        guardar_libreta_nombres()
        return {"token":token}
# ---------------------------------------------------------------------------||




# ============================================================================|
#                                                             CHANGE PASSWORD |
# ============================================================================|
@app.post("/change_password")
async def change_password(request: Request):
    data = await request.json()
    d_libreta = data["libreta"]
    d_pass_act = data["password_actual"]
    d_pass_n = data["password_nueva"]
    d_recordar = data["recordar"]
    match_pass = password.verificar_hash(
        d_pass_act,
        libretas[d_libreta].contra_hash)

    if not match_pass:
        return JSONResponse(status_code=403,content={"detail":"contra incorrecta"})

    libretas_nombres[d_libreta]["contra_hash"] = password.generar_hash(d_pass_n)
    guardar_libreta_nombres()
    if d_recordar:
        token = password.get_token()
        libretas_nombres[d_libreta]["token"] = token
        guardar_libreta_nombres()
        return JSONResponse(status_code=200,content={
            "token":token
        })
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                             UNLOCK NOTEBOOK |
# ============================================================================|
@app.post("/unlock_notebook")
async def unlock_notebook(request: Request):
    data = await request.json()
    if password.verificar_hash(data["password"],libretas_nombres[data["libreta"]]["contra_hash"]):
        if data["recordar"]:
            token = password.get_token()
            libretas_nombres[data["libreta"]]["token"] = token
            libretas[data["libreta"]].token = token
            return JSONResponse(status_code=200,content={"token":token})
        return JSONResponse(status_code=200,content={})
    else:
        return JSONResponse(status_code=403,content={"detail": "Contraseña incorrecta xd"})
# ---------------------------------------------------------------------------||



# ----------------------------------------------------------------------------|
if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True
    )
