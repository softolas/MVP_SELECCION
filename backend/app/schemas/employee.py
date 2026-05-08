from pydantic import BaseModel, Field
from typing import Optional, Dict
from datetime import date


# =========================
# 🔹 BASE
# =========================
class EmployeeBase(BaseModel):
    fecha: Optional[str] = None
    nombre: str
    cedula: str

    sede: Optional[str] = None
    sp: Optional[str] = None

    celular: Optional[str] = None
    celular_secundario: Optional[str] = None

    fecha_expedicion: Optional[str] = None

    proceso: Optional[str] = None
    funcion: Optional[str] = None

    referido: Optional[str] = None
    observacion: Optional[str] = None

    # 🔥 ESTADO
    estado: Optional[str] = "nuevo"
    subestado: Optional[str] = None

    # 🔥 FIX MUTABLE
    checklist: Optional[Dict[str, bool]] = Field(default_factory=dict)

    # 🆕 NUEVOS CAMPOS
    fecha_ingreso: Optional[date] = None
    archivado: Optional[bool] = False


# =========================
# ➕ CREATE
# =========================
class EmployeeCreate(EmployeeBase):
    pass


# =========================
# ✏️ UPDATE PARCIAL
# =========================
class EmployeeUpdate(BaseModel):

    fecha: Optional[str] = None
    nombre: Optional[str] = None
    cedula: Optional[str] = None

    sede: Optional[str] = None
    sp: Optional[str] = None

    celular: Optional[str] = None
    celular_secundario: Optional[str] = None

    fecha_expedicion: Optional[str] = None

    proceso: Optional[str] = None
    funcion: Optional[str] = None

    referido: Optional[str] = None
    observacion: Optional[str] = None

    estado: Optional[str] = None
    subestado: Optional[str] = None

    checklist: Optional[Dict[str, bool]] = None

    # 🆕 NUEVOS CAMPOS
    fecha_ingreso: Optional[date] = None
    archivado: Optional[bool] = None


# =========================
# 📤 RESPONSE
# =========================
class EmployeeResponse(EmployeeBase):
    id: int

    class Config:
        from_attributes = True