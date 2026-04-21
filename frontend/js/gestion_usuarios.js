// Variable global para almacenar los pacientes descargados
let pacientesGlobal = [];

document.addEventListener('DOMContentLoaded', () => {
    // ¡NUEVO!: RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    cargarPacientesOriginal();
    activarListenersFiltros();

    // CREAR NUEVO PACIENTE
    document.getElementById('form-crear').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const data = {
            matricula: document.getElementById('c-matricula').value,
            usuario: document.getElementById('c-usuario').value,
            password: document.getElementById('c-password').value,
            correo: document.getElementById('c-correo').value,
            carrera: document.getElementById('c-carrera').value
        };

        try {
            // ¡NUEVO!: ENVIAMOS EL TOKEN AL CREAR UN PACIENTE
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/gestion_usuarios', {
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
                cargarPacientesOriginal(); 
            }
        } catch (error) {
            console.error(error);
        }
    });
});

// ==========================================
// FUNCIÓN 1: CARGAR DATOS DESDE LA API
// ==========================================
async function cargarPacientesOriginal() {
    const tbody = document.getElementById('tabla-usuarios');
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4"><i class="fas fa-spinner fa-spin fs-4 mb-2"></i><br>Cargando datos...</td></tr>`;
    
    try {
        // ¡NUEVO!: ENVIAMOS EL TOKEN AL CARGAR LA TABLA
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/gestion_usuarios', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        document.getElementById('topbar-nombre').innerText = datos.usuarioAdmin;
        
        // Guardamos los datos en la variable global
        pacientesGlobal = datos.usuarios;

        // EXTRAER CARRERAS ÚNICAS Y LLENAR EL SELECT
        const selectCarrera = document.getElementById('filtro-carrera');
        selectCarrera.innerHTML = '<option value="">Todas las carreras</option>';
        
        // Usamos un Set para obtener valores únicos ignorando mayúsculas/minúsculas
        const carrerasUnicas = new Set();
        pacientesGlobal.forEach(p => {
            if (p.carrera && p.carrera.trim() !== '') {
                carrerasUnicas.add(p.carrera.trim().toUpperCase());
            }
        });

        // Ordenamos alfabéticamente y creamos las opciones
        Array.from(carrerasUnicas).sort().forEach(carrera => {
            selectCarrera.innerHTML += `<option value="${carrera}">${carrera}</option>`;
        });

        // Leemos si viene una búsqueda desde la pantalla de Inicio
        const urlParams = new URLSearchParams(window.location.search);
        const busquedaGlobal = urlParams.get('buscar');
        
        if (busquedaGlobal) {
            document.getElementById('filtro-texto').value = busquedaGlobal;
        }

        // Dibujamos la tabla aplicando los filtros (si los hay)
        filtrarPacientes();

    } catch (error) {
        console.error("Error al cargar", error);
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-danger">Error al cargar los datos.</td></tr>`;
    }
}

// ==========================================
// FUNCIÓN 2: FILTRADO EN TIEMPO REAL
// ==========================================
function activarListenersFiltros() {
    // Escuchar el input de texto
    document.getElementById('filtro-texto').addEventListener('input', filtrarPacientes);
    
    // Escuchar el select de carrera
    document.getElementById('filtro-carrera').addEventListener('change', filtrarPacientes);
    
    // Escuchar el botón limpiar
    document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
        document.getElementById('filtro-texto').value = '';
        document.getElementById('filtro-carrera').value = '';
        redibujarTabla(pacientesGlobal);
    });
}

function filtrarPacientes() {
    const texto = document.getElementById('filtro-texto').value.toLowerCase();
    const carreraElegida = document.getElementById('filtro-carrera').value; 

    const pacientesFiltrados = pacientesGlobal.filter(u => {
        // 1. Condición de texto (busca en todos los campos)
        const coincideTexto = !texto || 
            (u.usuario && u.usuario.toLowerCase().includes(texto)) ||
            (u.matricula && u.matricula.toLowerCase().includes(texto)) ||
            (u.correo && u.correo.toLowerCase().includes(texto)) ||
            (u.carrera && u.carrera.toLowerCase().includes(texto));

        // 2. Condición de carrera (busca coincidencia exacta)
        const carreraDelPaciente = u.carrera ? u.carrera.trim().toUpperCase() : '';
        const coincideCarrera = !carreraElegida || carreraDelPaciente === carreraElegida;

        // Ambas condiciones deben cumplirse
        return coincideTexto && coincideCarrera;
    });

    redibujarTabla(pacientesFiltrados);
}

// ==========================================
// FUNCIÓN 3: DIBUJAR LA TABLA Y LOS MODALES
// ==========================================
function redibujarTabla(usuarios) {
    const tbody = document.getElementById('tabla-usuarios');
    const contenedorModales = document.getElementById('contenedor-modales');

    tbody.innerHTML = '';
    contenedorModales.innerHTML = '';

    if (usuarios.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-5 text-muted"><i class="fas fa-search-minus fs-2 mb-3 d-block opacity-50"></i> No se encontraron pacientes con esa búsqueda.</td></tr>`;
        return;
    }

    usuarios.forEach(u => {
        const correoDisplay = u.correo ? u.correo : '<span class="text-muted fst-italic">No registrado</span>';
        const carreraDisplay = u.carrera ? u.carrera : '<span class="text-muted fst-italic">No registrada</span>';
        
        tbody.innerHTML += `
            <tr>
                <td><div class="fw-bold text-dark"><i class="fas fa-id-card text-muted me-2"></i>${u.matricula}</div></td>
                <td><div class="fw-bold text-primary">${u.usuario}</div></td>
                <td>
                    <span class="badge bg-light text-secondary border px-2 py-1"><i class="fas fa-graduation-cap me-1"></i> ${carreraDisplay}</span>
                </td>
                <td><div class="small"><i class="fas fa-envelope text-muted me-1"></i> ${correoDisplay}</div></td>
                <td class="text-center">
                    <button class="btn btn-accion btn-editar me-1 border-0" data-bs-toggle="modal" data-bs-target="#modalEditar${u.idUsuario}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-accion btn-eliminar border-0" onclick="eliminarPaciente(${u.idUsuario})">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            </tr>
        `;

        // MODAL DE EDICIÓN
        contenedorModales.innerHTML += `
            <div class="modal fade" id="modalEditar${u.idUsuario}" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content border-0 rounded-4 shadow-lg">
                        <div class="modal-header bg-light border-0">
                            <h5 class="modal-title fw-bold"><i class="fas fa-user-edit text-secondary me-2"></i> Editar Paciente</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-4">
                            <form onsubmit="editarPaciente(event, ${u.idUsuario})">
                                <div class="row g-3">
                                    <div class="col-md-6 mb-2">
                                        <label class="form-label fw-bold small text-muted">Matrícula Universitaria</label>
                                        <input type="text" class="form-control" id="e-mat-${u.idUsuario}" value="${u.matricula}" required>
                                    </div>
                                    <div class="col-md-6 mb-2">
                                        <label class="form-label fw-bold small text-muted">Nombre de Usuario</label>
                                        <input type="text" class="form-control" id="e-usr-${u.idUsuario}" value="${u.usuario}" required>
                                    </div>
                                    <div class="col-md-12 mb-2">
                                        <label class="form-label fw-bold small text-muted">Contraseña</label>
                                        <input type="text" class="form-control" id="e-pass-${u.idUsuario}" value="${u.password}" required>
                                    </div>
                                    <div class="col-md-12 mb-2">
                                        <label class="form-label fw-bold small text-muted">Correo Institucional</label>
                                        <input type="email" class="form-control" id="e-cor-${u.idUsuario}" value="${u.correo || ''}">
                                    </div>
                                    <div class="col-md-12 mb-4">
                                        <label class="form-label fw-bold small text-muted">Carrera</label>
                                        <input type="text" class="form-control" id="e-car-${u.idUsuario}" value="${u.carrera || ''}">
                                    </div>
                                </div>
                                <button type="submit" class="btn btn-nuevo w-100">Guardar Cambios</button>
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
async function editarPaciente(e, idUsuario) {
    e.preventDefault();

    const data = {
        idUsuario: idUsuario,
        matricula: document.getElementById(`e-mat-${idUsuario}`).value,
        usuario: document.getElementById(`e-usr-${idUsuario}`).value,
        password: document.getElementById(`e-pass-${idUsuario}`).value,
        correo: document.getElementById(`e-cor-${idUsuario}`).value,
        carrera: document.getElementById(`e-car-${idUsuario}`).value
    };

    try {
        // ¡NUEVO!: ENVIAMOS EL TOKEN AL EDITAR UN PACIENTE
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/gestion_usuarios', {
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
            cargarPacientesOriginal();
        }
    } catch (error) {
        console.error(error);
    }
}

async function eliminarPaciente(idUsuario) {
    if(!confirm('¿Eliminar definitivamente a este paciente? Todo su expediente y citas asociadas serán borradas y no se pueden recuperar.')) return;

    try {
        // ENVIAMOS EL TOKEN AL ELIMINAR UN PACIENTE
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch(`/api/gestion_usuarios/${idUsuario}`, { 
            method: 'DELETE',
            headers: { 'Authorization': token }
        });
        const resultado = await respuesta.json();
        
        mostrarAlerta(resultado.mensaje, respuesta.ok ? 'success' : 'danger');
        if(respuesta.ok) cargarPacientesOriginal();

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