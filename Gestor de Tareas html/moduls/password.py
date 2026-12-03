import bcrypt
import secrets

def generar_hash(password_string):    
    return bcrypt.hashpw(password_string.encode("utf-8"),bcrypt.gensalt(12)).decode("utf-8")

def verificar_hash(password_string,hash_string):
    return bcrypt.checkpw(password_string.encode("utf-8"),hash_string.encode("utf-8"))

def get_token():
    return secrets.token_urlsafe(32)
