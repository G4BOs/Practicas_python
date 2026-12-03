"""
Modulo para generar tareas y grupos de tareas
"""
import json
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parent


# ----------------------------------------------------------------------------|
def archivo(nombre)->str:
    return f"tareas/{nombre}.json"

class Tarea:
    def __init__(self,id:int,tarea:str,completo:bool) -> None:
        self.id = id
        self.tarea = tarea
        self.completo = completo
    
    
# ----------------------------------------------------------------------------|
def tareas_json(id):
        try:
            with open(archivo(id),"r",encoding="utf-8") as f:
                return [
                    Tarea(id=t["id"], tarea=t["tarea"],completo=t["completo"])
                    for t in  json.load(f)
                ]

        except FileNotFoundError:
            return []

def id_valido(lista_tareas)->int:
    return [x.id for x in lista_tareas][-1]+1 if lista_tareas else 1

def generar_json(id):
        try:
            with open(
                archivo(id),
                "x",encoding="utf-8") as f:
                
                json.dump([],f)
                return []
        
        except FileExistsError:
            return []

def actualizar_json(tareas_lista,id):
    obt_to_dict = [
        {
            "tarea": obt.tarea,
            "id": obt.id,
            "completo": obt.completo
        }
        for obt in tareas_lista
    ]
    try:
        with open(archivo(id),"w",encoding="utf-8") as f:
            json.dump(obt_to_dict,f,indent=2)
    except:
        pass



class Tareas:
    def __init__(
        self,
        nombre,
        contra_hash: str = "",
        token:str = "",
        privada:bool = False,
        ) -> None:
        self.token = token
        self.nombre = nombre
        self.privada = privada
        self.contra_hash = contra_hash

        if tareas_json(self.nombre):
            self.tareas = tareas_json(self.nombre)
            self.isNuevo = False
        else:
            self.tareas = generar_json(self.nombre)
            self.isNuevo = True
    
    
    def agregar_tarea(self,tarea):
        self.tareas.append(
            Tarea(id_valido(self.tareas),tarea,False)
        )
        actualizar_json(self.tareas,self.nombre)
    
    def quitar_tarea(self,id):
        self.tareas = [
            el 
            for el in self.tareas
            if el.id != id 
            ]
        actualizar_json(self.tareas,self.nombre)
    
    def completar_tarea(self,id):
        for t in self.tareas:
            if t.id == id:
                t.completo = True
        actualizar_json(self.tareas,self.nombre)

    def desmarcar_tarea(self,id):
        for t in self.tareas:
            if t.id == id:
                t.completo = False
        actualizar_json(self.tareas,self.nombre)
    

