document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    // 1. OBTENER DATOS DE LA SESIÓN 
    try {
        const respuestaS = await fetch('/api/sesion-actual', {
            headers: { 'Authorization': token }
        });

        if (!respuestaS.ok) { 
            window.location.href = '/index.html'; 
            return; 
        }

        const usuario = await respuestaS.json();
        
        document.getElementById('topbar-nombre').innerText = usuario.usuario;
        document.getElementById('topbar-rol').innerText = usuario.rol.charAt(0).toUpperCase() + usuario.rol.slice(1);

        configurarBotonesPorRol(usuario.rol);
    } catch (e) {
        console.log("Error de sesión");
    }

    // 2. CONFIGURAR ALERTA ESTACIONAL
    configurarBannerEstacional();

    // 3. CONSUMIR API EXTERNA (Llamada pública, sin token local)
    cargarDatosAPI();
});

function configurarBotonesPorRol(rol) {
    const nav = document.getElementById('sidebar-nav');
    const accionBtn = document.getElementById('contenedor-accion-rol');

    if (rol === 'paciente') {
        nav.innerHTML += `<a href="/agendar_cita.html" class="sidebar-link"><i class="fas fa-calendar-plus"></i> Nueva Cita</a>`;
        nav.innerHTML += `<a href="/historial_citas.html" class="sidebar-link"><i class="fas fa-clock"></i> Historial Citas</a>`;
        nav.innerHTML += `<a href="/informativo.html" class="sidebar-link active"><i class="fas fa-heartbeat"></i> Salud Pública</a>`;
        
        accionBtn.innerHTML = `<a href="/agendar_cita.html" class="btn btn-primary rounded-pill w-100 fw-bold py-2 shadow-sm" style="background-color: #30A7A6; border: none;">Agendar Cita Médica</a>`;
    } else if (rol === 'ADMIN') {
        nav.innerHTML += `<a href="/admin_dashboard.html" class="sidebar-link"><i class="fas fa-chart-pie"></i> Dashboard</a>`;
        nav.innerHTML += `<a href="/gestion_usuarios.html" class="sidebar-link"><i class="fas fa-users"></i> Pacientes</a>`;
        nav.innerHTML += `<a href="/gestion_personal_salud.html" class="sidebar-link"><i class="fas fa-user-md"></i> Personal de Salud</a>`;
        nav.innerHTML += `<a href="/admin_servidor.html" class="sidebar-link"><i class="fas fa-server"></i> Servidor / BD</a>`;
        nav.innerHTML += `<a href="/informativo.html" class="sidebar-link active"><i class="fas fa-heartbeat"></i> Salud Pública</a>`;
        
        accionBtn.innerHTML = `<a href="/menu_principal.html" class="btn btn-outline-secondary rounded-pill w-100 fw-bold py-2">Volver al inicio</a>`;
    } else {
        nav.innerHTML += `<a href="/atender_cita.html" class="sidebar-link"><i class="fas fa-stethoscope"></i> Atender Citas</a>`;
        nav.innerHTML += `<a href="/historial_citas_medico.html" class="sidebar-link"><i class="fas fa-history"></i> Historial Consultas</a>`;
        nav.innerHTML += `<a href="/concentrado_citas.html" class="sidebar-link"><i class="fas fa-chart-bar"></i> Reportes</a>`;
        nav.innerHTML += `<a href="/informativo.html" class="sidebar-link active"><i class="fas fa-heartbeat"></i> Salud Pública</a>`;
        
        
        accionBtn.innerHTML = `<a href="/atender_cita.html" class="btn rounded-pill w-100 fw-bold py-2 shadow-sm text-white" style="background-color: #30A7A6; border: none;">Ver mis pacientes de hoy</a>`;
    }
}

function configurarBannerEstacional() {
    const mesActual = new Date().getMonth(); 
    const banner = document.getElementById('banner-estacional');
    const icono = document.getElementById('banner-icono');
    const titulo = document.getElementById('banner-titulo');
    const texto = document.getElementById('banner-texto');

    if (mesActual >= 2 && mesActual <= 4) {
        banner.style.background = 'linear-gradient(135deg, #10b981, #059669)'; 
        icono.className = 'fas fa-tree fs-1 me-3 opacity-75';
        titulo.innerText = 'Temporada de Alergias Estacionales';
        texto.innerText = 'El polen está en su punto máximo. Mantén las ventanas cerradas y usa cubrebocas si eres sensible.';
    } 
    else if (mesActual >= 5 && mesActual <= 8) {
        banner.style.background = 'linear-gradient(135deg, #0284c7, #2563eb)'; 
        icono.className = 'fas fa-cloud-showers-heavy fs-1 me-3 opacity-75';
        titulo.innerText = 'Alerta de Dengue y Enfermedades Gástricas';
        texto.innerText = 'Evita la acumulación de agua estancada en casa y lava muy bien tus alimentos por las altas temperaturas.';
    } 
    else {
        banner.style.background = 'linear-gradient(135deg, #6366f1, #4338ca)'; 
        icono.className = 'fas fa-snowflake fs-1 me-3 opacity-75';
        titulo.innerText = 'Temporada de Influenza y COVID-19';
        texto.innerText = 'Los frentes fríos aumentan las infecciones respiratorias. ¡Abrígate bien y vacúnate a tiempo!';
    }
}

async function cargarDatosAPI() {
    const datosDeRespaldo = [
        { enfermedad: "Infecciones Respiratorias", casos: 15400000, color: "#3b82f6", icono: "fa-lungs", sintomas: "Tos, fiebre, dolor de garganta.", tips: "Vacunación anual y lavado de manos." },
        { enfermedad: "Infecciones Intestinales", casos: 5200000, color: "#f59e0b", icono: "fa-bacteria", sintomas: "Diarrea, dolor abdominal, náuseas.", tips: "Beber agua embotellada y desinfectar verduras." },
        { enfermedad: "Hipertensión", casos: 3100000, color: "#ef4444", icono: "fa-heartbeat", sintomas: "Dolor de cabeza, zumbido en oídos.", tips: "Reducir sal, hacer ejercicio." },
        { enfermedad: "Diabetes Tipo 2", casos: 2800000, color: "#8b5cf6", icono: "fa-tint", sintomas: "Mucha sed, fatiga, pérdida de peso.", tips: "Evitar azúcares procesados y checar glucosa." },
        { enfermedad: "Obesidad", casos: 2100000, color: "#10b981", icono: "fa-weight", sintomas: "Dificultad para respirar al caminar.", tips: "Dieta balanceada y 30 mins de caminata diaria." }
    ];

    let datosFinales = [];

    try {
        // Llamada a API externa (SIN TOKEN LOCAL)
        const respuestaExterna = await fetch('https://run.mocky.io/v3/fake-endpoint-timeout'); 
        
        if (respuestaExterna.ok) {
            datosFinales = await respuestaExterna.json();
        } else {
            throw new Error("API Externa no respondió a tiempo");
        }
    } catch (error) {
        console.warn("Usando datos de respaldo (Fallback) debido a conexión externa:", error.message);
        datosFinales = datosDeRespaldo; 
    }

    dibujarGrafica(datosFinales);
    dibujarTarjetas(datosFinales);
}

function dibujarGrafica(datos) {
    const ctx = document.getElementById('graficaEnfermedades').getContext('2d');
    
    const nombres = datos.map(d => d.enfermedad);
    const casos = datos.map(d => d.casos);
    const colores = datos.map(d => d.color);

    new Chart(ctx, {
        type: 'bar', 
        data: {
            labels: nombres,
            datasets: [{
                label: 'Casos Registrados (Aprox)',
                data: casos,
                backgroundColor: colores,
                borderRadius: 8, 
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.raw.toLocaleString() + ' casos';
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { borderDash: [5, 5], color: 'rgba(150, 150, 150, 0.1)' } },
                x: { grid: { display: false } }
            }
        }
    });
}

function dibujarTarjetas(datos) {
    const contenedor = document.getElementById('contenedor-tarjetas');
    contenedor.innerHTML = ''; 

    datos.forEach(d => {
        const tarjetaHTML = `
            <div class="col-md-6 col-lg-4">
                <div class="widget h-100 shadow-sm border-0" style="border-radius: 16px; transition: transform 0.2s; padding: 1.5rem;">
                    <div class="d-flex align-items-center mb-3">
                        <div class="p-3 rounded-circle text-white me-3" style="background-color: ${d.color};">
                            <i class="fas ${d.icono} fs-4"></i>
                        </div>
                        <h6 class="fw-bold mb-0">${d.enfermedad}</h6>
                    </div>
                    <p class="small text-muted mb-2"><i class="fas fa-exclamation-circle text-warning me-1"></i> <strong>Síntomas:</strong> ${d.sintomas}</p>
                    <p class="small text-muted mb-0"><i class="fas fa-check-circle text-success me-1"></i> <strong>Prevención:</strong> ${d.tips}</p>
                </div>
            </div>
        `;
        contenedor.innerHTML += tarjetaHTML;
    });
}