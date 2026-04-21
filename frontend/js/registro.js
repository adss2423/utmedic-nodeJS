document.getElementById('form-registro').addEventListener('submit', async (e) => {
    e.preventDefault();

    // VALORES PARA LOS INPUTS
    const matricula = document.getElementById('matricula').value;
    const usuario = document.getElementById('usuario').value;
    const carrera = document.getElementById('carrera').value; 
    const password = document.getElementById('password').value;
    const confirm_password = document.getElementById('confirm_password').value;
    
    const contenedorAlerta = document.getElementById('alerta-mensaje');

    // VALIDACIONES FRONTEND
    if (password !== confirm_password) {
        mostrarAlerta(contenedorAlerta, "danger", "fa-exclamation-circle", "Las contraseñas no coinciden.");
        return;
    }

    if (!carrera) {
        mostrarAlerta(contenedorAlerta, "warning", "fa-exclamation-triangle", "Por favor, selecciona tu carrera.");
        return;
    }

    try {
        
        //PETICION A LA API
        const respuesta = await fetch('/api/registro', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            
            body: JSON.stringify({ matricula, usuario, password, confirm_password, carrera })
        });

        const datos = await respuesta.json();
        
        if (respuesta.ok) {
            mostrarAlerta(contenedorAlerta, "success", "fa-check-circle", datos.mensaje);
            
            setTimeout(() => {
                window.location.href = '/index.html';
            }, 2000);
        } else {
            mostrarAlerta(contenedorAlerta, datos.tipo_mensaje || "danger", "fa-exclamation-circle", datos.mensaje);
        }

    } catch (error) {
        console.error("Error al conectar con el servidor", error);
        mostrarAlerta(contenedorAlerta, "danger", "fa-times-circle", "Error al conectar con el servidor.");
    }
});

function mostrarAlerta(contenedor, tipo, icono, mensaje) {
    contenedor.innerHTML = `
        <div class="alert alert-${tipo} text-center rounded-pill" role="alert">
            <i class="fas ${icono} me-2"></i>${mensaje}
        </div>
    `;
}