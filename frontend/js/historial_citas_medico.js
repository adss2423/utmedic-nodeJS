let todasLasCitasGlobal = []; 

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }
    cargarCitasOriginales();
});

async function cargarCitasOriginales() {
    const tbody = document.getElementById('tabla-citas');
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4"><i class="fas fa-spinner fa-spin fs-2 text-primary mb-2"></i><br>Cargando historial...</td></tr>`;
    
    try {
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/medico/historial_citas', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        // CONTRA ERRORES 500 EN EL BACKEND
        if (!respuesta.ok) {
            document.getElementById('topbar-nombre').innerText = "Error";
            document.getElementById('topbar-rol').innerText = "--";
            tbody.innerHTML = `<tr><td colspan="4" class="text-center text-danger py-4"><i class="fas fa-exclamation-triangle me-2"></i> Backend dice: ${datos.mensaje}</td></tr>`;
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuario;
        document.getElementById('topbar-rol').innerText = datos.rol.charAt(0).toUpperCase() + datos.rol.slice(1);
        
        todasLasCitasGlobal = datos.citas; 

        activarListenersFiltros();
        filtrarCitas();

    } catch (error) {
        console.error("Error al cargar historial", error);
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-danger py-4"><i class="fas fa-wifi me-2"></i> Error de conexión.</td></tr>`;
    }
}

function redibujarTabla(arrayDeCitas) {
    const tbody = document.getElementById('tabla-citas');
    const modales = document.getElementById('contenedor-modales');
    
    tbody.innerHTML = '';
    modales.innerHTML = '';

    if (arrayDeCitas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center py-5">
                    <i class="fas fa-folder-open fs-1 text-muted mb-3 opacity-50"></i>
                    <h5 class="fw-bold text-muted">No se encontraron consultas</h5>
                    <p class="text-muted small">No hay registros que coincidan con tu búsqueda o filtros.</p>
                </td>
            </tr>
        `;
        return;
    }

    arrayDeCitas.forEach(cita => {
        let badgeEstado = '';
        if(cita.estado === 'Programada') {
            badgeEstado = `<span class="badge-estado estado-programada"><i class="fas fa-circle ms-1" style="font-size: 8px; vertical-align: middle;"></i> Programada</span>`;
        } else if(cita.estado === 'Atendida') {
            badgeEstado = `<span class="badge-estado estado-atendida"><i class="fas fa-check-circle ms-1"></i> Atendida</span>`;
        } else {
            badgeEstado = `<span class="badge-estado estado-cancelada"><i class="fas fa-times-circle ms-1"></i> Cancelada</span>`;
        }

        // SE verifica si está cancelada para poner la nota roja en la tabla
        let notaCancelacionTabla = '';
        let notaCancelacionModal = '';

        if (cita.estado.toLowerCase() === 'cancelada' && cita.motivo_cancelacion) {
            notaCancelacionTabla = `<div class="small mt-1 text-danger fw-medium fst-italic"><i class="fas fa-comment-dots me-1"></i> "Canceló: ${cita.motivo_cancelacion.substring(0, 30)}..."</div>`;
            
            notaCancelacionModal = `
                <h6 class="fw-bold small text-danger mt-3"><i class="fas fa-exclamation-triangle me-1"></i> Motivo de Cancelación del Paciente:</h6>
                <div class="bg-danger bg-opacity-10 p-3 rounded-3 text-dark border-start border-4 border-danger fst-italic mb-3">
                    "${cita.motivo_cancelacion}"
                </div>
            `;
        }
        
        const fila = `
            <tr>
                <td>
                    <div class="fw-bold text-dark"><i class="fas fa-calendar-day text-primary opacity-75 me-1"></i> ${cita.fechaFormateada}</div>
                    <div class="small text-muted"><i class="fas fa-clock me-1"></i> ${cita.horaFormateada}</div>
                </td>
                <td>
                    <div class="fw-bold text-dark">${cita.nombrePaciente}</div>
                    <div class="small text-muted"><i class="fas fa-hashtag me-1"></i> ${cita.matricula || 'N/A'}</div>
                </td>
                <td>
                    <div class="fw-bold text-dark" style="font-size: 0.95rem;">${cita.motivo}</div>
                    ${notaCancelacionTabla}
                    <div class="small text-muted fst-italic mt-1" style="cursor: pointer; text-decoration: underline;" data-bs-toggle="modal" data-bs-target="#modalDiag${cita.idCita}">
                        <i class="fas fa-file-medical-alt text-info me-1"></i> Ver Detalles
                    </div>
                </td>
                <td>${badgeEstado}</td>
            </tr>
        `;
        tbody.innerHTML += fila;

        // Construir modal de diagnóstico
        modales.innerHTML += `
            <div class="modal fade" id="modalDiag${cita.idCita}" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content border-0 rounded-4 shadow-lg">
                        <div class="modal-header bg-light border-0">
                            <h5 class="modal-title fw-bold text-dark"><i class="fas fa-notes-medical text-info me-2"></i> Detalles de la Consulta</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-4">
                            <h6 class="fw-bold text-primary mb-1">${cita.nombrePaciente}</h6>
                            <p class="small text-muted border-bottom pb-3 mb-3">${cita.fechaFormateada} a las ${cita.horaFormateada}</p>
                            
                            <h6 class="fw-bold small text-secondary">Motivo inicial:</h6>
                            <div class="bg-light p-3 rounded-3 mb-3 text-dark border-start border-4 border-warning">
                                ${cita.motivo} <br>
                                <span class="small text-muted fst-italic">${cita.observaciones ? `Notas: "${cita.observaciones}"` : ''}</span>
                            </div>

                            ${notaCancelacionModal}

                            <h6 class="fw-bold small text-secondary">Diagnóstico Médico / Indicaciones:</h6>
                            <div class="bg-info bg-opacity-10 p-3 rounded-3 text-dark border-start border-4 border-info" style="white-space: pre-wrap;">${cita.diagnostico || 'No se registraron indicaciones médicas o diagnóstico para esta consulta.'}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
}

function activarListenersFiltros() {
    document.getElementById('filtro-texto').addEventListener('input', filtrarCitas);
    const filtrosSecundarios = document.querySelectorAll('#filtro-fecha-desde, #filtro-fecha-hasta, #filtro-estado');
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
    const estado = document.getElementById('filtro-estado').value.toLowerCase();

    const citasFiltradas = todasLasCitasGlobal.filter(cita => {
        const cumpleTexto = !textoBuscado || 
            (cita.nombrePaciente && cita.nombrePaciente.toLowerCase().includes(textoBuscado)) ||
            (cita.matricula && cita.matricula.toLowerCase().includes(textoBuscado)) ||
            (cita.motivo && cita.motivo.toLowerCase().includes(textoBuscado)) ||
            (cita.diagnostico && cita.diagnostico.toLowerCase().includes(textoBuscado));

        const fechaBD_limpia = cita.fecha.split('T')[0]; 
        const cumpleDesde = !fechaDesde || fechaBD_limpia >= fechaDesde;
        const cumpleHasta = !fechaHasta || fechaBD_limpia <= fechaHasta;
        
        const cumpleEstado = !estado || (cita.estado && cita.estado.toLowerCase() === estado);

        return cumpleTexto && cumpleDesde && cumpleHasta && cumpleEstado;
    });

    redibujarTabla(citasFiltradas);
}