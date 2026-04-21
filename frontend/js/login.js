// Limpiamos cualquier token viejo al cargar la pantalla de login
document.addEventListener('DOMContentLoaded', () => {
    localStorage.removeItem('token_utmedic');
});

document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault(); 

    // Obtenemos los valores
    const usuario = document.getElementById('usuario').value;
    const password = document.getElementById('password').value;
    const contenedorAlerta = document.getElementById('alerta-mensaje');

    try {
        const respuesta = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ usuario, password })
        });

        const datos = await respuesta.json();
        
        contenedorAlerta.innerHTML = '';

        if (respuesta.ok) {
           
            // se guarda el token de seguridad en la memoria del navegador     ( local storage )
            localStorage.setItem('token_utmedic', datos.token);
            
            contenedorAlerta.innerHTML = `
                <div class="alert alert-success text-center rounded-pill" role="alert">
                    <i class="fas fa-check-circle me-2"></i>Inicio de sesión exitoso. Redirigiendo...
                </div>
            `;
            setTimeout(() => {
                window.location.href = datos.redireccion; 
            }, 1500);
        } else {
            contenedorAlerta.innerHTML = `
                <div class="alert alert-danger text-center rounded-pill" role="alert">
                    <i class="fas fa-exclamation-circle me-2"></i>${datos.mensaje}
                </div>
            `;
        }
    } catch (error) {
        console.error("Error al conectar con el servidor", error);
        contenedorAlerta.innerHTML = `
            <div class="alert alert-danger text-center rounded-pill" role="alert">
                <i class="fas fa-wifi text-danger me-2"></i>Error de conexión con el servidor.
            </div>
        `;
    }
});