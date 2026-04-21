// 1. VARIABLE GLOBAL (Guarda las citas originales para filtrar sin recargar)
let todasLasCitasGlobal = []; 
let citaParaCancelar = null; // Guarda el ID de la cita que estamos a punto de cancelar

document.addEventListener('DOMContentLoaded', async () => {
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    cargarCitasOriginales();
});

// Función central para descargar los datos por primera vez
async function cargarCitasOriginales() {
    const tbody = document.getElementById('tabla-citas');
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4"><i class="fas fa-spinner fa-spin me-2"></i> Cargando historial...</td></tr>`;
    
    try {
        // ENVIAMOS EL TOKEN
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/historial_citas', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/menu_principal.html';
            return;
        }

        // Si falta el perfil
        if (respuesta.status === 400 && datos.faltaPerfil) {
            window.location.href = '/perfil.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuario;
        
        // Guarda la copia original para los filtros
        todasLasCitasGlobal = datos.citas; 

        // Leer si viene una búsqueda desde la pantalla de Inicio
        const urlParams = new URLSearchParams(window.location.search);
        const busquedaGlobal = urlParams.get('buscar');
        
        if (busquedaGlobal) {
            // Ponemos el texto en el nuevo buscador
            document.getElementById('filtro-texto').value = busquedaGlobal;
        }

        // Activar la funcionalidad de los filtros
        activarListenersFiltros();
        
        // Pintar la tabla aplicando los filtros (si llegó alguno por URL)
        filtrarCitas();

    } catch (error) {
        console.error("Error al cargar historial", error);
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-4"><i class="fas fa-exclamation-triangle me-2"></i> Error de conexión con el servidor.</td></tr>`;
    }
}

// ==========================================
// FUNCIÓN PARA PINTAR LA TABLA 
// ==========================================
function redibujarTabla(arrayDeCitas) {
    const tbody = document.getElementById('tabla-citas');
    tbody.innerHTML = '';

    // Si el array está vacío (por filtros o porque no tiene citas)
    if (arrayDeCitas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    <i class="fas fa-search-minus fs-1 text-muted mb-3 opacity-50"></i>
                    <h5 class="fw-bold text-muted">No se encontraron citas</h5>
                    <p class="text-muted small">No hay registros que coincidan con tu búsqueda o filtros.</p>
                </td>
            </tr>
        `;
        return;
    }

    // Si hay citas, hacemos el bucle para dibujar cada fila
    arrayDeCitas.forEach(cita => {
        // Determinar qué badge de estado pintar
        let badgeEstado = '';
        if(cita.estado === 'Programada') {
            badgeEstado = `<span class="badge-estado estado-programada"><i class="fas fa-circle ms-1" style="font-size: 8px; vertical-align: middle;"></i> Programada</span>`;
        } else if(cita.estado === 'Atendida') {
            badgeEstado = `<span class="badge-estado estado-atendida"><i class="fas fa-check-circle ms-1"></i> Atendida</span>`;
        } else {
            badgeEstado = `<span class="badge-estado estado-cancelada"><i class="fas fa-times-circle ms-1"></i> Cancelada</span>`;
        }

        // Determinar botones de acción 
        let botonesAccion = `<span class="text-muted small opacity-50">Ninguna</span>`;
        if (cita.estado === 'Programada') {
            botonesAccion = `
                <a href="/reagendar_cita.html?id=${cita.idCita}" class="btn btn-sm btn-accion btn-reagendar mb-1 mb-md-0" title="Reagendar">
                    <i class="fas fa-calendar-alt"></i>
                </a>
                <button class="btn btn-sm btn-accion btn-cancelar-rojo border-0" title="Cancelar" onclick="prepararCancelacion(${cita.idCita})">
                    <i class="fas fa-trash-alt"></i>
                </button>
            `;
        }

        // Dibuja la fila HTML
        const fila = `
            <tr>
                <td>
                    <div class="fw-bold text-dark"><i class="fas fa-calendar-day text-muted me-1"></i> ${cita.fechaFormateada}</div>
                    <div class="small text-muted"><i class="fas fa-clock me-1"></i> ${cita.horaFormateada}</div>
                </td>
                <td>
                    <div class="fw-bold text-dark"><i class="fas fa-user-md text-primary opacity-75 me-1"></i> ${cita.nombre_medico || 'Por asignar'}</div>
                    <div class="small text-muted">${cita.profesion || 'General'}</div>
                </td>
                <td>
                    <div class="fw-bold text-dark" style="font-size: 0.95rem;">${cita.motivo}</div>
                    ${cita.observaciones ? `<div class="small text-muted fst-italic mt-1" style="border-left: 2px solid #cbd5e1; padding-left: 8px;">"${cita.observaciones}"</div>` : ''}
                </td>
                <td>${badgeEstado}</td>
                <td class="text-center">${botonesAccion}</td>
            </tr>
        `;
        tbody.innerHTML += fila;
    });
}

// ==========================================
// LÓGICA DE FILTROS EN TIEMPO REAL
// ==========================================
function activarListenersFiltros() {
    document.getElementById('filtro-texto').addEventListener('input', filtrarCitas);

    const filtrosSecundarios = document.querySelectorAll('#filtro-fecha-desde, #filtro-fecha-hasta, #filtro-especialidad, #filtro-estado');
    filtrosSecundarios.forEach(campo => {
        campo.addEventListener('change', filtrarCitas);
    });

    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        document.getElementById('form-filtros').reset();
        redibujarTabla(todasLasCitasGlobal); 
    });
}

function filtrarCitas() {
    const textoBuscado = document.getElementById('filtro-texto').value.toLowerCase();
    const fechaDesde = document.getElementById('filtro-fecha-desde').value; 
    const fechaHasta = document.getElementById('filtro-fecha-hasta').value; 
    const especialidad = document.getElementById('filtro-especialidad').value.toLowerCase();
    const estado = document.getElementById('filtro-estado').value.toLowerCase();

    const citasFiltradas = todasLasCitasGlobal.filter(cita => {
        
        const cumpleTexto = !textoBuscado || 
            (cita.nombre_medico && cita.nombre_medico.toLowerCase().includes(textoBuscado)) ||
            (cita.motivo && cita.motivo.toLowerCase().includes(textoBuscado)) ||
            (cita.estado && cita.estado.toLowerCase().includes(textoBuscado)) ||
            (cita.observaciones && cita.observaciones.toLowerCase().includes(textoBuscado));

        const fechaBD_limpia = cita.fecha.split('T')[0]; 
        const cumpleDesde = !fechaDesde || fechaBD_limpia >= fechaDesde;
        const cumpleHasta = !fechaHasta || fechaBD_limpia <= fechaHasta;
        
        const cumpleEspecialidad = !especialidad || (cita.profesion && cita.profesion.toLowerCase().includes(especialidad));
        const cumpleEstado = !estado || (cita.estado && cita.estado.toLowerCase() === estado);

        return cumpleTexto && cumpleDesde && cumpleHasta && cumpleEspecialidad && cumpleEstado;
    });

    redibujarTabla(citasFiltradas);
}

// ==========================================
// FUNCIÓN PARA CANCELAR CITA 
// ==========================================

// 1. Esta función abre el modal visual
function prepararCancelacion(idCita) {
    citaParaCancelar = idCita; // Guardamos qué cita queremos borrar
    document.getElementById('motivo-cancelacion-input').value = ''; // Limpiamos la caja de texto por si tenía algo de antes
    
    // se muestra el modal de Bootstrap
    const modal = new bootstrap.Modal(document.getElementById('modalCancelarCita'));
    modal.show();
}

// 2. Esta función se ejecuta al darle clic a "Confirmar Cancelación" dentro del modal
async function procesarCancelacionCita() {
    if (!citaParaCancelar) return;

    const motivo = document.getElementById('motivo-cancelacion-input').value.trim();

    if (!motivo) {
        alert("Por favor, ingresa un motivo para poder cancelar.");
        return;
    }

    try {
        const token = localStorage.getItem('token_utmedic');
        
        const respuesta = await fetch(`/api/cancelar_cita/${citaParaCancelar}`, {
            method: 'PUT',
            headers: { 
                'Authorization': token,
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({ motivo_cancelacion: motivo })
        });

        if (respuesta.ok) {
            // 1. Ocultar el modal
            const modalElement = document.getElementById('modalCancelarCita');
            const modalInstance = bootstrap.Modal.getInstance(modalElement);
            if (modalInstance) modalInstance.hide();

            // 2. Recargar datos de la tabla
            cargarCitasOriginales();
            
            // 3. Mostrar mensaje de éxito
            document.getElementById('alerta-mensaje').innerHTML = `
                <div class="alert alert-success alert-dismissible fade show border-0 shadow-sm" role="alert">
                    <i class="fas fa-check-circle me-2"></i> Cita cancelada exitosamente.
                    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                </div>
            `;
            window.scrollTo(0,0);
        } else {
            alert('Error al procesar la cancelación de la cita.');
        }
    } catch (error) {
        console.error("Error al cancelar", error);
    }
}