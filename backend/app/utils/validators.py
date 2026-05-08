import re

def clean_string(value):
    if value is None:
        return ""
    return str(value).strip()

def validate_cedula(cedula):
    cedula = clean_string(cedula)
    if not cedula.isdigit():
        raise ValueError("Cédula inválida")
    return cedula

def normalize_phone(phone):
    phone = clean_string(phone)
    phone = re.sub(r'\D', '', phone)
    return phone