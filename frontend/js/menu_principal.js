document.addEventListener('DOMContentLoaded', async () => {
    
    // Contenedor global para los modales que se generan
    if (!document.getElementById('contenedor-modales-citas')) {
        const modalContainer = document.createElement('div');
        modalContainer.id = 'contenedor-modales-citas';
        document.body.appendChild(modalContainer);
    }

    // RECUPERAR EL TOKEN
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        // Si no hay token, lo mandamos al login directo
        window.location.href = '/index.html';
        return;
    }

    try {
        // ENVIAMOS EL TOKEN EN EL Header
        const respuesta = await fetch('/api/sesion-actual', {
            method: 'GET',
            headers: {
                'Authorization': token
            }
        });
        
        if (!respuesta.ok) {
            window.location.href = '/index.html';
            return;
        }

        const datosUsuario = await respuesta.json();
        construirDashboard(datosUsuario);

    } catch (error) {
        console.error("Error al cargar la sesión", error);
    }

    iniciarSliders();
    renderCalendar();
    cargarClima(); 
});

// Función central que dibuja la pantalla según el rol
function construirDashboard(usuario) {
    const rol = usuario.rol;
    const nombre = usuario.usuario; 

    document.getElementById('topbar-nombre').innerText = nombre;
    document.getElementById('saludo-nombre').innerText = `Buen día, ${nombre}`;
    document.getElementById('topbar-rol').innerText = rol.charAt(0).toUpperCase() + rol.slice(1);

    const navLateral = document.getElementById('sidebar-nav');
    const footerLateral = document.getElementById('sidebar-footer');
    const actionBtn = document.getElementById('welcome-action-btn');
    const contenidoDinamico = document.getElementById('contenido-dinamico-rol');
    
    // Elementos del buscador global
    const contenedorBuscador = document.getElementById('contenedor-buscador-global');
    const formBuscador = document.getElementById('form-buscador-global');
    const inputBuscador = document.getElementById('buscador-global');

    if (rol === 'paciente') {
        navLateral.innerHTML += `
            <a href="/agendar_cita.html" class="sidebar-link"><i class="fas fa-calendar-plus"></i> Nueva Cita</a>
            <a href="/historial_citas.html" class="sidebar-link"><i class="fas fa-clock"></i> Historial Citas</a>
            <a href="/informativo.html" class="sidebar-link"><i class="fas fa-heartbeat"></i> Salud Pública</a>
        `;
        footerLateral.insertAdjacentHTML('afterbegin', `<a href="/perfil.html" class="sidebar-link mb-2"><i class="fas fa-user-circle"></i> Perfil</a>`);
        actionBtn.innerHTML = `<a href="/agendar_cita.html" class="btn btn-secondary rounded-pill px-4 py-2 shadow-sm" style="background-color: #cbd5e1; border:none; color: #334155; font-weight: 600;">Agendar una Cita</a>`;
        
        // MOSTRAR BUSCADOR Y ACTIVAR REDIRECCIÓN (PACIENTE)
        if (contenedorBuscador) {
            contenedorBuscador.classList.remove('d-none');
            inputBuscador.placeholder = "Buscar doctor, motivo o estado...";
            formBuscador.addEventListener('submit', (e) => {
                e.preventDefault();
                const query = inputBuscador.value.trim();
                if(query) window.location.href = `/historial_citas.html?buscar=${encodeURIComponent(query)}`;
            });
        }

        // ESTRUCTURA DE 2x2 para Paciente
        contenidoDinamico.innerHTML = `
            <div class="widget appointments-widget h-100">
                <div class="text-center mb-4">
                    <span class="badge bg-light text-dark px-4 py-2 rounded-pill border">Próximas citas</span>
                </div>
                <div class="row g-3" id="contenedor-proximas-citas">
                    <div class="col-12 text-center text-muted small py-4">
                        <i class="fas fa-spinner fa-spin fs-4 mb-2"></i><br>Buscando citas...
                    </div>
                </div>
            </div>
        `;

        cargarProximasCitas();
    }
    else if (rol === 'medico' || rol === 'nutriologo' || rol === 'psicologo') {
        navLateral.innerHTML += `
            <a href="/atender_cita.html" class="sidebar-link"><i class="fas fa-stethoscope"></i> Atender Citas</a>
            <a href="/historial_citas_medico.html" class="sidebar-link"><i class="fas fa-history"></i> Historial Consultas</a>
            <a href="/concentrado_citas.html" class="sidebar-link"><i class="fas fa-chart-bar"></i> Reportes</a>
            <a href="/informativo.html" class="sidebar-link"><i class="fas fa-heartbeat"></i> Salud Pública</a>
            
        `;
        footerLateral.insertAdjacentHTML('afterbegin', `<a href="/perfil_medico.html" class="sidebar-link mb-2"><i class="fas fa-user-circle"></i> Perfil</a>`);
        actionBtn.innerHTML = `<a href="/atender_cita.html" class="btn btn-secondary rounded-pill px-4 py-2 shadow-sm" style="background-color: #cbd5e1; border:none; color: #334155; font-weight: 600;">Ver Pacientes en Espera</a>`;
        
        // MOSTRAR BUSCADOR Y ACTIVAR REDIRECCIÓN (MÉDICO)
        if (contenedorBuscador) {
            contenedorBuscador.classList.remove('d-none');
            inputBuscador.placeholder = "Buscar paciente por nombre, matrícula...";
            formBuscador.addEventListener('submit', (e) => {
                e.preventDefault();
                const query = inputBuscador.value.trim();
                if(query) window.location.href = `/atender_cita.html?buscar=${encodeURIComponent(query)}`;
            });
        }

        contenidoDinamico.innerHTML = `
            <div class="widget mt-4 shadow-sm" style="border-radius: 24px;">
                <div class="text-center mb-4">
                    <span class="badge bg-light text-dark border px-4 py-2 rounded-pill shadow-sm fs-6">
                        Próximos pacientes por atender
                    </span>
                </div>
                <div class="row g-3" id="contenedor-proximas-citas-medico">
                    <div class="col-12 text-center text-muted small py-4">
                        <i class="fas fa-spinner fa-spin fs-4 mb-2"></i><br>Buscando pacientes...
                    </div>
                </div>
            </div>
        `;

        cargarProximasCitasMedico();
    }
    else if (rol === 'ADMIN') {
        // MENÚ LATERAL DEL ADMIN 
        navLateral.innerHTML += `
             <a href="/admin_dashboard.html" class="sidebar-link"><i class="fas fa-chart-pie"></i> Dashboard</a>
             <a href="/gestion_usuarios.html" class="sidebar-link"><i class="fas fa-users"></i> Pacientes</a>
             <a href="/gestion_personal_salud.html" class="sidebar-link"><i class="fas fa-user-md"></i> Personal de Salud</a>
             <a href="/admin_servidor.html" class="sidebar-link"><i class="fas fa-server"></i> Servidor / BD</a>
             <a href="/informativo.html" class="sidebar-link"><i class="fas fa-heartbeat"></i> Salud Pública</a>
        `;
        actionBtn.innerHTML = `<span class="badge bg-light text-secondary border px-3 py-2 fs-6 rounded-pill"><i class="fas fa-shield-alt me-2"></i> Modo Administrador</span>`;
        
        // ACTIVAR REDIRECCIÓN INTELIGENTE (ADMIN)
        if (contenedorBuscador) {
            contenedorBuscador.classList.remove('d-none');
            inputBuscador.placeholder = "Buscar paciente, doctor o especialista...";
            
            //Interceptamos el submit del formulario
            formBuscador.addEventListener('submit', async (e) => {
                e.preventDefault(); 

                const query = inputBuscador.value.trim();
                if (!query) return;

                const btnBuscador = formBuscador.querySelector('button[type="submit"]');
                const iconoOriginal = btnBuscador.innerHTML;
                btnBuscador.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

                try {
                    // ¡NUEVO!: ENVIAMOS EL TOKEN AL BUSCAR
                    const token = localStorage.getItem('token_utmedic');
                    const respuesta = await fetch('/api/gestion_personal', {
                        headers: { 'Authorization': token }
                    });
                    
                    if (!respuesta.ok) throw new Error('Error de API');
                    
                    const datos = await respuesta.json();
                    
                    const queryLower = query.toLowerCase();

                    const coincidenciaPersonal = datos.usuarios.some(u => 
                        (u.nombre && u.nombre.toLowerCase().includes(queryLower)) ||
                        (u.matricula && u.matricula.toLowerCase().includes(queryLower)) ||
                        (u.login && u.login.toLowerCase().includes(queryLower))
                    );

                    if (coincidenciaPersonal) {
                        window.location.href = `/gestion_personal_salud.html?buscar=${encodeURIComponent(query)}`;
                    } else {
                        window.location.href = `/gestion_usuarios.html?buscar=${encodeURIComponent(query)}`;
                    }

                } catch (error) {
                    console.error("Error en la redirección inteligente:", error);
                    window.location.href = `/gestion_usuarios.html?buscar=${encodeURIComponent(query)}`;
                } finally {
                    btnBuscador.innerHTML = iconoOriginal;
                }
            });
        }

        contenidoDinamico.innerHTML = `
            <div class="row g-4">
                <div class="col-md-6">
                    <div class="widget admin-card text-center p-4">
                        <div class="mb-3"><i class="fas fa-users fs-1" style="color: #30A7A6;"></i></div>
                        <h5 class="fw-bold text-dark">Pacientes</h5>
                        <p class="text-muted small">Administra expedientes y cuentas de los alumnos.</p>
                        <a href="/gestion_usuarios.html" class="btn rounded-pill px-4 w-100 fw-bold mt-2" style="background-color: #30A7A6; color: white;">Gestionar Pacientes</a>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="widget admin-card text-center p-4">
                        <div class="mb-3"><i class="fas fa-user-md fs-1 text-info"></i></div>
                        <h5 class="fw-bold text-dark">Personal de Salud</h5>
                        <p class="text-muted small">Controla accesos de médicos y especialistas.</p>
                        <a href="/gestion_personal_salud.html" class="btn btn-outline-info rounded-pill px-4 w-100 fw-bold mt-2">Gestionar Personal</a>
                    </div>
                </div>
            </div>
        `;
    }
}

// ==========================================
// FUNCIÓN PARA CARGAR CITAS DEL PACIENTE
// ==========================================
async function cargarProximasCitas() {
    try {
        // ENVIAMOS EL TOKEN
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/proximas_citas', {
            headers: { 'Authorization': token }
        });
        
        const citas = await respuesta.json();
        const contenedor = document.getElementById('contenedor-proximas-citas');
        const contenedorModales = document.getElementById('contenedor-modales-citas');

        if (citas.length === 0) {
            contenedor.innerHTML = `
                <div class="col-12 text-center text-muted p-4" style="background: #f8fafc; border-radius: 12px; border: 1px dashed #cbd5e1;">
                    <i class="fas fa-calendar-check fs-1 mb-3 opacity-25"></i><br>
                    <h6 class="fw-bold">Todo libre por ahora</h6>
                    <p class="small mb-0">No tienes citas médicas programadas próximamente.</p>
                </div>`;
            return;
        }

        contenedor.innerHTML = '';
        contenedorModales.innerHTML = ''; 
        
        citas.forEach(cita => {
            let bgColor = '#0284c7'; 
            let icon = 'fa-stethoscope';
            let profLimpia = cita.profesion ? cita.profesion.toLowerCase() : '';
            
            if (profLimpia.includes('nutri')) {
                bgColor = '#f97316'; 
                icon = 'fa-apple-alt';
            } else if (profLimpia.includes('psic')) {
                bgColor = '#9333ea'; 
                icon = 'fa-brain';
            }

            const rutaFoto = cita.foto ? cita.foto.replace('public/', '') : 'img/default_avatar.png';

            contenedor.innerHTML += `
                <div class="col-md-6">
                    <div class="appt-card h-100 d-flex flex-column" style="background-color: ${bgColor}; border: none; padding: 20px; border-radius: 16px; color: white; box-shadow: 0 4px 10px -2px rgba(0,0,0,0.15);">
                        <h5 class="fw-bold mb-3 text-white text-truncate" style="font-size: 1.05rem;"><i class="fas ${icon} me-2 opacity-75"></i>Consulta ${cita.profesion}</h5>
                        
                        <div class="d-flex align-items-center mb-2">
                            <div class="bg-white bg-opacity-25 rounded p-2 text-center me-3" style="min-width: 60px; backdrop-filter: blur(4px);">
                                <div class="fw-bold" style="font-size: 0.85rem;">${cita.fechaFormateada.substring(0,5)}</div>
                            </div>
                            <div>
                                <div class="fw-bold text-white fs-5">${cita.horaFormateada}</div>
                            </div>
                        </div>
                        
                        <p class="mb-3 mt-3 text-white text-truncate" style="font-size: 0.9rem; font-weight: 500;">
                            <i class="fas fa-user-md me-2 opacity-75"></i> ${cita.nombre_medico || 'Por asignar'}
                        </p>
                        
                        <button class="btn btn-light btn-sm rounded-pill fw-bold w-100 mt-auto" style="color: ${bgColor}; padding: 8px;" data-bs-toggle="modal" data-bs-target="#modalDetalleCita${cita.idCita}">
                            Revisar Detalles
                        </button>
                    </div>
                </div>
            `;

            contenedorModales.innerHTML += `
                <div class="modal fade" id="modalDetalleCita${cita.idCita}" tabindex="-1" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content border-0 rounded-4 shadow-lg">
                            <div class="modal-header text-white border-0" style="background-color: ${bgColor}; border-radius: 1rem 1rem 0 0;">
                                <h5 class="modal-title fw-bold"><i class="fas ${icon} me-2"></i> Detalles de la Cita</h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body p-4 text-center">
                                <img src="/${rutaFoto}" alt="Especialista" class="rounded-circle border border-3 shadow-sm mb-3" style="width: 90px; height: 90px; object-fit: cover; border-color: ${bgColor} !important;">
                                <h5 class="fw-bold text-dark mb-0">${cita.nombre_medico || 'Por asignar'}</h5>
                                <p class="text-muted small mb-4">${cita.profesion}</p>

                                <div class="row g-3 text-start">
                                    <div class="col-6">
                                        <div class="bg-light p-3 rounded-3 h-100">
                                            <div class="small text-muted fw-bold mb-1"><i class="fas fa-calendar-day me-1"></i> Fecha</div>
                                            <div class="fw-bold text-dark" style="font-size: 0.95rem;">${cita.fechaFormateada}</div>
                                        </div>
                                    </div>
                                    <div class="col-6">
                                        <div class="bg-light p-3 rounded-3 h-100">
                                            <div class="small text-muted fw-bold mb-1"><i class="fas fa-clock me-1"></i> Hora</div>
                                            <div class="fw-bold text-dark" style="font-size: 0.95rem;">${cita.horaFormateada}</div>
                                        </div>
                                    </div>
                                    <div class="col-12">
                                        <div class="bg-light p-3 rounded-3">
                                            <div class="small text-muted fw-bold mb-1"><i class="fas fa-notes-medical me-1"></i> Motivo de consulta</div>
                                            <div class="fw-bold text-dark" style="font-size: 0.95rem;">${cita.motivo}</div>
                                        </div>
                                    </div>
                                    ${cita.observaciones ? `
                                    <div class="col-12">
                                        <div class="p-3 rounded-3" style="background-color: #f8fafc; border-left: 4px solid ${bgColor};">
                                            <div class="small text-muted fw-bold mb-1">Tus Notas / Observaciones</div>
                                            <div class="text-dark fst-italic" style="font-size: 0.9rem;">"${cita.observaciones}"</div>
                                        </div>
                                    </div>` : ''}
                                </div>
                            </div>
                            <div class="modal-footer border-0 bg-light rounded-bottom-4 justify-content-center">
                                <button type="button" class="btn btn-secondary rounded-pill px-4 fw-bold" data-bs-dismiss="modal">Cerrar</button>
                                <a href="/reagendar_cita.html?id=${cita.idCita}" class="btn rounded-pill px-4 fw-bold text-white" style="background-color: ${bgColor};">Modificar Cita</a>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error al cargar próximas citas:', error);
        document.getElementById('contenedor-proximas-citas').innerHTML = `<div class="col-12 text-danger text-center w-100">Ocurrió un error al cargar tus citas.</div>`;
    }
}

// ==========================================
// FUNCIÓN PARA CARGAR CITAS DEL MÉDICO
// ==========================================
async function cargarProximasCitasMedico() {
    try {
        // reNVIAMOS EL TOKEN
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/atender_cita', {
            headers: { 'Authorization': token }
        }); 
        const datos = await respuesta.json();
        const contenedor = document.getElementById('contenedor-proximas-citas-medico');

        if (datos.pacientes.length === 0) {
            contenedor.innerHTML = `
                <div class="col-12 text-center text-muted p-4" style="background: #f8fafc; border-radius: 12px; border: 1px dashed #cbd5e1;">
                    <i class="fas fa-mug-hot fs-1 mb-3 opacity-25"></i><br>
                    <h6 class="fw-bold">Sin citas pendientes</h6>
                    <p class="small mb-0">No tienes pacientes agendados próximamente.</p>
                </div>`;
            return;
        }

        contenedor.innerHTML = '';
        
        const proximas4 = datos.pacientes.slice(0, 4);

        proximas4.forEach(paciente => {
            let fecha = paciente.fechaFormateada ? paciente.fechaFormateada.substring(0,5) : '--/--';

            contenedor.innerHTML += `
                <div class="col-md-6">
                    <div class="p-4 rounded-4 shadow-sm h-100 d-flex flex-column" style="background-color: #0284c7; color: white;">
                        <div class="d-flex align-items-center mb-3">
                            <i class="fas fa-stethoscope fs-4 me-3"></i>
                            <div class="fw-bold fs-5 text-truncate" title="${paciente.motivo}">${paciente.motivo}</div>
                        </div>
                        <div class="d-flex align-items-center mb-4">
                            <div class="bg-dark bg-opacity-25 rounded px-3 py-1 me-3 text-center">
                                <div class="small fw-bold">${fecha}</div>
                            </div>
                            <div class="fw-bold fs-4">${paciente.horaFormateada}</div>
                        </div>
                        <div class="mt-auto mb-3 opacity-75">
                            <i class="fas fa-user me-2"></i> ${paciente.nombreCompleto}
                        </div>
                        <a href="/atender_cita.html" class="btn btn-light w-100 fw-bold rounded-pill" style="color: #0284c7;">Preparar Consulta</a>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error('Error al cargar próximas citas del médico:', error);
        document.getElementById('contenedor-proximas-citas-medico').innerHTML = `<div class="col-12 text-danger text-center w-100">Ocurrió un error al cargar los pacientes.</div>`;
    }
}

// ==========================================
// CÓDIGO DEL CALENDARIO Y SLIDERS
// ==========================================
function iniciarSliders() {
    const slidesWelcome = document.querySelectorAll('.welcome-slide');
    if (slidesWelcome.length > 0) {
        let currentSlide = 0;
        setInterval(() => {
            slidesWelcome[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % slidesWelcome.length;
            slidesWelcome[currentSlide].classList.add('active');
        }, 5000);
    }

    const track = document.getElementById('motivationalTrack');
    const slidesMotiv = document.querySelectorAll('.motivational-slide');
    if (track && slidesMotiv.length > 0) {
        let motIndex = 0;
        setInterval(() => {
            motIndex = (motIndex + 1) % slidesMotiv.length;
            track.style.transform = `translateX(-${motIndex * 100}%)`;
        }, 7000);
    }
}

let navDate = new Date();
const todayDate = new Date();

function renderCalendar() {
    const monthYear = document.getElementById('monthYear');
    const calendarDays = document.getElementById('calendarDays');
    if(!monthYear || !calendarDays) return;
    
    const year = navDate.getFullYear();
    const month = navDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); 
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    monthYear.innerText = `${monthNames[month]} ${year}`;
    calendarDays.innerHTML = '';
    
    for(let i = 0; i < firstDay; i++) {
        calendarDays.innerHTML += `<div class="cal-date empty"></div>`;
    }
    
    for(let i = 1; i <= daysInMonth; i++) {
        let isToday = (i === todayDate.getDate() && month === todayDate.getMonth() && year === todayDate.getFullYear()) ? 'cal-active' : '';
        calendarDays.innerHTML += `<div class="cal-date ${isToday}">${i}</div>`;
    }
}

document.getElementById('btn-prev-month').addEventListener('click', () => { navDate.setMonth(navDate.getMonth() - 1); renderCalendar(); });
document.getElementById('btn-next-month').addEventListener('click', () => { navDate.setMonth(navDate.getMonth() + 1); renderCalendar(); });

// ==========================================
// WIDGET DEL CLIMA ESTILO como es extewrno no necesita token 
// ==========================================
async function cargarClima() {
    const content = document.getElementById('weather-content-modern');
    const container = document.getElementById('weather-widget-container');
    if (!content || !container) return; 

    try {
        const respuesta = await fetch('https://api.open-meteo.com/v1/forecast?latitude=19.7008&longitude=-101.1844&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto');
        const datos = await respuesta.json();
        
        const clima = datos.current_weather;
        const daily = datos.daily;

        const hora = new Date().getHours();
        let bgGradient = '';
        
        if (hora >= 6 && hora < 18) {
            bgGradient = 'linear-gradient(to bottom, #3b82f6, #93c5fd)';
        } else if (hora >= 18 && hora < 20) {
            bgGradient = 'linear-gradient(to bottom, #f97316, #db2777)';
        } else {
            bgGradient = 'linear-gradient(to bottom, #0f172a, #1e3a8a)';
        }
        
        container.style.background = bgGradient;

        function getClimaDetails(code) {
            let icono = 'fa-sun'; let desc = 'Despejado'; let color = '#fde047';
            if (code >= 1 && code <= 3) { icono = 'fa-cloud-sun'; desc = 'Parc. Nublado'; color = '#fef08a'; }
            else if (code === 45 || code === 48) { icono = 'fa-smog'; desc = 'Neblina'; color = '#cbd5e1'; }
            else if (code >= 51 && code <= 67) { icono = 'fa-cloud-rain'; desc = 'Lluvia'; color = '#93c5fd'; }
            else if (code >= 71 && code <= 77) { icono = 'fa-snowflake'; desc = 'Nieve'; color = '#ffffff'; }
            else if (code >= 80 && code <= 82) { icono = 'fa-cloud-showers-heavy'; desc = 'Lluvia Fuerte'; color = '#60a5fa'; }
            else if (code >= 95) { icono = 'fa-bolt'; desc = 'Tormenta'; color = '#facc15'; }
            if ((hora < 6 || hora >= 20) && code <= 1) { icono = 'fa-moon'; color = '#f1f5f9'; }
            return { icono, desc, color };
        }

        const actualDetails = getClimaDetails(clima.weathercode);
        const tempActual = Math.round(clima.temperature);
        const maxHoy = Math.round(daily.temperature_2m_max[0]);
        const minHoy = Math.round(daily.temperature_2m_min[0]);

        let forecastHTML = '';
        const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        
        for(let i = 0; i < 3; i++) {
            const dateObj = new Date();
            dateObj.setDate(dateObj.getDate() + i);
            
            let nombreDia = i === 0 ? 'Hoy' : (i === 1 ? 'Mañana' : diasSemana[dateObj.getDay()]);
            let details = getClimaDetails(daily.weathercode[i]);
            let max = Math.round(daily.temperature_2m_max[i]);
            let min = Math.round(daily.temperature_2m_min[i]);

            forecastHTML += `
                <div class="d-flex justify-content-between align-items-center py-2" style="${i < 2 ? 'border-bottom: 1px solid rgba(255,255,255,0.15);' : ''}">
                    <span class="text-white fw-medium" style="width: 70px; font-size: 0.95rem;">${nombreDia}</span>
                    <i class="fas ${details.icono} fs-5" style="color: ${details.color};"></i>
                    <span class="text-white fw-bold" style="width: 80px; text-align: right; font-size: 0.95rem;">
                        ${min}° <span style="opacity: 0.5; font-weight: normal; margin: 0 2px;">/</span> ${max}°
                    </span>
                </div>
            `;
        }

        content.innerHTML = `
            <div class="text-center text-white mb-4 mt-2">
                <h5 class="fw-normal mb-1" style="text-shadow: 0 2px 4px rgba(0,0,0,0.2); font-size: 1.1rem;">Morelia, Michoacán</h5>
                <h1 class="fw-medium mb-0" style="font-size: 5rem; letter-spacing: -2px; text-shadow: 0 4px 10px rgba(0,0,0,0.2); line-height: 1.1;">
                    ${tempActual}°
                </h1>
                <p class="fs-5 fw-medium mb-1" style="text-shadow: 0 2px 4px rgba(0,0,0,0.2);">${actualDetails.desc}</p>
                <p class="mb-0 fw-medium" style="opacity: 0.9; text-shadow: 0 2px 4px rgba(0,0,0,0.2); font-size: 0.9rem;">
                    Máx. ${maxHoy}° <span class="mx-1">/</span> Mín. ${minHoy}°
                </p>
            </div>

            <div class="rounded-4 p-3 mt-4" style="background: rgba(255, 255, 255, 0.15); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.25); box-shadow: 0 8px 32px rgba(0,0,0,0.1);">
                <div class="small text-white fw-bold mb-2 pb-2" style="border-bottom: 1px solid rgba(255, 255, 255, 0.2); opacity: 0.9; text-transform: uppercase; letter-spacing: 0.5px;">
                    <i class="far fa-calendar-alt me-1"></i> Pronóstico de 3 días
                </div>
                ${forecastHTML}
            </div>
        `;
    } catch (error) {
        console.error("Error obteniendo el clima", error);
        content.innerHTML = `<div class="text-center text-white opacity-75 py-5">Error al cargar el clima.</div>`;
    }
}

// ==========================================
// FUNCIÓN PARA CERRAR SESIÓN (MENÚ SUPERIOR)
// ==========================================
window.cerrarSesionApp = function() {
    // 1. se borra el token de seguridad del navegador
    localStorage.removeItem('token_utmedic');
    
    // redirige al usuario al login
    window.location.href = '/index.html'; 
};