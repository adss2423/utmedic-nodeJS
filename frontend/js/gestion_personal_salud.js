// Variable global para almacenar el personal descargado
let personalGlobal = [];

document.addEventListener('DOMContentLoaded', () => {
    // ¡NUEVO!: RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    cargarPersonalOriginal();
    activarListenersFiltros();

    // FUNCION PARA CREAR PERSONAL
    document.getElementById('form-crear').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const data = {
            nombre: document.getElementById('c-nombre').value,
            profesion: document.getElementById('c-profesion').value,
            matricula: document.getElementById('c-matricula').value,
            usuario: document.getElementById('c-usuario').value,
            password: document.getElementById('c-password').value,
            correo: document.getElementById('c-correo').value,
            rol: document.getElementById('c-rol').value,
            turno: document.getElementById('c-turno').value,
            estado: document.getElementById('c-estado').value
        };

        try {
            // ¡NUEVO!: ENVIAMOS EL TOKEN AL CREAR PERSONAL
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/gestion_personal', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': tokenGuardar
                },
                body: JSON.stringify(data)
            });

            const resultado = await respuesta.json();
            mostrarAlerta(resultado.mensaje, respuesta.ok ? 'success' : 'danger');

            if (respuesta.ok) {
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalCrear'));
                modal.hide();
                document.getElementById('form-crear').reset();
                cargarPersonalOriginal(); 
            }
        } catch (error) {
            console.error(error);
        }
    });
});

// ==========================================
// FUNCIÓN 1: CARGAR DATOS DESDE LA API
// ==========================================
async function cargarPersonalOriginal() {
    const tbody = document.getElementById('tabla-personal');
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4"><i class="fas fa-spinner fa-spin fs-4 mb-2"></i><br>Cargando datos...</td></tr>`;
    
    try {
        // ¡NUEVO!: ENVIAMOS EL TOKEN AL PEDIR LA LISTA
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/gestion_personal', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuarioAdmin;
        
        // Guardamos los datos en la variable global
        personalGlobal = datos.usuarios;

        // Leemos si viene una búsqueda desde la pantalla de Inicio
        const urlParams = new URLSearchParams(window.location.search);
        const busquedaGlobal = urlParams.get('buscar');
        
        if (busquedaGlobal) {
            document.getElementById('filtro-texto').value = busquedaGlobal;
        }

        // Dibujamos la tabla aplicando los filtros (si los hay)
        filtrarPersonal();

    } catch (error) {
        console.error("Error al cargar", error);
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">Error al cargar los datos.</td></tr>`;
    }
}

// ==========================================
// FUNCIÓN 2: FILTRADO EN TIEMPO REAL
// ==========================================
function activarListenersFiltros() {
    document.getElementById('filtro-texto').addEventListener('input', filtrarPersonal);
    document.getElementById('filtro-rol').addEventListener('change', filtrarPersonal);
    
    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        document.getElementById('filtro-texto').value = '';
        document.getElementById('filtro-rol').value = 'todos';
        redibujarTabla(personalGlobal);
    });
}

function filtrarPersonal() {
    const texto = document.getElementById('filtro-texto').value.toLowerCase();
    const rolFiltro = document.getElementById('filtro-rol').value.toLowerCase();

    const personalFiltrado = personalGlobal.filter(u => {
        // 1. Filtro por texto
        const cumpleTexto = !texto || 
            (u.nombre && u.nombre.toLowerCase().includes(texto)) ||
            (u.matricula && u.matricula.toLowerCase().includes(texto)) ||
            (u.login && u.login.toLowerCase().includes(texto)) ||
            (u.correo && u.correo.toLowerCase().includes(texto));

        // 2. Filtro por rol
        const rolLimpio = (u.rol || '').trim().toLowerCase();
        let cumpleRol = true;
        if (rolFiltro !== 'todos') {
            if (rolFiltro === 'admin') {
                cumpleRol = (rolLimpio === 'admin');
            } else {
                cumpleRol = (rolLimpio === rolFiltro);
            }
        }

        return cumpleTexto && cumpleRol;
    });

    redibujarTabla(personalFiltrado);
}

// ==========================================
// FUNCIÓN 3: DIBUJAR LA TABLA Y LOS MODALES
// ==========================================
function redibujarTabla(usuarios) {
    const tbody = document.getElementById('tabla-personal');
    const contenedorModales = document.getElementById('contenedor-modales');

    tbody.innerHTML = '';
    contenedorModales.innerHTML = '';

    if (usuarios.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-5 text-muted"><i class="fas fa-search-minus fs-2 mb-3 d-block opacity-50"></i> No se encontraron registros que coincidan con la búsqueda.</td></tr>`;
        return;
    }

    usuarios.forEach(u => {
        const estadoHtml = u.estado === 'Inactivo' 
            ? `<span class="badge-estado bg-danger text-white px-3 py-1 rounded-pill small">Inactivo</span>` 
            : `<span class="badge-estado bg-success text-white px-3 py-1 rounded-pill small">Activo</span>`;

        const turnoLimpio = u.turno || 'Matutino';
        const turnoHtml = turnoLimpio === 'Vespertino'
            ? `<span class="badge bg-dark bg-opacity-10 text-dark border px-2 py-1 mt-1"><i class="fas fa-moon text-warning me-1"></i> Vespertino</span>`
            : `<span class="badge bg-warning bg-opacity-10 text-dark border border-warning px-2 py-1 mt-1"><i class="fas fa-sun text-warning me-1"></i> Matutino</span>`;

        let badgeClass = ''; let icono = 'fa-user-md'; let estiloInline = ''; 
        const rolLimpio = (u.rol || '').trim().toLowerCase();
        let textoRol = u.rol ? u.rol.toUpperCase() : 'PSICOLOGO';

        if(rolLimpio === 'medico') { badgeClass = 'rol-medico'; icono = 'fa-stethoscope'; }
        else if(rolLimpio === 'psicologo' || rolLimpio === 'psicólogo' || rolLimpio === '') { 
            badgeClass = 'rol-psicologo'; icono = 'fa-brain'; 
            estiloInline = 'background-color: #f3e8ff !important; color: #9333ea !important; padding: 6px 14px; border-radius: 50rem; font-weight: 700; font-size: 0.75rem; display: inline-block;';
            textoRol = 'PSICOLOGO';
        }
        else if(rolLimpio === 'nutriologo' || rolLimpio === 'nutriólogo') { badgeClass = 'rol-nutriologo'; icono = 'fa-apple-alt'; }
        else if(rolLimpio === 'admin') { badgeClass = 'rol-admin'; icono = 'fa-shield-alt'; }

        const nombreReal = u.nombre && u.nombre !== 'Sin nombre' ? u.nombre : `<span class="text-danger fst-italic">Sin nombre</span>`;
        const profesionReal = u.profesion || 'No asignada';
        
        tbody.innerHTML += `
            <tr>
                <td>
                    <div class="fw-bold text-dark">${u.matricula}</div>
                    <div class="small text-muted"><i class="fas fa-key me-1"></i> ${u.login}</div>
                </td>
                <td>
                    <div class="fw-bold text-primary">${nombreReal}</div>
                    <div class="small text-muted">${profesionReal}</div>
                </td>
                <td><div class="text-muted small"><i class="fas fa-envelope me-1"></i>${u.correo || 'N/A'}</div></td>
                <td class="text-center">${estadoHtml}</td>
                <td>
                    <span class="badge-rol ${badgeClass} d-block mb-1" style="${estiloInline}">
                        <i class="fas ${icono} me-1"></i> ${textoRol}
                    </span>
                    ${turnoHtml}
                </td>
                <td class="text-center">
                    <button class="btn btn-accion btn-editar me-1 border-0" data-bs-toggle="modal" data-bs-target="#modalEditar${u.idUsuario}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-accion btn-eliminar border-0" onclick="eliminarPersonal(${u.idUsuario})">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            </tr>
        `;

        // MODAL DE EDICIÓN
        contenedorModales.innerHTML += `
            <div class="modal fade" id="modalEditar${u.idUsuario}" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered modal-lg">
                    <div class="modal-content border-0 rounded-4 shadow-lg">
                        <div class="modal-header bg-light border-0">
                            <h5 class="modal-title fw-bold"><i class="fas fa-user-edit text-secondary me-2"></i> Editar Perfil de ${nombreReal}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-4">
                            <form onsubmit="editarPersonal(event, ${u.idUsuario})">
                                <div class="row g-3">
                                    <h6 class="text-primary fw-bold mb-0 border-bottom pb-2">1. Datos de Perfil</h6>
                                    <div class="col-md-6 mb-2">
                                        <label class="form-label fw-bold small text-muted">Nombre Completo</label>
                                        <input type="text" class="form-control" id="e-nom-${u.idUsuario}" value="${u.nombre || ''}" required>
                                    </div>
                                    <div class="col-md-6 mb-2">
                                        <label class="form-label fw-bold small text-muted">Profesión (Título)</label>
                                        <input type="text" class="form-control" id="e-pro-${u.idUsuario}" value="${u.profesion || ''}" required>
                                    </div>

                                    <h6 class="text-primary fw-bold mb-0 mt-4 border-bottom pb-2">2. Datos de Acceso</h6>
                                    <div class="col-md-4 mb-2">
                                        <label class="form-label fw-bold small text-muted">Matrícula o Clave</label>
                                        <input type="text" class="form-control" id="e-mat-${u.idUsuario}" value="${u.matricula}" required>
                                    </div>
                                    <div class="col-md-4 mb-2">
                                        <label class="form-label fw-bold small text-muted">Usuario (Login)</label>
                                        <input type="text" class="form-control" id="e-usr-${u.idUsuario}" value="${u.login}" required>
                                    </div>
                                    <div class="col-md-4 mb-2">
                                        <label class="form-label fw-bold small text-muted">Contraseña</label>
                                        <input type="text" class="form-control" id="e-pass-${u.idUsuario}" value="${u.password}" required>
                                    </div>
                                    <div class="col-md-12 mb-2">
                                        <label class="form-label fw-bold small text-muted">Correo Institucional</label>
                                        <input type="email" class="form-control" id="e-cor-${u.idUsuario}" value="${u.correo || ''}">
                                    </div>
                                    <div class="col-md-4 mb-4">
                                        <label class="form-label fw-bold small text-muted">Rol en el Sistema</label>
                                        <select class="form-select" id="e-rol-${u.idUsuario}" required>
                                            <option value="medico" ${u.rol === 'medico' ? 'selected' : ''}>Médico</option>
                                            <option value="psicologo" ${(u.rol === 'psicologo' || rolLimpio === '') ? 'selected' : ''}>Psicólogo</option>
                                            <option value="nutriologo" ${u.rol === 'nutriologo' ? 'selected' : ''}>Nutriólogo</option>
                                            <option value="ADMIN" ${u.rol === 'ADMIN' ? 'selected' : ''}>Administrador Maestro</option>
                                        </select>
                                    </div>
                                    <div class="col-md-4 mb-4">
                                        <label class="form-label fw-bold small text-muted">Turno</label>
                                        <select class="form-select" id="e-tur-${u.idUsuario}" required>
                                            <option value="Matutino" ${turnoLimpio === 'Matutino' ? 'selected' : ''}>Matutino</option>
                                            <option value="Vespertino" ${turnoLimpio === 'Vespertino' ? 'selected' : ''}>Vespertino</option>
                                        </select>
                                    </div>
                                    <div class="col-md-4 mb-4">
                                        <label class="form-label fw-bold small text-muted">Estado</label>
                                        <select class="form-select" id="e-est-${u.idUsuario}" required>
                                            <option value="Activo" ${u.estado === 'Activo' || !u.estado ? 'selected' : ''}>Activo</option>
                                            <option value="Inactivo" ${u.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" class="btn btn-nuevo w-100 mt-2">Guardar Cambios</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
}

// ==========================================
// MÉTODOS HTTP (PUT y DELETE)
// ==========================================
async function editarPersonal(e, idUsuario) {
    e.preventDefault();

    const data = {
        idUsuario: idUsuario,
        nombre: document.getElementById(`e-nom-${idUsuario}`).value,
        profesion: document.getElementById(`e-pro-${idUsuario}`).value,
        matricula: document.getElementById(`e-mat-${idUsuario}`).value,
        usuario: document.getElementById(`e-usr-${idUsuario}`).value,
        password: document.getElementById(`e-pass-${idUsuario}`).value,
        correo: document.getElementById(`e-cor-${idUsuario}`).value,
        rol: document.getElementById(`e-rol-${idUsuario}`).value,
        turno: document.getElementById(`e-tur-${idUsuario}`).value,
        estado: document.getElementById(`e-est-${idUsuario}`).value
    };

    try {
        // ¡NUEVO!: ENVIAMOS EL TOKEN AL EDITAR
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/gestion_personal', {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': token
            },
            body: JSON.stringify(data)
        });

        const resultado = await respuesta.json();
        mostrarAlerta(resultado.mensaje, respuesta.ok ? 'success' : 'danger');

        if (respuesta.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById(`modalEditar${idUsuario}`));
            modal.hide();
            cargarPersonalOriginal();
        }
    } catch (error) {
        console.error(error);
    }
}

async function eliminarPersonal(idUsuario) {
    if(!confirm('¿Eliminar definitivamente a este integrante del personal? Todas sus citas asociadas serán borradas.')) return;

    try {
        // ENVIAMOS EL TOKEN AL ELIMINAR
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch(`/api/gestion_personal/${idUsuario}`, { 
            method: 'DELETE',
            headers: { 'Authorization': token }
        });
        const resultado = await respuesta.json();
        
        mostrarAlerta(resultado.mensaje, respuesta.ok ? 'success' : 'danger');
        if(respuesta.ok) cargarPersonalOriginal();

    } catch (error) {
        console.error(error);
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