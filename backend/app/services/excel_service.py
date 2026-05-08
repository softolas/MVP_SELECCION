import pandas as pd
import io
from app.utils.validators import clean_string, validate_cedula, normalize_phone


# 🔹 Normaliza nombres de columnas
def normalize_column(col):
    return (
        str(col)
        .strip()
        .upper()
        .replace(" ", "_")
        .replace("-", "_")
    )


# 🔹 Mapa de equivalencias (sinónimos reales)
COLUMN_MAP = {
    "FECHA": ["FECHA", "FECHA_INGRESO", "DATE"],
    "NOMBRE": ["NOMBRE", "NOMBRE_COMPLETO"],
    "CEDULA": ["CEDULA", "DOCUMENTO", "ID"],
    "SEDE": ["SEDE"],
    "SP": ["SP"],
    "CELULAR": ["CELULAR", "TELEFONO"],
    "CELULAR_SECUNDARIO": ["CELULAR_SECUNDARIO", "CELULAR_SECUNDARIO", "TELEFONO_2"],
    "FECHA_EXPEDICION": ["FECHA_EXPEDICION", "FECHA_DE_EXPEDICION"],
    "PROCESO": ["PROCESO"],
    "FUNCION": ["FUNCION", "CARGO"],
    "REFERIDO": ["REFERIDO"],
    "OBSERVACION": ["OBSERVACION", "OBS"]
}


def read_excel(file_bytes):

    df = pd.read_excel(io.BytesIO(file_bytes))

    # 🔹 Normalizar columnas del Excel
    df.columns = [normalize_column(col) for col in df.columns]

    # 🔹 Mapear columnas reales → estándar
    mapped_columns = {}

    for standard, variants in COLUMN_MAP.items():
        for col in df.columns:
            if col in variants:
                mapped_columns[standard] = col
                break

    # 🔹 Validar columnas obligatorias
    missing = [col for col in COLUMN_MAP.keys() if col not in mapped_columns]

    if missing:
        raise ValueError(f"Faltan columnas: {missing}")

    clean_data = []
    errors = []

    # 🔹 Procesar filas
    for i, row in df.iterrows():
        try:
            clean_data.append({
                "fecha": clean_string(row[mapped_columns["FECHA"]]),
                "nombre": clean_string(row[mapped_columns["NOMBRE"]]),
                "cedula": validate_cedula(row[mapped_columns["CEDULA"]]),
                "sede": clean_string(row[mapped_columns["SEDE"]]),
                "sp": clean_string(row[mapped_columns["SP"]]),
                "celular": normalize_phone(row[mapped_columns["CELULAR"]]),
                "celular_secundario": normalize_phone(
                    row.get(mapped_columns.get("CELULAR_SECUNDARIO"), "")
                ),
                "fecha_expedicion": clean_string(row[mapped_columns["FECHA_EXPEDICION"]]),
                "proceso": clean_string(row[mapped_columns["PROCESO"]]),
                "funcion": clean_string(row[mapped_columns["FUNCION"]]),
                "referido": clean_string(row[mapped_columns["REFERIDO"]]),
                "observacion": clean_string(row[mapped_columns["OBSERVACION"]]),
            })

        except Exception as e:
            errors.append({
                "fila": i + 2,
                "error": str(e)
            })

    return clean_data, errors