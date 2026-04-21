// Variable global para almacenar a todos los pacientes descargados
let pacientesGlobal = [];

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    cargarPacientesOriginales();
    activarListenersFiltros();
});

// ==========================================
// FUNCIÓN 1: CARGAR DATOS DESDE LA API
// ==========================================
async function cargarPacientesOriginales() {
    const contenedorGrid = document.getElementById('contenedor-pacientes');
    contenedorGrid.innerHTML = `<div class="col-12 text-center text-muted py-5"><i class="fas fa-spinner fa-spin fs-1 mb-3"></i><br>Cargando pacientes...</div>`;
    
    try {
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/atender_cita', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuario;
        document.getElementById('topbar-rol').innerText = datos.rol.charAt(0).toUpperCase() + datos.rol.slice(1);

        const sidebarNav = document.getElementById('sidebar-nav');
        sidebarNav.innerHTML = `
            <a href="/menu_principal.html" class="sidebar-link"><i class="fas fa-home"></i> Inicio</a>
            <a href="/atender_cita.html" class="sidebar-link active"><i class="fas fa-stethoscope"></i> Atender Citas</a>
            <a href="/historial_citas_medico.html" class="sidebar-link"><i class="fas fa-history"></i> Historial Consultas</a>
            <a href="/concentrado_citas.html" class="sidebar-link"><i class="fas fa-chart-bar"></i> Reportes</a>
            <a href="/informativo.html" class="sidebar-link"><i class="fas fa-heartbeat"></i> Salud Pública</a>
            
        `;
        if(datos.rol === 'ADMIN') {
            sidebarNav.innerHTML += `<a href="/gestion_usuarios.html" class="sidebar-link"><i class="fas fa-users-cog"></i> Usuarios</a>`;
        }

        if(datos.errorPerfil) {
            contenedorGrid.innerHTML = `<div class='col-12 text-center m-5'>${datos.mensaje} <br><br> <a href='/perfil_medico.html' class="btn btn-primary mt-3 rounded-pill fw-bold">Ir a Mi Perfil</a></div>`;
            return;
        }

        pacientesGlobal = datos.pacientes;

        const urlParams = new URLSearchParams(window.location.search);
        const busquedaGlobal = urlParams.get('buscar');
        
        if (busquedaGlobal) {
            document.getElementById('filtro-texto').value = busquedaGlobal;
            document.getElementById('filtro-fecha-rapida').value = 'todos';
        }

        filtrarPacientes();

    } catch (error) {
        console.error("Error al cargar pacientes", error);
        contenedorGrid.innerHTML = `<div class="col-12 text-center text-danger m-5">Error al cargar citas. Por favor reintenta.</div>`;
    }
}

// ==========================================
// FUNCIÓN 2: DIBUJAR TARJETAS Y MODALES
// ==========================================
function redibujarGrid(arrayPacientes) {
    const contenedorGrid = document.getElementById('contenedor-pacientes');
    const contenedorModalesExp = document.getElementById('contenedor-modales');
    const contenedorModalesAtn = document.getElementById('contenedor-modales-atencion');

    contenedorGrid.innerHTML = '';
    contenedorModalesExp.innerHTML = '';
    contenedorModalesAtn.innerHTML = '';

    if (arrayPacientes.length === 0) {
        contenedorGrid.innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="empty-state bg-white p-5 rounded-4 shadow-sm border">
                    <i class="fas fa-mug-hot fs-1 text-muted mb-4 opacity-50"></i>
                    <h4 class="fw-bold text-dark">No se encontraron pacientes</h4>
                    <p class="text-muted small">No hay citas programadas que coincidan con tu búsqueda o fecha.</p>
                </div>
            </div>
        `;
        return;
    }

    let htmlGrid = '';
    let htmlModalesExp = '';
    let htmlModalesAtn = '';

    arrayPacientes.forEach(p => {
        const rutaFoto = p.foto ? p.foto.replace('public/', '') : 'img/default_avatar.png';
        htmlGrid += generarHTMLTarjeta(p, rutaFoto);
        htmlModalesExp += generarHTMLModalExpediente(p, rutaFoto);
        htmlModalesAtn += generarHTMLModalAtencion(p, rutaFoto);
    });

    contenedorGrid.innerHTML = htmlGrid;
    contenedorModalesExp.innerHTML = htmlModalesExp;
    contenedorModalesAtn.innerHTML = htmlModalesAtn;
}

// ==========================================
// FUNCIÓN 3: SISTEMA DE FILTRADO (BUSCADOR ACTUALIZADO)
// ==========================================
function activarListenersFiltros() {
    document.getElementById('filtro-texto').addEventListener('input', filtrarPacientes);
    
    document.getElementById('filtro-fecha-rapida').addEventListener('change', (e) => {
        const inputEspecifico = document.getElementById('filtro-fecha-especifica');
        if (e.target.value === 'especifica') {
            inputEspecifico.classList.remove('d-none');
            
            // Formato Día-Mes-Año
            flatpickr("#filtro-fecha-especifica", {
                locale: "es",
                dateFormat: "d-m-Y", 
                onChange: function() {
                    filtrarPacientes();
                }
            }).open();
        } else {
            inputEspecifico.classList.add('d-none');
            inputEspecifico.value = ''; 
            filtrarPacientes();
        }
    });

    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        document.getElementById('filtro-texto').value = '';
        document.getElementById('filtro-fecha-rapida').value = 'todos';
        document.getElementById('filtro-fecha-especifica').classList.add('d-none');
        document.getElementById('filtro-fecha-especifica').value = '';
        redibujarGrid(pacientesGlobal);
    });
}

function filtrarPacientes() {
    const textoBuscado = document.getElementById('filtro-texto').value.toLowerCase();
    const opcionFecha = document.getElementById('filtro-fecha-rapida').value;
    const fechaEspecifica = document.getElementById('filtro-fecha-especifica').value; // Ej: "16-04-2026"

    // ¡AQUÍ VOLTEAMOS LA FECHA! Para que la base de datos la entienda (YYYY-MM-DD)
    let fechaEspecificaBD = '';
    if (fechaEspecifica) {
        const partes = fechaEspecifica.split('-');
        if (partes.length === 3) {
            fechaEspecificaBD = `${partes[2]}-${partes[1]}-${partes[0]}`; // Queda "2026-04-16"
        }
    }

    const hoy = new Date();
    hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset()); 
    const strHoy = hoy.toISOString().split('T')[0];

    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    manana.setMinutes(manana.getMinutes() - manana.getTimezoneOffset());
    const strManana = manana.toISOString().split('T')[0];

    const pacientesFiltrados = pacientesGlobal.filter(p => {
        const cumpleTexto = !textoBuscado || 
            (p.nombreCompleto && p.nombreCompleto.toLowerCase().includes(textoBuscado)) ||
            (p.matricula && p.matricula.toLowerCase().includes(textoBuscado)) ||
            (p.motivo && p.motivo.toLowerCase().includes(textoBuscado));

        let cumpleFecha = true;
        const fechaCitaBD = p.fecha.split('T')[0]; 

        if (opcionFecha === 'hoy') {
            cumpleFecha = (fechaCitaBD === strHoy);
        } else if (opcionFecha === 'manana') {
            cumpleFecha = (fechaCitaBD === strManana);
        } else if (opcionFecha === 'especifica') {
            // Comparamos contra la fecha ya "volteada"
            cumpleFecha = !fechaEspecificaBD || (fechaCitaBD === fechaEspecificaBD);
        }

        return cumpleTexto && cumpleFecha;
    });

    redibujarGrid(pacientesFiltrados);
}

// ==========================================
// MÉTODOS ORIGINALES (HTML de Tarjetas y Modales)
// ==========================================
function generarHTMLTarjeta(p, rutaFoto) {
    return `
        <div class="col-md-6 col-xl-4">
            <div class="patient-card card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
                <div class="card-header border-0 bg-info-subtle p-3 d-flex align-items-center">
                    <i class="fas fa-stethoscope text-info fs-4 me-3"></i>
                    <h6 class="card-title fw-bold mb-0 text-dark text-truncate" title="Consulta ${p.motivo}">Consulta ${p.motivo}</h6>
                    <span class="badge rounded-pill bg-white text-info border fw-bold ms-auto small">Programada</span>
                </div>

                <div class="card-body p-4 d-flex flex-column">
                    <div class="d-flex align-items-center mb-4">
                        <img src="/${rutaFoto}" alt="Foto Paciente" class="rounded-circle border border-2 border-light shadow-sm me-3" style="width: 70px; height: 70px; object-fit: cover;">
                        <div>
                            <h5 class="fw-bold mb-1 text-dark">${p.nombreCompleto}</h5>
                            <div class="text-muted small"><i class="fas fa-hashtag me-1"></i> ${p.matricula || 'N/A'}</div>
                        </div>
                    </div>

                    <div class="row g-2 mb-3">
                        <div class="col-6">
                            <div class="bg-light p-2 rounded-3 text-center h-100">
                                <div class="small text-muted fw-medium mb-1"><i class="fas fa-calendar-day me-1"></i> Fecha</div>
                                <div class="fw-bold text-dark" style="font-size: 0.95rem;">${p.fechaFormateada.substring(0,5)}</div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="bg-light p-2 rounded-3 text-center h-100">
                                <div class="small text-muted fw-medium mb-1"><i class="fas fa-clock me-1"></i> Hora</div>
                                <div class="fw-bold text-dark" style="font-size: 0.95rem;">${p.horaFormateada}</div>
                            </div>
                        </div>
                        <div class="col-6">
                             <button type="button" class="btn btn-outline-info btn-sm rounded-pill fw-bold w-100" data-bs-toggle="modal" data-bs-target="#modalExpediente${p.idCita}">
                                <i class="fas fa-folder-open me-1"></i> Expediente
                            </button>
                        </div>
                        <div class="col-6">
                            ${p.observaciones ? 
                                `<span class="badge w-100 py-1 text-warning bg-warning-subtle text-truncate" title="${p.observaciones}">
                                    <i class="fas fa-exclamation-triangle me-1"></i> Notas
                                </span>` : 
                                `<span class="badge w-100 py-1 text-muted bg-light">Sin notas</span>`
                            }
                        </div>
                    </div>
                    
                    ${p.observaciones ? `<p class="small text-muted mt-2 ps-3 border-start border-2 border-warning fst-italic text-truncate-2">"${p.observaciones}"</p>` : ''}

                    <div class="mt-auto d-flex gap-2">
                        <button type="button" class="btn btn-success rounded-pill px-4 fw-bold flex-grow-1" style="background-color: #10b981; border:none;" data-bs-toggle="modal" data-bs-target="#modalAtencion${p.idCita}">
                            <i class="fas fa-stethoscope me-2"></i> Atender
                        </button>
                        <button type="button" class="btn btn-outline-danger rounded-pill" title="Cancelar Cita" onclick="cancelarCitaMedico(${p.idCita})">
                             <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function generarHTMLModalAtencion(p, rutaFoto) {
    return `
        <div class="modal fade" id="modalAtencion${p.idCita}" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content border-0 rounded-4 shadow-lg">
                    <div class="modal-header border-0 bg-info rounded-top-4 p-4 text-white">
                        <h4 class="modal-title fw-bold">
                            <i class="fas fa-stethoscope me-3"></i> Finalizar Consulta Médica
                        </h4>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body p-4 p-md-5">
                        <div class="row g-4 g-md-5">
                            <div class="col-md-5">
                                <div class="text-center bg-light p-4 rounded-4 h-100">
                                    <img src="/${rutaFoto}" alt="Foto Paciente" class="rounded-circle border border-3 border-info shadow-sm mb-3" style="width: 100px; height: 100px; object-fit: cover;">
                                    <h5 class="fw-bold text-dark mb-0">${p.nombreCompleto}</h5>
                                    <div class="small text-muted mt-1 fw-bold"><i class="fas fa-notes-medical me-1 text-info"></i> ${p.motivo}</div>
                                    
                                    <div class="row g-2 text-start mt-4 pt-4 border-top">
                                        <div class="col-6">
                                            <div class="small text-muted fw-bold">Fecha</div>
                                            <div class="text-dark fw-bold">${p.fechaFormateada}</div>
                                        </div>
                                        <div class="col-6">
                                            <div class="small text-muted fw-bold">Hora</div>
                                            <div class="text-dark fw-bold">${p.horaFormateada}</div>
                                        </div>
                                    </div>
                                    
                                    <button type="button" class="btn btn-outline-info btn-sm w-100 rounded-pill mt-4 fw-bold" data-bs-toggle="modal" data-bs-target="#modalExpediente${p.idCita}" onclick="ocultarModalAtencion(${p.idCita})">
                                        <i class="fas fa-folder-open me-1"></i> Ver Expediente Completo
                                    </button>
                                </div>
                            </div>
                            
                            <div class="col-md-7">
                                <form onsubmit="finalizarCita(event, ${p.idCita})">
                                    <div class="mb-4">
                                        <h6 class="fw-bold text-secondary mb-3"><i class="fas fa-file-medical me-2"></i> Registro de Consulta</h6>
                                        <textarea id="diag-${p.idCita}" class="form-control rounded-4 p-3 fs-6 bg-light border-0" rows="8" placeholder="Escribe aquí el diagnóstico, indicaciones médicas y la receta..." required></textarea>
                                    </div>
                                    <div class="d-flex justify-content-end gap-2">
                                        <button type="button" class="btn btn-secondary rounded-pill px-4 fw-bold" data-bs-dismiss="modal">Cancelar</button>
                                        <button type="submit" class="btn btn-success rounded-pill px-4 fw-bold" style="background-color: #10b981; border:none;">
                                            <i class="fas fa-check-circle me-2"></i> Finalizar y Guardar
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function ocultarModalAtencion(idCita) {
    const modalAtn = bootstrap.Modal.getInstance(document.getElementById(`modalAtencion${idCita}`));
    if (modalAtn) modalAtn.hide();
}

// CON LOS COLORES LATERALES (BORDER-START) EN TODAS LAS TARJETAS
function generarHTMLModalExpediente(p, rutaFoto) {
    let imcHTML = '<div class="text-dark fw-bold">Faltan datos</div>';
    if (p.peso && p.estatura) {
        const imc = (parseFloat(p.peso) / (parseFloat(p.estatura) * parseFloat(p.estatura))).toFixed(2);
        let colorImc = "#10b981"; 
        let descImc = "Normal";
        
        if (imc < 18.5) { colorImc = "#3b82f6"; descImc = "Bajo peso"; } 
        else if (imc >= 25 && imc < 30) { colorImc = "#f59e0b"; descImc = "Sobrepeso"; } 
        else if (imc >= 30) { colorImc = "#ef4444"; descImc = "Obesidad"; } 

        imcHTML = `<div class="fw-bold fs-6" style="color: ${colorImc};">${imc} <br><span class="small fw-medium">(${descImc})</span></div>`;
    }

    return `
        <div class="modal fade" id="modalExpediente${p.idCita}" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content border-0 rounded-4 shadow-lg overflow-hidden">
                    <div class="modal-header border-0 bg-info rounded-top-4 p-4 text-white">
                        <h5 class="modal-title fw-bold"><i class="fas fa-folder-open text-white me-2"></i> Expediente Clínico</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body p-4 p-md-5">
                        <div class="text-center mb-4">
                            <img src="/${rutaFoto}" alt="Foto" class="rounded-circle border border-4 border-info shadow-sm mb-3" style="width: 90px; height: 90px; object-fit: cover;">
                            <h5 class="fw-bold text-dark mb-1">${p.nombreCompleto}</h5>
                            <div class="small text-muted mt-1 fw-bold"><i class="fas fa-hashtag me-1"></i> ${p.matricula || 'N/A'}</div>
                            <div class="text-info small fw-bold mt-1 text-truncate">${p.carrera || 'Carrera no registrada'}</div>
                        </div>
                        <div class="row g-3">
                            <div class="col-4">
                                <div class="bg-light p-3 rounded-3 text-center h-100 border-start border-4 border-success">
                                    <div class="small text-muted fw-bold mb-1">Peso</div>
                                    <div class="text-dark fw-bold fs-6">${p.peso ? p.peso + ' kg' : '--'}</div>
                                </div>
                            </div>
                            <div class="col-4">
                                <div class="bg-light p-3 rounded-3 text-center h-100 border-start border-4 border-primary">
                                    <div class="small text-muted fw-bold mb-1">Estatura</div>
                                    <div class="text-dark fw-bold fs-6">${p.estatura ? p.estatura + ' m' : '--'}</div>
                                </div>
                            </div>
                            <div class="col-4">
                                <div class="bg-light p-3 rounded-3 text-center h-100 border-start border-4 border-info">
                                    <div class="small text-muted fw-bold mb-1">IMC</div>
                                    ${imcHTML}
                                </div>
                            </div>

                            <div class="col-6">
                                <div class="bg-light p-3 rounded-3 h-100 border-start border-4 border-secondary">
                                    <div class="small text-secondary fw-bold"><i class="fas fa-mobile-alt me-1"></i> Teléfono</div>
                                    <div class="text-dark fw-bold">${p.telefono || 'No registrado'}</div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="bg-light p-3 rounded-3 h-100 border-start border-4 border-danger">
                                    <div class="small text-danger fw-bold"><i class="fas fa-phone-alt me-1"></i> Emergencia</div>
                                    <div class="text-dark fw-bold">${p.contactoEmergencia || 'No registrado'}</div>
                                </div>
                            </div>

                            <div class="col-12">
                                <div class="bg-light p-3 rounded-3 border-start border-4 border-warning h-100">
                                    <div class="small text-warning fw-bold"><i class="fas fa-exclamation-triangle me-1"></i> Alergias</div>
                                    <div class="text-dark">${p.alergias || 'Ninguna registrada'}</div>
                                </div>
                            </div>
                            <div class="col-12">
                                <div class="bg-light p-3 rounded-3 border-start border-4 border-primary h-100">
                                    <div class="small text-primary fw-bold"><i class="fas fa-pills me-1"></i> Padecimientos Crónicos</div>
                                    <div class="text-dark">${p.padecimientos || 'Ninguno registrado'}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer border-0 p-4 bg-light rounded-bottom-4 justify-content-center gap-2">
                        <button type="button" class="btn btn-secondary fw-bold rounded-pill px-4" data-bs-dismiss="modal">Cerrar Expediente</button>
                        <button type="button" class="btn btn-info fw-bold rounded-pill px-4 text-white" data-bs-toggle="modal" data-bs-target="#modalAtencion${p.idCita}">
                            <i class="fas fa-stethoscope me-1"></i> Finalizar Consulta
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// FUNCIONES DE API (Finalizar y Cancelar)
// ==========================================
async function finalizarCita(e, idCita) {
    e.preventDefault();
    const diagnostico = document.getElementById(`diag-${idCita}`).value;

    try {
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/atender_cita', {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify({ idCita, diagnostico })
        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {
            const modalAtn = bootstrap.Modal.getInstance(document.getElementById(`modalAtencion${idCita}`));
            if (modalAtn) modalAtn.hide();

            document.getElementById('alerta-mensaje').innerHTML = `
                <div class="alert alert-success alert-dismissible fade show border-0 shadow-lg p-4 rounded-3" role="alert" style="background-color: #10b981; color: white;">
                    <i class="fas fa-check-circle me-3 fs-3"></i> 
                    <div class="d-inline-block align-middle">
                        <h6 class="fw-bold mb-0">${resultado.mensaje}</h6>
                        <p class="small mb-0">La cita ha sido marcada como 'Atendida'.</p>
                    </div>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            window.scrollTo(0, 0);
            
            cargarPacientesOriginales(); 
        } else {
            alert(resultado.mensaje);
        }
    } catch (error) {
        console.error("Error al finalizar cita", error);
    }
}

async function cancelarCitaMedico(idCita) {
    if(!confirm('¿Seguro que deseas cancelar esta cita? Esta acción marcará la cita como "Cancelada".')) return;
    
    try {
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch(`/api/cancelar_cita/${idCita}`, { 
            method: 'PUT',
            headers: { 'Authorization': token }
        });
        
        if(respuesta.ok) {
            cargarPacientesOriginales(); 
        } else {
            alert("Error al intentar cancelar la cita.");
        }
    } catch(err) {
        console.error(err);
    }
}