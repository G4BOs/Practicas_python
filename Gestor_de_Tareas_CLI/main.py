import typer
from moduls.tarea import Tareas

app = typer.Typer()


# ============================================================================|

@app.command()
def crearLibreta(nombre: str):
    print(
        "Se ha creado correctamente" 
        if Tareas(nombre).isNuevo
        else "Esa libreta ya existe."
        )
    


# ============================================================================|
# --------------------------------------------------------------| Agregar tarea
@app.command()
def agregar(tarea: str,libreta:str):
    Tareas(libreta).agregar_tarea(tarea)
# ----------------------------------------------/

# ----------------------------------------------------------------|Quitar tarea
@app.command()
def quitar (id: int):
    pass
# ----------------------------------------------/

# ---------------------------------------------------------------| Marcar Hecho
@app.command()
def marcar(id: int):
    pass
# ----------------------------------------------/

# -----------------------------------------------------------------| Ver Tareas
@app.command()
def ver(completas: bool=False, incompletas: bool = False):
    pass
# ****************************************************************************|
@app.callback()
def main():
    pass
if __name__ == "__main__":
    app()
# ****************************************************************************|