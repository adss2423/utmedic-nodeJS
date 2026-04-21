console.log("El archivo admin_servidor.js se cargó correctamente en el navegador.");

document.addEventListener('DOMContentLoaded', () => {
    console.log("El DOM está listo. Iniciando carga de métricas...");
    
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    cargarMetricasServidor();

    document.getElementById('btn-actualizar').addEventListener('click', (e) => {
        const btn = e.currentTarget;
        const icono = btn.querySelector('i');
        icono.classList.add('fa-spin');
        cargarMetricasServidor().then(() => {
            setTimeout(() => icono.classList.remove('fa-spin'), 500);
        });
    });
});

async function cargarMetricasServidor() {
    try {
        console.log("📡 Consultando a la API: /api/admin/server ...");
        
        // ENVIAMOS EL TOKEN AL PEDIR LAS MÉTRICAS
        const token = localStorage.getItem('token_utmedic');
        const respuesta = await fetch('/api/admin/server', {
            headers: { 'Authorization': token }
        });
        
        console.log("Respuesta recibida del servidor. Status:", respuesta.status);

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        const datos = await respuesta.json();
        console.log("Datos decodificados:", datos);

        // 1. Topbar
        document.getElementById('topbar-nombre').innerText = datos.usuarioAdmin;

        // 2. Base de Datos
        const dbEstadoDOM = document.getElementById('db-estado');
        if (datos.base_datos.estado === 'Conectada') {
            dbEstadoDOM.innerHTML = `<span class="pulse-indicator me-3"></span> En Línea`;
            dbEstadoDOM.classList.remove('text-danger');
        } else {
            dbEstadoDOM.innerHTML = `<i class="fas fa-times-circle text-danger me-2"></i> Desconectada`;
            dbEstadoDOM.classList.add('text-danger');
        }
        
        document.getElementById('db-version').innerText = datos.base_datos.version;

        // 3. Servidor Node
        document.getElementById('server-uptime').innerText = datos.servidor.tiempo_activo;
        document.getElementById('server-ram').innerText = datos.servidor.memoria;
        document.getElementById('server-node').innerText = datos.servidor.node_version;
        document.getElementById('server-os').innerText = datos.servidor.plataforma;

        console.log("Interfaz actualizada con éxito.");

    } catch (error) {
        console.error("Error CRÍTICO cargando métricas:", error);
        document.getElementById('db-estado').innerHTML = `<i class="fas fa-exclamation-triangle text-danger me-2"></i> Error de Red`;
    }
}