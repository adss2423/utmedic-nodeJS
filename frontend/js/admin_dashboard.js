document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    try {
        // SE ENVIA EL TOKEN AL PEDIR LAS ESTADÍSTICAS
        const respuesta = await fetch('/api/admin/stats', {
            headers: { 'Authorization': token }
        });
        
        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        const datos = await respuesta.json();

        // Poner el nombre en la barra superior
        document.getElementById('topbar-nombre').innerText = datos.usuarioAdmin;

        // 1. Llenar las Tarjetas (KPIs)
        document.getElementById('kpi-pacientes').innerText = datos.stats.pacientes;
        document.getElementById('kpi-medicos').innerText = datos.stats.medicos;
        document.getElementById('kpi-nutriologos').innerText = datos.stats.nutriologos;
        document.getElementById('kpi-psicologos').innerText = datos.stats.psicologos;

        // 2. Preparar datos para Gráfica de Citas (Pastel)
        const labelsCitas = [];
        const dataCitas = [];
        const coloresCitas = [];

        // Por si no hay citas, forzamos un valor para que la gráfica no salga en blanco
        if (datos.stats.grafica_citas.length === 0) {
            labelsCitas.push('Sin Citas'); dataCitas.push(1); coloresCitas.push('#e2e8f0');
        } else {
            datos.stats.grafica_citas.forEach(cita => {
                labelsCitas.push(cita.estado);
                dataCitas.push(cita.total);
                // Colores según estado
                if(cita.estado === 'Programada') coloresCitas.push('#0dcaf0');      // Info
                else if(cita.estado === 'Atendida') coloresCitas.push('#10b981');   // Success
                else if(cita.estado === 'Cancelada') coloresCitas.push('#ef4444');  // Danger
                else coloresCitas.push('#94a3b8');
            });
        }

        // Dibujar Gráfica de Pastel
        const ctxCitas = document.getElementById('graficaCitas').getContext('2d');
        new Chart(ctxCitas, {
            type: 'doughnut',
            data: {
                labels: labelsCitas,
                datasets: [{
                    data: dataCitas,
                    backgroundColor: coloresCitas,
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                },
                cutout: '60%' // Hace el hoyo del medio más grande
            }
        });

        // 3. Dibujar Gráfica de Barras (Personal)
        const ctxPersonal = document.getElementById('graficaPersonal').getContext('2d');
        new Chart(ctxPersonal, {
            type: 'bar',
            data: {
                labels: ['Médicos', 'Nutriólogos', 'Psicólogos'],
                datasets: [{
                    label: 'Total de Especialistas',
                    data: [datos.stats.medicos, datos.stats.nutriologos, datos.stats.psicologos],
                    backgroundColor: ['#0dcaf0', '#f59e0b', '#9333ea'], // Colores UTMedic
                    borderRadius: 6 // Bordes redondeados en las barras
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false } // Ocultamos la leyenda
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1 } }
                }
            }
        });

    } catch (error) {
        console.error("Error cargando el dashboard:", error);
    }
});