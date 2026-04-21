document.addEventListener('DOMContentLoaded', async () => {
    
    // RECUPERAR EL TOKEN AL CARGAR LA PÁGINA
    const token = localStorage.getItem('token_utmedic');
    if (!token) {
        window.location.href = '/index.html';
        return;
    }

    // 1. CARGAR DATOS AL ABRIR LA PÁGINA
    try {
        // ENVIAMOS EL TOKEN PARA OBTENER EL PERFIL
        const respuesta = await fetch('/api/perfil', {
            headers: { 'Authorization': token }
        });

        if (!respuesta.ok) {
            window.location.href = '/menu_principal.html'; // Si no es paciente, lo expulsa
            return;
        }

        const datos = await respuesta.json();
        
        // Dibujamos el menú y textos fijos
        document.getElementById('topbar-nombre').innerText = datos.usuario;
        document.getElementById('topbar-rol').innerText = "Paciente";
        
        document.getElementById('sidebar-nav').innerHTML += `
            <a href="/agendar_cita.html" class="sidebar-link"><i class="fas fa-calendar-plus"></i> Nueva Cita</a>
            <a href="/historial_citas.html" class="sidebar-link"><i class="fas fa-clock"></i> Historial Citas</a>
        `;
        document.getElementById('sidebar-footer').insertAdjacentHTML('afterbegin', `<a href="/perfil.html" class="sidebar-link active mb-2"><i class="fas fa-user-circle"></i> Perfil</a>`);

        // Rellenar el formulario con los datos de la base de datos
        document.getElementById('matricula').value = datos.matricula || '';
        document.getElementById('carrera').value = datos.carrera || '';
        document.getElementById('nombre').value = datos.nombre || '';
        document.getElementById('apellido_paterno').value = datos.apellido_paterno || '';
        document.getElementById('apellido_materno').value = datos.apellido_materno || '';
        document.getElementById('telefono').value = datos.telefono || '';
        document.getElementById('correo').value = datos.correo || '';
        document.getElementById('contactoEmergencia').value = datos.contactoEmergencia || '';
        document.getElementById('peso').value = datos.peso || '';
        document.getElementById('estatura').value = datos.estatura || '';
        document.getElementById('alergias').value = datos.alergias || '';
        document.getElementById('padecimientos').value = datos.padecimientos || '';


        // LÓGICA DEL IMC
        const calcularIMC = () => {
            const peso = parseFloat(document.getElementById('peso').value);
            const estatura = parseFloat(document.getElementById('estatura').value);
            const imcInput = document.getElementById('imc');

            if (peso > 0 && estatura > 0) {
                const imc = (peso / (estatura * estatura)).toFixed(2);
                let estado = "";
                if (imc < 18.5) estado = "(Bajo peso)";
                else if (imc < 25) estado = "(Normal)";
                else if (imc < 30) estado = "(Sobrepeso)";
                else estado = "(Obesidad)";
                imcInput.value = `${imc} ${estado}`;
            } else {
                imcInput.value = '';
            }
        };

        // Calcular al cargar y al modificar
        calcularIMC();
        document.getElementById('peso').addEventListener('input', calcularIMC);
        document.getElementById('estatura').addEventListener('input', calcularIMC);


        // Foto actual
        const rutaFoto = datos.foto || 'img/default_avatar.png';
        document.getElementById('img-perfil').src = '/' + rutaFoto.replace('public/', '');
        document.getElementById('ruta_foto_actual').value = rutaFoto;

    } catch (error) {
        console.error("Error al cargar el perfil", error);
    }

    // 2. GUARDAR LOS CAMBIOS
    document.getElementById('form-perfil').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // se empaqueta el formulario con formdata
        const form = document.getElementById('form-perfil');
        const formData = new FormData(form);

        const contenedorAlerta = document.getElementById('alerta-mensaje');

        try {
            // ENVIAMOS EL TOKEN AL GUARDAR EL PERFIL
            const tokenGuardar = localStorage.getItem('token_utmedic');
            const respuesta = await fetch('/api/perfil', {
                method: 'POST',
                headers: { 
                    'Authorization': tokenGuardar 
                    
                },
                body: formData
            });

            const resultado = await respuesta.json();

            if (respuesta.ok) {
                // Alerta verde de éxito
                contenedorAlerta.innerHTML = `
                    <div class="alert alert-success alert-dismissible fade show border-0 shadow-sm" role="alert">
                        <i class="fas fa-check-circle me-2"></i>${resultado.mensaje}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                `;
                
                if(resultado.nuevaFoto) {
                    document.getElementById('img-perfil').src = '/' + resultado.nuevaFoto.replace('public/', '');
                    document.getElementById('ruta_foto_actual').value = resultado.nuevaFoto;
                }
            } else {
                // Alerta roja de error
                contenedorAlerta.innerHTML = `
                    <div class="alert alert-danger alert-dismissible fade show border-0 shadow-sm" role="alert">
                        <i class="fas fa-exclamation-triangle me-2"></i>${resultado.mensaje}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                `;
            }
            
            //scroll hacia arriba para ver la alerta
            window.scrollTo(0, 0);

        } catch (error) {
            console.error("Error al guardar", error);
        }
    });
});