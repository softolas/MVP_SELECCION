from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.database import SessionLocal
from app.models.employee import Employee
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeResponse,
    EmployeeUpdate
)
from app.services.excel_service import read_excel

router = APIRouter(prefix="/employees", tags=["Employees"])


# =========================
# 🔌 DB
# =========================
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =========================
# ➕ CREATE
# =========================
@router.post("/", response_model=EmployeeResponse)
def create_employee(employee: EmployeeCreate, db: Session = Depends(get_db)):

    exists = db.query(Employee).filter(Employee.cedula == employee.cedula).first()
    if exists:
        raise HTTPException(status_code=400, detail="Empleado ya existe")

    db_employee = Employee(**employee.dict())
    db.add(db_employee)
    db.commit()
    db.refresh(db_employee)

    return db_employee


# =========================
# 📊 UPLOAD EXCEL
# =========================
@router.post("/upload")
def upload_excel(file: UploadFile = File(...), db: Session = Depends(get_db)):

    if not file.filename.endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Solo se permiten archivos .xlsx")

    try:
        contents = file.file.read()
        data, errors = read_excel(contents)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error procesando archivo: {str(e)}")

    inserted = 0
    duplicates = 0

    for row in data:

        exists = db.query(Employee).filter(Employee.cedula == row["cedula"]).first()

        if exists:
            duplicates += 1
            continue

        try:
            db.add(Employee(**row))
            inserted += 1

        except Exception as e:
            errors.append({
                "fila": "desconocida",
                "error": f"DB error: {str(e)}"
            })

    db.commit()

    return {
        "insertados": inserted,
        "duplicados": duplicates,
        "errores": errors
    }


# =========================
# 📋 LIST (🔥 MEJORADO)
# =========================
@router.get("/", response_model=List[EmployeeResponse])
def get_employees(
    archivado: Optional[bool] = Query(None),  # 🔥 CAMBIO CLAVE
    db: Session = Depends(get_db)
):
    """
    - ?archivado=true → archivados
    - ?archivado=false → activos
    - sin parámetro → todos
    """

    query = db.query(Employee)

    if archivado is not None:
        query = query.filter(Employee.archivado == archivado)

    return query.all()


# =========================
# 🔍 GET ONE
# =========================
@router.get("/{id}", response_model=EmployeeResponse)
def get_employee(id: int, db: Session = Depends(get_db)):

    emp = db.query(Employee).filter(Employee.id == id).first()

    if not emp:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")

    return emp


# =========================
# ✏️ UPDATE FLEXIBLE
# =========================
@router.put("/{id}", response_model=EmployeeResponse)
def update_employee(id: int, employee: EmployeeUpdate, db: Session = Depends(get_db)):

    db_employee = db.query(Employee).filter(Employee.id == id).first()

    if not db_employee:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")

    update_data = employee.dict(exclude_unset=True)

    # 🔥 VALIDACIÓN FECHA
    if "fecha_ingreso" in update_data and update_data["fecha_ingreso"]:
        if update_data["fecha_ingreso"] > date.today():
            raise HTTPException(
                status_code=400,
                detail="La fecha de ingreso no puede ser futura"
            )

    for key, value in update_data.items():
        if hasattr(db_employee, key):
            setattr(db_employee, key, value)

    db.commit()
    db.refresh(db_employee)

    return db_employee


# =========================
# ❌ DELETE
# =========================
@router.delete("/{id}")
def delete_employee(id: int, db: Session = Depends(get_db)):

    db_employee = db.query(Employee).filter(Employee.id == id).first()

    if not db_employee:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")

    db.delete(db_employee)
    db.commit()

    return {"message": "Empleado eliminado"}


# =========================
# 🔄 UPDATE ESTADO
# =========================
@router.patch("/{id}/estado")
def update_estado(id: int, estado: str, db: Session = Depends(get_db)):

    estados_validos = ["nuevo", "proceso", "descartado", "contratado"]

    if estado not in estados_validos:
        raise HTTPException(status_code=400, detail="Estado inválido")

    db_employee = db.query(Employee).filter(Employee.id == id).first()

    if not db_employee:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")

    db_employee.estado = estado

    # reset controlado
    db_employee.subestado = None

    # 🔥 solo asigna fecha si NO tiene
    if estado == "contratado" and not db_employee.fecha_ingreso:
        db_employee.fecha_ingreso = date.today()

    db.commit()

    return {"message": "Estado actualizado"}


# =========================
# 📁 ARCHIVAR / DESARCHIVAR
# =========================
@router.patch("/{id}/archivar", response_model=EmployeeResponse)
def toggle_archivo(
    id: int,
    archivado: bool,
    db: Session = Depends(get_db)
):

    emp = db.query(Employee).filter(Employee.id == id).first()

    if not emp:
        raise HTTPException(status_code=404, detail="Empleado no encontrado")

    emp.archivado = archivado

    db.commit()
    db.refresh(emp)

    return emp