const API = "http://localhost:8000/employees";

let draggedId = null;
let currentEmployee = null;
let employeesCache = [];

// =========================
// CONFIG
// =========================
const SUBESTADOS = {
    descartado: ["No cumple perfil", "No se presentó", "Salario", "Otro"],
    proceso: ["Entrevista", "Prueba técnica", "Validación", "Final"],
    contratado: ["Contratado"]
};

const CHECKLIST = {
    proceso: ["Hoja de vida", "Entrevista", "Prueba", "Referencias"],
    contratado: ["Documentos", "Contrato firmado", "Ingreso"]
};


// =========================
// LOAD
// =========================
async function loadEmployees() {
    const res = await fetch(API + "/");
    const data = await res.json();

    employeesCache = data;

    const tbody = document.querySelector("#employeeTable tbody");
    tbody.innerHTML = "";

    document.querySelectorAll(".column").forEach(col => {
        col.innerHTML = `<h3>${formatTitle(col.dataset.status)}</h3>`;
    });

    data
    .filter(emp => !emp.archivado)
    .forEach(emp => {

        if (!emp.estado || emp.estado === "nuevo") {

            const tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${emp.nombre}</td>
                <td>${emp.cedula}</td>
                <td>${emp.sede || ""}</td>
                <td>${emp.celular || ""}</td>
                <td>${emp.proceso || ""}</td>
                <td>${emp.funcion || ""}</td>
                <td>
                    <button onclick="openModal(${emp.id})">👁</button>
                    <button onclick="deleteEmployee(${emp.id})">🗑</button>
                </td>
            `;

            tr.draggable = true;
            tr.addEventListener("dragstart", () => draggedId = emp.id);

            tbody.appendChild(tr);
        }

        else {
            const progreso = calculateProgress(emp);

            const card = document.createElement("div");
            card.className = "card-emp";
            card.draggable = true;

            card.innerHTML = `
                <b>${emp.nombre}</b>
                <div class="subestado-tag">${emp.subestado || "Sin definir"}</div>
                ${progreso !== null ? `<div class="mini-progress">${progreso}%</div>` : ""}
            `;

            card.onclick = () => openModal(emp.id);
            card.addEventListener("dragstart", () => draggedId = emp.id);

            document.querySelector(`[data-status="${emp.estado}"]`)?.appendChild(card);
        }
    });
}


// =========================
// DRAG
// =========================
function allowDrop(e) { e.preventDefault(); }

async function handleDrop(e, estado) {
    e.preventDefault();

    if (!draggedId) return;

    await fetch(`${API}/${draggedId}/estado?estado=${estado}`, { method: "PATCH" });

    draggedId = null;
    loadEmployees();
}


// =========================
// DELETE
// =========================
async function deleteEmployee(id) {
    if (!confirm("¿Eliminar empleado?")) return;

    await fetch(`${API}/${id}`, { method: "DELETE" });
    loadEmployees();
}

async function deleteFromModal() {
    if (!confirm("¿Eliminar este empleado?")) return;

    await fetch(`${API}/${currentEmployee.id}`, { method: "DELETE" });

    closeModal();
    loadEmployees();
}


// =========================
// MODAL
// =========================
function openModal(id) {

    currentEmployee = employeesCache.find(e => e.id === id);
    if (!currentEmployee) return;

    set("m_nombre", currentEmployee.nombre);
    set("m_cedula", currentEmployee.cedula);
    set("m_sede", currentEmployee.sede);
    set("m_celular", currentEmployee.celular);
    set("m_proceso", currentEmployee.proceso);
    set("m_funcion", currentEmployee.funcion);
    set("m_observacion", currentEmployee.observacion);

    // 🔥 FIX FECHA
    set("m_fecha_ingreso", currentEmployee.fecha_ingreso?.split("T")[0]);

    renderSubestado();
    renderChecklist();
    renderProgress();
    renderExtras(); // 🔥 NUEVO

    document.getElementById("modal").classList.remove("hidden");
}

function closeModal() {
    document.getElementById("modal").classList.add("hidden");
}

function set(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
}


// =========================
// SUBESTADO
// =========================
function renderSubestado() {

    const container = document.getElementById("subestadoContainer");
    const estado = currentEmployee.estado;
    const opciones = SUBESTADOS[estado] || [];

    if (!opciones.length) {
        container.innerHTML = "";
        return;
    }

    container.innerHTML = `
        <div class="section-title">Subestado</div>
        <select id="m_subestado">
            <option value="">Seleccione...</option>
            ${opciones.map(o => `
                <option ${o === currentEmployee.subestado ? "selected" : ""}>${o}</option>
            `).join("")}
        </select>
    `;
}


// =========================
// CHECKLIST
// =========================
function renderChecklist() {

    const container = document.getElementById("checklistContainer");
    const estado = currentEmployee.estado;
    const items = CHECKLIST[estado];

    if (!items) {
        container.innerHTML = "";
        return;
    }

    const saved = currentEmployee.checklist || {};

    container.innerHTML = `
        <div class="section-title">Checklist</div>
        <div class="checklist-box">
            ${items.map(item => `
                <label class="check-row">
                    <input type="checkbox"
                        ${saved[item] ? "checked" : ""}
                        onchange="toggleCheck('${item}', this.checked)">
                    <span>${item}</span>
                </label>
            `).join("")}
        </div>
    `;
}

function toggleCheck(item, value) {
    if (!currentEmployee.checklist) currentEmployee.checklist = {};
    currentEmployee.checklist[item] = value;
    renderProgress();
}


// =========================
// 🔥 EXTRAS (FECHA + ARCHIVADO)
// =========================
function renderExtras() {

    const container = document.getElementById("extraContainer");
    if (!container) return;

    container.innerHTML = "";

    // FECHA SOLO SI CONTRATADO
    if (currentEmployee.estado === "contratado") {

        const fecha = currentEmployee.fecha_ingreso || "";

        container.innerHTML += `
            <div class="section-title">Fecha de ingreso</div>
            <input type="date" id="m_fecha_ingreso" value="${fecha}">
        `;
    }

    // ARCHIVADO
    const checked = currentEmployee.archivado ? "checked" : "";

    container.innerHTML += `
        <label class="check-row" style="margin-top:10px;">
            <input type="checkbox" id="m_archivado" ${checked}>
            <span>Archivar empleado</span>
        </label>
    `;
}

// MOVER A NUEVO
async function moveToNuevo() {

    if (!currentEmployee) return;

    await fetch(`${API}/${currentEmployee.id}/estado?estado=nuevo`, {
        method: "PATCH"
    });

    closeModal();
    loadEmployees();
}

// IR A ARCHIVADOS
function goToArchived() {
    window.location.href = "archivados.html";
}

// =========================
// PROGRESO
// =========================
function calculateProgress(emp) {

    const items = CHECKLIST[emp.estado];
    if (!items) return null;

    const checklist = emp.checklist || {};
    const done = items.filter(i => checklist[i]).length;

    return Math.round((done / items.length) * 100);
}

function renderProgress() {

    const container = document.getElementById("progressContainer");
    container.innerHTML = "";

    const progreso = calculateProgress(currentEmployee);

    if (progreso !== null) {
        container.innerHTML = `
            <div class="section-title">Progreso</div>
            <div class="progress-wrapper">
                <span>${progreso}% completado</span>
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${progreso}%"></div>
                </div>
            </div>
        `;
    }
}


// =========================
// SAVE
// =========================
async function saveEmployee() {

    const fechaInput = document.getElementById("m_fecha_ingreso")?.value;

    const updated = {
        nombre: m_nombre.value,
        cedula: m_cedula.value,
        sede: m_sede.value,
        celular: m_celular.value,
        proceso: m_proceso.value,
        funcion: m_funcion.value,
        observacion: m_observacion.value,
        subestado: document.getElementById("m_subestado")?.value || null,
        checklist: currentEmployee.checklist || {},

        // 🔥 FIX REAL
        fecha_ingreso: fechaInput ? fechaInput : null,

        archivado: document.getElementById("m_archivado")?.checked || false
    };

    const res = await fetch(`${API}/${currentEmployee.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
    });

    if (!res.ok) {
        const err = await res.json();
        alert("Error: " + (err.detail || "No se pudo guardar"));
        return;
    }

    closeModal();
    loadEmployees();
}


// =========================
// HELPERS
// =========================
function formatTitle(text) {
    return {
        descartado: "Descartado",
        proceso: "En Proceso",
        contratado: "Contratado"
    }[text] || text;
}


// =========================
// INIT
// =========================
loadEmployees();