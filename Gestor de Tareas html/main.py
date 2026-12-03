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
    with open("tareas/configs/libretas.json", "r", encoding="utf-8") as archivo:
        config_libretas = json.load(archivo)
except FileNotFoundError:
    with open("tareas/configs/libretas.json", "w", encoding="utf-8") as archivo:
        config_inicial = {
            "general": {"privada": False, "token": "", "contra_hash": ""}
        }

        json.dump(config_inicial, archivo)
        config_libretas = config_inicial

libretas = {
    nombre: Tareas(
        nombre=nombre,
        privada=config["privada"],
        contra_hash=config["contra_hash"],
        token=config["token"]
    )
    for nombre, config in config_libretas.items()
}


def guardar_config_libretas():
    global libretas

    libretas = {
        nombre: Tareas(
            nombre=nombre,
            privada=config["privada"],
            contra_hash=config["contra_hash"],
            token=config["token"]
        )
        for nombre, config in config_libretas.items()
    }

    datos_libretas = {
        nombre: {
            "privada": libreta.privada,
            "token": libreta.token,
            "contra_hash": libreta.contra_hash
        }
        for nombre, libreta in libretas.items()
    }
    with open("tareas/configs/libretas.json", "w", encoding="utf-8") as archivo:
        json.dump(datos_libretas, archivo)
    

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
        plantilla_libreta: dict = {"privada": False, "token": "", "contra_hash": ""}
        config_libretas["general"] = plantilla_libreta
        libretas["general"] = Tareas("general")
        with open("tareas/configs/libretas.json", "w", encoding="utf-8") as archivo:
            json.dump(config_libretas, archivo)
        guardar_config_libretas()
    return {
        "libretas": [
            {
                "libreta": libreta.nombre,
                "privada": libreta.privada
            }
            for libreta in libretas.values()
        ]
    }


# ============================================================================|
#                                                                 GET TASKS   |
# ============================================================================|
@app.post("/get_tasks")
async def get_tasks(request: Request):
    datos = await request.json()
    nombre_libreta = datos["libreta"]
    incluir_completas = datos["completas"]
    incluir_incompletas = datos["incompletas"]
    token_cabecera: str | None = request.headers.get("X-Libreta-Token")

    if nombre_libreta not in config_libretas:
        plantilla_libreta: dict = {"privada": False, "token": "", "contra_hash": ""}
        config_libretas[nombre_libreta] = plantilla_libreta

        libretas[nombre_libreta] = Tareas(nombre=nombre_libreta)

        with open("tareas/configs/libretas.json", "w", encoding="utf-8") as archivo:
            json.dump(config_libretas, archivo)

    libreta_actual = libretas[nombre_libreta]

    if token_cabecera is not None:
        if token_cabecera != libreta_actual.token:
            print("llegue aca, token incorrecto")
            return JSONResponse(status_code=401, content={"detail": "Token invalido"})

    if incluir_completas and incluir_incompletas:
        return JSONResponse(
            status_code=200,
            content={
                "libreta": libreta_actual.nombre,
                "tareas": [
                    {
                        "tarea": tarea.tarea,
                        "id": tarea.id,
                        "completo": tarea.completo
                    }
                    for tarea in libreta_actual.tareas
                ]
            }
        )

    elif incluir_completas:
        return {
            "libreta": libreta_actual.nombre,
            "tareas": [
                {
                    "tarea": tarea.tarea,
                    "id": tarea.id,
                    "completo": tarea.completo
                }
                for tarea in libreta_actual.tareas
                if tarea.completo
            ]
        }
    elif incluir_incompletas:
        return JSONResponse(
            status_code=200,
            content={
                "libreta": libreta_actual.nombre,
                "tareas": [
                    {
                        "tarea": tarea.tarea,
                        "id": tarea.id,
                        "completo": tarea.completo
                    }
                    for tarea in libreta_actual.tareas
                    if not tarea.completo
                ]
            }
        )
# ---------------------------------------------------------------------------||
    


# ============================================================================|
#                                                                 ADD TASK    |
# ============================================================================|
@app.post("/add_task")
async def add_task(request: Request):
    datos = await request.json()
    libretas[datos["libreta"]].agregar_tarea(datos["tarea"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                                 DELETE TASK |  
# ============================================================================|
@app.post("/delete_task")
async def delete_task(request: Request):
    datos = await request.json()
    libretas[datos["libreta"]].quitar_tarea(datos["id"])

    return 200
# ---------------------------------------------------------------------------||




# ============================================================================|
#                                                             DELETE NOTEBOOK |  
# ============================================================================|
@app.post("/delete_notebook")
async def delete_notebook(request: Request):
    datos = await request.json()
    nombre_libreta = datos["libreta"]
    contrasena = datos["password"]
    ruta_libreta = Path(f"tareas/{nombre_libreta}.json")

    if contrasena is not None:
        contrasena_valida = password.verificar_hash(contrasena, libretas[nombre_libreta].contra_hash)
        if not contrasena_valida:
            return JSONResponse(status_code=403, content={"detail": "contraseña incorrecta"})
    print(config_libretas.pop(nombre_libreta))
    guardar_config_libretas()
    ruta_libreta.unlink()
    return JSONResponse(status_code=200, content={})


    print(datos)
# ---------------------------------------------------------------------------||


# ============================================================================|
#                                                               COMPLETE TASK |
# ============================================================================|
@app.post("/complete_task")
async def complete_task(request: Request):
    datos = await request.json()
    libretas[datos["libreta"]].completar_tarea(datos["id"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                             UNCOMPLETE TASK |
# ============================================================================|
@app.post("/uncomplete_task")
async def uncomplete_task(request: Request):
    datos = await request.json()
    print(datos)
    libretas[datos["libreta"]].desmarcar_tarea(datos["id"])
    return 200
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                                SET PASSWORD |
# ============================================================================|
@app.post("/set_password")
async def set_password(request: Request):
    datos = await request.json()
    print(datos)
    config_libretas[datos["libreta"]]["contra_hash"] = password.generar_hash(datos["password"])
    config_libretas[datos["libreta"]]["privada"] = True

    guardar_config_libretas()
    if datos["recordar"]:
        nuevo_token = password.get_token()
        config_libretas[datos["libreta"]]["token"] = nuevo_token
        guardar_config_libretas()
        return {"token": nuevo_token}
# ---------------------------------------------------------------------------||




# ============================================================================|
#                                                             CHANGE PASSWORD |
# ============================================================================|
@app.post("/change_password")
async def change_password(request: Request):
    datos = await request.json()
    nombre_libreta = datos["libreta"]
    contrasena_actual = datos["password_actual"]
    contrasena_nueva = datos["password_nueva"]
    recordar_sesion = datos["recordar"]
    contrasena_valida = password.verificar_hash(
        contrasena_actual,
        libretas[nombre_libreta].contra_hash
    )

    if not contrasena_valida:
        return JSONResponse(status_code=403, content={"detail": "contra incorrecta"})

    config_libretas[nombre_libreta]["contra_hash"] = password.generar_hash(contrasena_nueva)
    guardar_config_libretas()
    if recordar_sesion:
        nuevo_token = password.get_token()
        config_libretas[nombre_libreta]["token"] = nuevo_token
        guardar_config_libretas()
        return JSONResponse(
            status_code=200,
            content={"token": nuevo_token}
        )
# ---------------------------------------------------------------------------||



# ============================================================================|
#                                                             UNLOCK NOTEBOOK |
# ============================================================================|
@app.post("/unlock_notebook")
async def unlock_notebook(request: Request):
    datos = await request.json()
    if password.verificar_hash(datos["password"], config_libretas[datos["libreta"]]["contra_hash"]):
        if datos["recordar"]:
            nuevo_token = password.get_token()
            config_libretas[datos["libreta"]]["token"] = nuevo_token
            libretas[datos["libreta"]].token = nuevo_token
            return JSONResponse(status_code=200, content={"token": nuevo_token})
        return JSONResponse(status_code=200, content={})
    else:
        return JSONResponse(status_code=403, content={"detail": "Contraseña incorrecta xd"})
# ---------------------------------------------------------------------------||



# ----------------------------------------------------------------------------|
if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True
    )
