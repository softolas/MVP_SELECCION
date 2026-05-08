const API = "http://localhost:8000/employees";


// =========================
// 🔹 HELPERS UI
// =========================
function showMessage(msg, type = "info") {
    const el = document.getElementById("result");
    el.innerHTML = `<div class="${type}">${msg}</div>`;
}

function setLoading(state) {
    document.body.style.opacity = state ? "0.6" : "1";
}


// =========================
// 🧾 FORMULARIO INDIVIDUAL
// =========================
document.getElementById("formEmpleado").addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(e.target);

    const data = {
        fecha: new Date().toISOString(),
        nombre: formData.get("nombre")?.trim(),
        cedula: formData.get("cedula")?.trim(),
        sede: formData.get("sede")?.trim(),
        sp: formData.get("sp")?.trim(),
        celular: formData.get("celular")?.trim(),
        celular_secundario: formData.get("celular_secundario")?.trim(),
        fecha_expedicion: formData.get("fecha_expedicion")?.trim(),
        proceso: formData.get("proceso")?.trim(),
        funcion: formData.get("funcion")?.trim(),
        referido: formData.get("referido")?.trim(),
        observacion: formData.get("observacion")?.trim()
    };

    // 🔹 Validación básica
    if (!data.nombre || !data.cedula) {
        alert("Nombre y cédula son obligatorios");
        return;
    }

    try {
        setLoading(true);

        const res = await fetch(API + "/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        // 🔥 Manejo error backend
        if (!res.ok) {
            alert(result.detail || result.error || "Error al guardar");
            return;
        }

        // ✅ ALERT BONITO
        alert(`
Empleado guardado correctamente ✅

👤 Nombre: ${result.nombre}
🆔 Cédula: ${result.cedula}
🏢 Sede: ${result.sede || "-"}
📱 Celular: ${result.celular || "-"}
⚙️ Proceso: ${result.proceso || "-"}
🛠 Función: ${result.funcion || "-"}
📌 Referido: ${result.referido || "-"}
📝 Observación: ${result.observacion || "-"}
        `);

        e.target.reset();

    } catch (err) {
        alert("❌ Error de conexión con el servidor");
    } finally {
        setLoading(false);
    }
});


// =========================
// 📊 CARGA EXCEL
// =========================
async function uploadFile() {

    const fileInput = document.getElementById("fileInput");
    const file = fileInput.files[0];

    if (!file) {
        alert("Selecciona un archivo");
        return;
    }

    // 🔹 Validación frontend
    if (!file.name.endsWith(".xlsx")) {
        alert("Solo se permiten archivos .xlsx");
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        setLoading(true);
        showMessage("Procesando archivo...", "info");

        const res = await fetch(API + "/upload", {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        // 🔥 Manejo de errores backend
        if (!res.ok) {
            showMessage(`❌ ${data.detail}`, "error");
            return;
        }

        // 🔹 Render errores por fila
        let errorHtml = "";

        if (data.errores.length > 0) {
            errorHtml = `
                <details>
                    <summary>Ver errores (${data.errores.length})</summary>
                    <ul>
                        ${data.errores.map(e => `<li>Fila ${e.fila}: ${e.error}</li>`).join("")}
                    </ul>
                </details>
            `;
        }

        // ✅ Resultado visual
        showMessage(`
            ✅ <b>Insertados:</b> ${data.insertados} <br>
            ⚠️ <b>Duplicados:</b> ${data.duplicados} <br>
            ❌ <b>Errores:</b> ${data.errores.length}
            ${errorHtml}
        `, "success");

        fileInput.value = "";

    } catch (err) {
        showMessage("❌ Error de conexión con el servidor", "error");
    } finally {
        setLoading(false);
    }
}