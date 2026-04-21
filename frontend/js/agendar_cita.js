// Variables globales para guardar los datos y usarlos en el panel derecho
let medicosGlobal = [];
let motivosGlobal = [];

document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    // Validar sesión y cargar listas
    try {
        // ENVIAMOS EL TOKEN
        const respuesta = await fetch('/api/agendar_cita/datos', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        // Validaciones de seguridad
        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }
        if (datos.faltaPerfil) {
            alert("Antes de agendar una cita, necesitas completar tu perfil médico.");
            window.location.href = '/perfil.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuario;

        // Guarda los datos en las variables globales
        medicosGlobal = datos.medicos;
        motivosGlobal = datos.motivos;

        // Llenar Select de Médicos (ACTUALIZADO CON EL TURNO)
        const selectPersonal = document.getElementById('c-personal');
        selectPersonal.innerHTML = '<option value="" selected disabled>Selecciona un profesional...</option>';
        medicosGlobal.forEach(med => {
            const turnoInfo = med.turno ? ` (Turno ${med.turno})` : '';
            selectPersonal.innerHTML += `<option value="${med.idPersonal}">${med.profesion} - ${med.nombre}${turnoInfo}</option>`;
        });

        // Bloquear el select de Motivos hasta que elija un médico
        const selectMotivo = document.getElementById('c-motivo');
        selectMotivo.innerHTML = '<option value="" selected disabled>Primero selecciona un especialista...</option>';
        selectMotivo.disabled = true;

        // CONFIGURAR LOS "LISTENERS" Y EL CALENDARIO AVANZADO
        configurarListenersEnTiempoReal();

    } catch (error) {
        console.error("Error al cargar datos", error);
        mostrarAlerta("Error de conexión con el servidor.", "danger");
    }

    // EVENTO DE ENVÍO DEL FORMULARIO
    document.getElementById('form-agendar').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-submit');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Agendando...';

        const data = {
            idPersonal: document.getElementById('c-personal').value,
            idMotivo: document.getElementById('c-motivo').value,
            fecha: document.getElementById('c-fecha').value,
            hora: document.getElementById('c-hora').value,
            observaciones: document.getElementById('c-observaciones').value
        };

        try {
            // se ENVIA EL TOKEN AL GUARDAR
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/agendar_cita', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': tokenGuardar
                },
                body: JSON.stringify(data)
            });

            const resultado = await respuesta.json();
            
            if (respuesta.ok) {
                mostrarAlerta(resultado.mensaje, 'success');
                setTimeout(() => { window.location.href = '/historial_citas.html'; }, 2000);
            } else {
                mostrarAlerta(resultado.mensaje, 'danger');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check-circle me-2"></i> Confirmar Cita';
            }
        } catch (error) {
            mostrarAlerta("Ocurrió un error inesperado.", 'danger');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check-circle me-2"></i> Confirmar Cita';
        }
    });
});

// ==========================================
// FUNCIÓN PARA ACTUALIZAR EL PANEL DERECHO Y CALENDARIO
// ==========================================
function configurarListenersEnTiempoReal() {
    // 1. Listeners básicos para actualizar el resumen derecho
    const inputs = ['c-personal', 'c-motivo', 'c-hora']; 
    
    inputs.forEach(id => {
        document.getElementById(id).addEventListener('change', actualizarPanelResumen);
    });

    // 2. Listener especial para filtrar motivos cuando cambia el médico
    document.getElementById('c-personal').addEventListener('change', (e) => {
        const idMed = e.target.value;
        const medicoSeleccionado = medicosGlobal.find(m => m.idPersonal == idMed);
        
        if (medicoSeleccionado) {
            filtrarMotivos(medicoSeleccionado.profesion);
        }
        
        // se ocultan los horarios de nuevo por si ya había una fecha elegida
        consultarHorarios();
    });

    // 3. INICIALIZAR FLATPICKR (el Calendario Avanzado)
    flatpickr("#c-fecha", {
        locale: "es",           // Idioma español
        minDate: "today",       // Bloquea días pasados automáticamente
        disable: [
            function(date) {
                // Deshabilitar Sábados (6) y Domingos (0)
                return (date.getDay() === 0 || date.getDay() === 6);
            }
        ],
        onChange: function(selectedDates, dateStr, instance) {
            // Cuando se elige una fecha, se actualizan horarios libres y el panel derecho
            consultarHorarios();
            actualizarPanelResumen();
        }
    });
}

// Función que clasifica y filtra los motivos
function filtrarMotivos(profesion) {
    const selectMotivo = document.getElementById('c-motivo');
    selectMotivo.disabled = false; 
    selectMotivo.innerHTML = '<option value="" selected disabled>Selecciona el motivo principal...</option>';
    
    const prof = profesion.toLowerCase();
    
    const kwNutricion = ['nutricional', 'alimentación', 'peso', 'alimenticios'];
    const kwPsicologia = ['psicológica', 'ansiedad', 'estrés', 'depresión', 'personal', 'emocional', 'concentrarse', 'terapia', 'horario ocupado'];

    motivosGlobal.forEach(mot => {
        const desc = mot.descripcion.toLowerCase();
        let esMotivoValido = false;

        if (desc === 'otro') {
            esMotivoValido = true;
        } 
        else if (prof.includes('nutri')) {
            esMotivoValido = kwNutricion.some(kw => desc.includes(kw));
        } 
        else if (prof.includes('psic')) {
            esMotivoValido = kwPsicologia.some(kw => desc.includes(kw));
        } 
        else {
            const esDeNutricion = kwNutricion.some(kw => desc.includes(kw));
            const esDePsicologia = kwPsicologia.some(kw => desc.includes(kw));
            esMotivoValido = !esDeNutricion && !esDePsicologia;
            if (desc.includes('crónicas')) esMotivoValido = true;
        }

        if (esMotivoValido) {
            selectMotivo.innerHTML += `<option value="${mot.idMotivo}">${mot.descripcion}</option>`;
        }
    });
}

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
        
        const rutaFoto = medicoSeleccionado.foto ? medicoSeleccionado.foto.replace('public/', '') : 'img/default_avatar.png';
        document.getElementById('resumen-img').src = `/${rutaFoto}`;

        const badge = document.getElementById('resumen-icono-badge');
        if (badge) {
            let prof = medicoSeleccionado.profesion.toLowerCase();
            if (prof.includes('nutri')) {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm bg-warning';
                badge.innerHTML = '<i class="fas fa-apple-alt small"></i>';
                badge.style.backgroundColor = ''; 
            } else if (prof.includes('psic')) {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm'
                badge.style.backgroundColor = '#9333ea';
                badge.innerHTML = '<i class="fas fa-brain small"></i>';
            } else {
                badge.className = 'position-absolute bottom-0 end-0 text-white rounded-circle p-2 shadow-sm bg-info';
                badge.innerHTML = '<i class="fas fa-stethoscope small"></i>';
                badge.style.backgroundColor = '';
            }
        }

    } else {
        document.getElementById('resumen-nombre').innerText = 'Sin seleccionar';
        document.getElementById('resumen-profesion').innerText = 'Selecciona un profesional';
        document.getElementById('resumen-img').src = '/img/default_avatar.png';
    }

    if (fecha) {
        const partes = fecha.split('-');
        if (partes.length === 3) {
            document.getElementById('resumen-fecha').innerText = `${partes[2]}/${partes[1]}/${partes[0]}`;
        }
    }
    
    if (hora) {
        const partesHora = hora.split(':');
        let h = parseInt(partesHora[0], 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        document.getElementById('resumen-hora').innerText = `${h}:${partesHora[1]} ${ampm}`;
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

// ==========================================
// CALCULAR HORARIOS LIBRES
// ==========================================
async function consultarHorarios() {
    const idPersonal = document.getElementById('c-personal').value;
    const fecha = document.getElementById('c-fecha').value;
    const selectHora = document.getElementById('c-hora');

    // Si falta alguno de los dos, mantenemos bloqueado el select de hora
    if (!idPersonal || !fecha) {
        selectHora.innerHTML = '<option value="" selected disabled>Selecciona el doctor y la fecha primero...</option>';
        selectHora.disabled = true;
        return;
    }

    // Ponemos estado de carga
    selectHora.innerHTML = '<option value="" selected disabled>Buscando horarios libres...</option>';
    selectHora.disabled = true;

    try {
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
        
        // Limpiamos el select
        selectHora.innerHTML = '';
        
        let disponibles = datos.disponibles || [];

        // ==========================================
        // FILTRAR HORAS PASADAS SI ES EL DÍA DE HOY
        // ==========================================
        const hoy = new Date();
        // Ajuste de zona horaria local
        hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
        const strHoy = hoy.toISOString().split('T')[0]; // "2026-04-17"

        if (fecha === strHoy) {
            const horaActual = new Date().getHours();
            const minutoActual = new Date().getMinutes();

            disponibles = disponibles.filter(horaStr => {
                const partes = horaStr.split(':');
                const h = parseInt(partes[0], 10);
                const m = parseInt(partes[1] || '0', 10);

                // Dejar pasar solo horas futuras
                if (h > horaActual) return true;
                // Si es la misma hora, validar que los minutos sean mayores
                if (h === horaActual && m > minutoActual) return true;
                
                return false;
            });
        }
        // ========================================== sino hay disponibles

        if (disponibles.length > 0) {
            selectHora.innerHTML = '<option value="" selected disabled>Selecciona un horario disponible...</option>';
            
            // se llen a el select con las horas libres
            disponibles.forEach(hora => {
                const partes = hora.split(':');
                let h = parseInt(partes[0], 10);
                const ampm = h >= 12 ? 'PM' : 'AM';
                h = h % 12 || 12; // Convierte formato 24h a 12h
                
                const minutos = partes[1].padStart(2, '0');
                const horaVisual = `${h}:${minutos} ${ampm}`;

                selectHora.innerHTML += `<option value="${hora}">${horaVisual}</option>`;
            });
            
            selectHora.disabled = false;
        } else {
            selectHora.innerHTML = '<option value="" selected disabled>No hay turnos disponibles para hoy</option>';
        }

    } catch (error) {
        console.error("Error al cargar horarios:", error);
        selectHora.innerHTML = '<option value="" selected disabled>Error de conexión</option>';
    }
}