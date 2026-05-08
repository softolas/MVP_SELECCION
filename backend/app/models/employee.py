from sqlalchemy import Column, Integer, String,JSON,Date,Boolean
from app.database import Base

class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)

    fecha = Column(String, nullable=True)
    nombre = Column(String, nullable=False)
    cedula = Column(String, unique=True, index=True, nullable=False)

    sede = Column(String, nullable=True)
    sp = Column(String, nullable=True)

    celular = Column(String, nullable=True)
    celular_secundario = Column(String, nullable=True)

    fecha_expedicion = Column(String, nullable=True)

    proceso = Column(String, nullable=True)
    funcion = Column(String, nullable=True)

    referido = Column(String, nullable=True)
    observacion = Column(String, nullable=True)

    estado = Column(String, default="nuevo")  # 👈 importante

    subestado = Column(String, nullable=True)
    checklist = Column(JSON, default={})

    fecha_ingreso = Column(Date, nullable=True)
    archivado = Column(Boolean, default=False)