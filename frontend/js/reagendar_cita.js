// Variables globales
let medicosGlobal = [];
let motivosGlobal = [];
let idCitaActual = null;
let citaOriginal = null; // Guardamos la cita original para validaciones

document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    // Extraer el ID de la cita desde la URL 
    const urlParams = new URLSearchParams(window.location.search);
    idCitaActual = urlParams.get('id');

    if (!idCitaActual) {
        alert("No se especificó la cita a reagendar.");
        window.location.href = '/historial_citas.html';
        return;
    }

    try {
        // ENVIAMOS EL TOKEN AL PEDIR DATOS DE LA CITA
        const resCita = await fetch(`/api/reagendar_cita/datos/${idCitaActual}`, {
            headers: { 'Authorization': token }
        });
        const datosCita = await resCita.json();

        // ENVIAMOS EL TOKEN AL PEDIR DATOS GENERALES
        const resGenerales = await fetch('/api/agendar_cita/datos', {
            headers: { 'Authorization': token }
        });
        const datosGenerales = await resGenerales.json();

        if (resCita.status === 401 || resGenerales.status === 401 || resCita.status === 403 || resGenerales.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datosCita.usuario;
        
        // Guarda los datos en las variables globales
        medicosGlobal = datosGenerales.medicos;
        motivosGlobal = datosGenerales.motivos;
        citaOriginal = datosCita.cita;

        // 1. Rellenar Select de Médicos 
        const selectPersonal = document.getElementById('c-personal');
        selectPersonal.innerHTML = '';
        medicosGlobal.forEach(m => {
            const seleccionado = (m.idPersonal === citaOriginal.idPersonal) ? 'selected' : '';
            selectPersonal.innerHTML += `<option value="${m.idPersonal}" ${seleccionado}>${m.profesion} - ${m.nombre}</option>`;
        });

        // Formatear fecha original para usarla en los selectores
        const d = new Date(citaOriginal.fecha);
        const fechaOriginalFormateada = d.toISOString().split('T')[0];
        document.getElementById('c-fecha').value = fechaOriginalFormateada;

        // Rellenar Observaciones
        document.getElementById('c-observaciones').value = citaOriginal.observaciones || '';

        // CONFIGURAR LOS "LISTENERS" Y EL CALENDARIO (Flatpickr)
        configurarListenersEnTiempoReal(datosCita.fechaMinima, fechaOriginalFormateada);

        // PRECARGAR ESTADOS DEPENDIENTES (Motivos y Horas)
        const medicoSeleccionado = medicosGlobal.find(m => m.idPersonal == citaOriginal.idPersonal);
        if (medicoSeleccionado) {
            filtrarMotivos(medicoSeleccionado.profesion, citaOriginal.idMotivo);
        }
        
        // Extraemos la hora original y la mandamos a consultar
        const horaOriginalLimpia = citaOriginal.hora.substring(0, 5);
        await consultarHorarios(horaOriginalLimpia);

        // Actualización inicial del panel derecho
        actualizarPanelResumen();

    } catch (error) {
        console.error("Error al cargar datos", error);
        mostrarAlerta("Error de conexión con el servidor.", "danger");
    }

    // EVENTO DE ENVÍO DEL FORMULARIO (Actualizar Cita)
    document.getElementById('form-reagendar').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const btn = document.getElementById('btn-submit');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';

        const dataUpdate = {
            idCita: idCitaActual,
            idPersonal: document.getElementById('c-personal').value,
            idMotivo: document.getElementById('c-motivo').value, 
            fecha: document.getElementById('c-fecha').value,
            hora: document.getElementById('c-hora').value,
            observaciones: document.getElementById('c-observaciones').value
        };

        try {
            // ENVIAMOS EL TOKEN AL GUARDAR LA CITA REAGENDADA
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/reagendar_cita', {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': tokenGuardar
                },
                body: JSON.stringify(dataUpdate)
            });

            const resultado = await respuesta.json();

            if (respuesta.ok) {
                mostrarAlerta(resultado.mensaje, 'success');
                setTimeout(() => { window.location.href = '/historial_citas.html'; }, 1500);
            } else {
                mostrarAlerta(resultado.mensaje, 'danger');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-save me-2"></i> Guardar Cambios';
            }
        } catch (error) {
            console.error("Error al reagendar", error);
            mostrarAlerta("Ocurrió un error inesperado.", 'danger');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-save me-2"></i> Guardar Cambios';
        }
    });
});


// ==========================================
// FUNCIONES DE UI, FILTROS Y FLATPICKR
// ==========================================
function configurarListenersEnTiempoReal(fechaMinima, fechaOriginalStr) {
    const inputs = ['c-personal', 'c-motivo', 'c-hora'];
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('change', actualizarPanelResumen);
    });

    // Listener para cambiar médico: Actualiza motivos y horarios
    document.getElementById('c-personal').addEventListener('change', (e) => {
        const idMed = e.target.value;
        const medicoSeleccionado = medicosGlobal.find(m => m.idPersonal == idMed);
        
        if (medicoSeleccionado) {
            filtrarMotivos(medicoSeleccionado.profesion);
        }
        consultarHorarios();
    });

    // Iniciar Flatpickr
    flatpickr("#c-fecha", {
        locale: "es",
        minDate: fechaMinima, // Bloquea días antes de hoy
        defaultDate: fechaOriginalStr, // Precarga la fecha que ya tenía
        disable: [
            function(date) {
                // Deshabilitar fines de semana
                return (date.getDay() === 0 || date.getDay() === 6);
            }
        ],
        onChange: function(selectedDates, dateStr, instance) {
            consultarHorarios();
            actualizarPanelResumen();
        }
    });
}

function filtrarMotivos(profesion, idMotivoPreseleccionado = null) {
    const selectMotivo = document.getElementById('c-motivo');
    selectMotivo.disabled = false; 
    selectMotivo.innerHTML = '<option value="" selected disabled>Selecciona el motivo principal...</option>';
    
    const prof = profesion.toLowerCase();
    const kwNutricion = ['nutricional', 'alimentación', 'peso', 'alimenticios'];
    const kwPsicologia = ['psicológica', 'ansiedad', 'estrés', 'depresión', 'personal', 'emocional', 'concentrarse', 'terapia', 'horario ocupado'];

    motivosGlobal.forEach(mot => {
        const desc = mot.descripcion.toLowerCase();
        let esMotivoValido = false;

        if (desc === 'otro') esMotivoValido = true;
        else if (prof.includes('nutri')) esMotivoValido = kwNutricion.some(kw => desc.includes(kw));
        else if (prof.includes('psic')) esMotivoValido = kwPsicologia.some(kw => desc.includes(kw));
        else {
            const esDeNutricion = kwNutricion.some(kw => desc.includes(kw));
            const esDePsicologia = kwPsicologia.some(kw => desc.includes(kw));
            esMotivoValido = !esDeNutricion && !esDePsicologia;
            if (desc.includes('crónicas')) esMotivoValido = true;
        }

        if (esMotivoValido) {
            const seleccionado = (idMotivoPreseleccionado == mot.idMotivo) ? 'selected' : '';
            selectMotivo.innerHTML += `<option value="${mot.idMotivo}" ${seleccionado}>${mot.descripcion}</option>`;
        }
    });
}

// ==========================================
// CALCULAR HORARIOS LIBRES
// ==========================================
async function consultarHorarios(horaPreseleccionada = null) {
    const idPersonal = document.getElementById('c-personal').value;
    const fecha = document.getElementById('c-fecha').value;
    const selectHora = document.getElementById('c-hora');

    if (!idPersonal || !fecha) {
        selectHora.innerHTML = '<option value="" selected disabled>Selecciona doctor y fecha primero...</option>';
        selectHora.disabled = true;
        return;
    }

    selectHora.innerHTML = '<option value="" selected disabled>Buscando horarios...</option>';
    selectHora.disabled = true;

    try {
        // ENVIAMOS EL TOKEN AL CONSULTAR HORARIOS
        const tokenHorarios = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/horarios_disponibles', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': tokenHorarios
            },
            body: JSON.stringify({ idPersonal, fecha })
        });

        const datos = await respuesta.json();
        let disponibles = datos.disponibles || [];

        // TRUCO DE REAGENDAMIENTO: 
        // El backend filtra la hora original porque aparece como "Programada" en la bd
        // Si el paciente está viendo al mismo doctor en la misma fecha original, debemos devolverle su hora
        const fechaOriginalStr = new Date(citaOriginal.fecha).toISOString().split('T')[0];
        if (idPersonal == citaOriginal.idPersonal && fecha === fechaOriginalStr) {
            const horaLimpia = citaOriginal.hora.substring(0, 5);
            if (!disponibles.includes(horaLimpia)) {
                disponibles.push(horaLimpia);
                disponibles.sort(); // Volvemos a ordenar las horas
            }
        }

        selectHora.innerHTML = '';

        if (disponibles.length > 0) {
            selectHora.innerHTML = '<option value="" selected disabled>Selecciona un horario...</option>';
            
            disponibles.forEach(hora => {
                const partes = hora.split(':');
                let h = parseInt(partes[0], 10);
                const ampm = h >= 12 ? 'PM' : 'AM';
                h = h % 12 || 12;
                const horaVisual = `${h}:${partes[1].padStart(2, '0')} ${ampm}`;

                const seleccionado = (horaPreseleccionada === hora) ? 'selected' : '';
                selectHora.innerHTML += `<option value="${hora}" ${seleccionado}>${horaVisual}</option>`;
            });
            
            selectHora.disabled = false;

            // Si inyectamos una hora, actualizamos el resumen derecho
            if(horaPreseleccionada) actualizarPanelResumen();

        } else {
            selectHora.innerHTML = '<option value="" selected disabled>Agenda llena para este día </option>';
        }

    } catch (error) {
        console.error("Error al cargar horarios:", error);
        selectHora.innerHTML = '<option value="" selected disabled>Error de conexión</option>';
    }
}

// ==========================================
// ACTUALIZAR PANEL DERECHO
// ==========================================
function actualizarPanelResumen() {
    const idMed = document.getElementById('c-personal').value;
    const idMot = document.getElementById('c-motivo').value;
    const fecha = document.getElementById('c-fecha').value;
    const hora = document.getElementById('c-hora').value;

    const medicoSeleccionado = medicosGlobal.find(m => m.idPersonal == idMed);
    const motivoSeleccionado = motivosGlobal.find(m => m.idMotivo == idMot);

    if (medicoSeleccionado) {
        document.getElementById('resumen-nombre').innerText = medicoSeleccionado.nombre;
        document.getElementById('resumen-profesion').innerText = medicoSeleccionado.profesion;
        
        let rutaFoto = 'img/default_avatar.png';
        if (medicoSeleccionado.foto && medicoSeleccionado.foto.trim() !== "") {
            rutaFoto = medicoSeleccionado.foto.replace(/\\/g, '/').replace(/^public\//, '');
        }
        document.getElementById('resumen-img').src = `/${rutaFoto}`;

        const badge = document.getElementById('resumen-icono-badge');
        if (badge) {
            let prof = medicoSeleccionado.profesion.toLowerCase();
            if (prof.includes('nutri')) {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm bg-warning';
                badge.innerHTML = '<i class="fas fa-apple-alt small"></i>';
                badge.style.backgroundColor = '';
            } else if (prof.includes('psicol')) {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm';
                badge.style.backgroundColor = '#9333ea';
                badge.innerHTML = '<i class="fas fa-brain small"></i>';
            } else {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm bg-info';
                badge.innerHTML = '<i class="fas fa-stethoscope small"></i>';
                badge.style.backgroundColor = '';
            }
        }
    }

    if (fecha) {
        const partes = fecha.split('-');
        if(partes.length === 3) document.getElementById('resumen-fecha').innerText = `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    
    if (hora) {
        const partesHora = hora.split(':');
        let h = parseInt(partesHora[0], 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        document.getElementById('resumen-hora').innerText = `${h}:${partesHora[1].padStart(2, '0')} ${ampm}`;
    }

    if (motivoSeleccionado) {
        document.getElementById('resumen-motivo').innerText = motivoSeleccionado.descripcion;
    } else {
        document.getElementById('resumen-motivo').innerText = '-';
    }
}

function mostrarAlerta(mensaje, tipo) {
    const icono = tipo === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle';
    document.getElementById('alerta-mensaje').innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show border-0 shadow-sm" role="alert">
            <i class="fas ${icono} me-2"></i> ${mensaje}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    window.scrollTo(0, 0);
}