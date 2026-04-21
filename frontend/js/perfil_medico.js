document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    try {
        // ENVIAMOS EL TOKEN PARA OBTENER LOS DATOS
        const respuesta = await fetch('/api/perfil_medico', {
            headers: { 'Authorization': token }
        });
        
        if (respuesta.status === 401 || respuesta.status === 403) {
            window.location.href = '/index.html'; 
            return;
        }

        const datos = await respuesta.json();
        
        document.getElementById('topbar-nombre').innerText = datos.usuario;
        document.getElementById('topbar-rol').innerText = datos.rol.charAt(0).toUpperCase() + datos.rol.slice(1);
        
        const sidebarNav = document.getElementById('sidebar-nav');
        if(datos.rol === 'ADMIN') {
            sidebarNav.innerHTML += `<a href="/gestion_usuarios.html" class="sidebar-link"><i class="fas fa-users-cog"></i> Usuarios</a>`;
        }
        
        if(datos.rol === 'medico' || datos.rol === 'nutriologo' || datos.rol === 'psicologo' || datos.rol === 'ADMIN') {
            sidebarNav.innerHTML += `
                <a href="/atender_cita.html" class="sidebar-link"><i class="fas fa-stethoscope"></i> Atender Citas</a>
                <a href="/concentrado_citas.html" class="sidebar-link"><i class="fas fa-chart-bar"></i> Reportes</a>
                <a href="/historial_citas_medico.html" class="sidebar-link"><i class="fas fa-history"></i> Historial Consultas</a>
            `;
        }

        // llenar la tabla con la informacion
        document.getElementById('nombre').value = datos.nombre || '';
        document.getElementById('apellido_paterno').value = datos.apellido_paterno || '';
        document.getElementById('apellido_materno').value = datos.apellido_materno || '';
        document.getElementById('profesion').value = datos.profesion || '';
        document.getElementById('estado').value = datos.estado || 'Activo';
        document.getElementById('correo').value = datos.correo || '';
        document.getElementById('telefono').value = datos.telefono || '';

        const rutaFoto = datos.foto || 'img/default_avatar.png';
        document.getElementById('img-perfil').src = '/' + rutaFoto.replace('public/', '');
        document.getElementById('ruta_foto_actual').value = rutaFoto;

    } catch (error) {
        console.error("Error loading profile", error);
    }

    // guardar cambios
    document.getElementById('form-perfil-medico').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const form = document.getElementById('form-perfil-medico');
        const formData = new FormData(form);
        const contenedorAlerta = document.getElementById('alerta-mensaje');

        try {
            // ENVIAMOS EL TOKEN AL GUARDAR LOS CAMBIOS
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/perfil_medico', {
                method: 'POST',
                headers: { 'Authorization': tokenGuardar }, // Sin Content-Type por el FormData
                body: formData 
            });

            const resultado = await respuesta.json();

            if (respuesta.ok) {
                contenedorAlerta.innerHTML = `
                    <div class="alert alert-success alert-dismissible fade show border-0 shadow-sm" role="alert">
                        <i class="fas fa-check-circle me-2"></i>${resultado.mensaje}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                `;
                
                // ACTUALIZAR LA FOTO SI SE A CARGADO UNA NUEVA IMAGEN
                if(resultado.nuevaFoto) {
                    document.getElementById('img-perfil').src = '/' + resultado.nuevaFoto.replace('public/', '');
                    document.getElementById('ruta_foto_actual').value = resultado.nuevaFoto;
                }
            } else {
                contenedorAlerta.innerHTML = `
                    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm" role="alert">
                        <i class="fas fa-exclamation-triangle me-2"></i>${resultado.mensaje}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                `;
            }
            window.scrollTo(0, 0);

        } catch (error) {
            console.error("Error saving profile", error);
        }
    });
});