document.addEventListener('DOMContentLoaded', async () => {
    
    // ¡NUEVO!: RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    try {
        // ENVIAMOS EL TOKEN AL PEDIR LOS REPORTES
        const respuesta = await fetch('/api/concentrado_citas', {
            headers: { 'Authorization': token }
        });
        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html';
            return;
        }

        //Mostrar información del usuario
        document.getElementById('topbar-nombre').innerText = datos.usuario;
        document.getElementById('topbar-rol').innerText = datos.rol.charAt(0).toUpperCase() + datos.rol.slice(1);

        // Lógica del menú lateral
        const sidebarNav = document.getElementById('sidebar-nav');
        if(datos.rol === 'ADMIN') {
            sidebarNav.innerHTML += `<a href="/gestion_usuarios.html" class="sidebar-link"><i class="fas fa-users-cog"></i> Usuarios</a>`;
        }
        sidebarNav.innerHTML += `
            <a href="/atender_cita.html" class="sidebar-link"><i class="fas fa-stethoscope"></i> Atender Citas</a>
            <a href="/historial_citas_medico.html" class="sidebar-link"><i class="fas fa-history"></i> Historial Consultas</a>
            <a href="/concentrado_citas.html" class="sidebar-link active"><i class="fas fa-chart-bar"></i> Reportes</a>
            <a href="/informativo.html" class="sidebar-link"><i class="fas fa-heartbeat"></i> Salud Pública</a>
            
        `;

        //Calcular y pintar los KPIs Superiores
        let granTotal = 0, granAtendidas = 0, granCanceladas = 0, granPendientes = 0;
        
        datos.reportes.forEach(r => {
            granTotal += r.total;
            granAtendidas += r.atendidas;
            granCanceladas += r.canceladas;
            granPendientes += r.pendientes;
        });

        document.getElementById('kpi-total').innerText = granTotal;
        document.getElementById('kpi-atendidas').innerText = granAtendidas;
        document.getElementById('kpi-canceladas').innerText = granCanceladas;
        document.getElementById('kpi-pendientes').innerText = granPendientes;

        // Pintar la Tabla Mensual
        const tbody = document.getElementById('tabla-reportes');
        tbody.innerHTML = '';

        if (datos.reportes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-5 border-0">
                        <i class="fas fa-chart-bar fs-1 text-muted mb-3 opacity-25"></i>
                        <h5 class="fw-bold text-muted">Aún no hay datos analíticos</h5>
                        <p class="text-muted small">Los reportes se generarán automáticamente conforme se agenden citas.</p>
                    </td>
                </tr>
            `;
            return;
        }

        datos.reportes.forEach(r => {
            const eficiencia = r.total > 0 ? Math.round((r.atendidas / r.total) * 100) : 0;
            
            // colores de la barra de progreso
            let colorTexto = 'text-danger';
            let colorBarra = '#ef4444'; // Rojo
            if (eficiencia > 70) {
                colorTexto = 'text-success';
                colorBarra = '#10b981'; // Verde
            } else if (eficiencia > 40) {
                colorTexto = 'text-warning';
                colorBarra = '#f59e0b'; // Amarillo
            }

            const fila = `
                <tr>
                    <td>
                        <div class="fw-bold text-dark"><i class="fas fa-calendar-alt text-primary opacity-75 me-2"></i>${r.mesNombre} ${r.anio}</div>
                    </td>
                    <td class="text-center fs-5">${r.total}</td>
                    <td class="text-center"><span class="badge-tabla badge-success">${r.atendidas}</span></td>
                    <td class="text-center"><span class="badge-tabla badge-danger">${r.canceladas}</span></td>
                    <td class="text-center"><span class="badge-tabla badge-warning">${r.pendientes}</span></td>
                    <td>
                        <div class="d-flex align-items-center justify-content-between mb-1">
                            <span class="small fw-bold text-secondary">Atención</span>
                            <span class="small fw-bold ${colorTexto}">${eficiencia}%</span>
                        </div>
                        <div class="progress-custom">
                            <div class="progress-bar-custom" style="width: ${eficiencia}%; background-color: ${colorBarra};"></div>
                        </div>
                    </td>
                </tr>
            `;
            tbody.innerHTML += fila;
        });

        // ==========================================
        // DIBUJAR GRÁFICAS CON CHART.JS
        // ==========================================
        
        // 1. Gráfica de Dona (Estado Global)
        const ctxDona = document.getElementById('graficaDona').getContext('2d');
        new Chart(ctxDona, {
            type: 'doughnut',
            data: {
                labels: ['Atendidas', 'Canceladas', 'Pendientes'],
                datasets: [{
                    data: [granAtendidas, granCanceladas, granPendientes],
                    backgroundColor: ['#10b981', '#ef4444', '#f59e0b'],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                },
                cutout: '70%'
            }
        });

        // 2. Gráfica de Barras (Tendencia Mensual)
        // Volteamos los reportes para que el mes más viejo quede a la izquierda y el más nuevo a la derecha
        const reportesCronologicos = [...datos.reportes].reverse();
        const etiquetasMeses = reportesCronologicos.map(r => `${r.mesNombre.substring(0,3)} ${r.anio}`);
        const dataTotales = reportesCronologicos.map(r => r.total);
        const dataAtendidas = reportesCronologicos.map(r => r.atendidas);

        const ctxBarras = document.getElementById('graficaBarras').getContext('2d');
        new Chart(ctxBarras, {
            type: 'bar',
            data: {
                labels: etiquetasMeses,
                datasets: [
                    {
                        label: 'Total Citas',
                        data: dataTotales,
                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                        borderColor: '#3b82f6',
                        borderWidth: 2,
                        borderRadius: 4
                    },
                    {
                        label: 'Atendidas',
                        data: dataAtendidas,
                        backgroundColor: '#10b981',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { 
                        beginAtZero: true,
                        ticks: { stepSize: 1 },
                        grid: { borderDash: [5, 5], color: 'rgba(150, 150, 150, 0.1)' } 
                    },
                    x: { grid: { display: false } }
                },
                plugins: {
                    legend: { position: 'top' }
                }
            }
        });

    } catch (error) {
        console.error("Error al cargar reportes", error);
        document.getElementById('tabla-reportes').innerHTML = `<tr><td colspan="6" class="text-center text-danger">Error al cargar datos.</td></tr>`;
    }

});