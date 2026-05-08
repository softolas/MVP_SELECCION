const API = "http://localhost:8000/employees";

// =========================
// LOAD ARCHIVED
// =========================
async function loadArchived() {

    const res = await fetch(API + "/?archivado=true");
    const data = await res.json();

    const tbody = document.querySelector("#archivedTable tbody");
    tbody.innerHTML = "";

    data.forEach(emp => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${emp.nombre}</td>
            <td>${emp.cedula}</td>
            <td>${formatEstado(emp.estado)}</td>
            <td>${emp.subestado || "-"}</td>
            <td>${emp.observacion || "-"}</td>
            <td>
                <button onclick="restoreEmployee(${emp.id})">
                    🔁 Devolver a bandeja
                </button>
            </td>
        `;

        tbody.appendChild(tr);
    });
}


// =========================
// RESTORE
// =========================
async function restoreEmployee(id) {

    if (!confirm("¿Devolver a bandeja de entrada?")) return;

    await fetch(`${API}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            estado: "nuevo",
            archivado: false,
            subestado: null,
            checklist: {},
            fecha_ingreso: null
        })
    });

    loadArchived();
}


// =========================
// HELPERS
// =========================
function formatEstado(e) {
    return {
        nuevo: "Nuevo",
        proceso: "En Proceso",
        descartado: "Descartado",
        contratado: "Contratado"
    }[e] || e;
}

function goBack() {
    window.location.href = "list.html";
}


// =========================
// INIT
// =========================
loadArchived();