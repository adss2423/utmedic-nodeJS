document.addEventListener('DOMContentLoaded', () => {
    const btnDarkMode = document.getElementById('btn-dark-mode');
    const textDarkMode = document.getElementById('text-dark-mode');

    // 1. Siempre verificar al cargar cualquier página si el modo oscuro está activo
    if (localStorage.getItem('tema') === 'oscuro') {
        document.body.classList.add('dark-mode');
        // Si la página actual tiene el botón en la sidebar, cambiamos el texto/icono
        if (textDarkMode && btnDarkMode) {
            textDarkMode.innerText = "Modo Claro";
            const iconDarkMode = btnDarkMode.querySelector('i');
            if (iconDarkMode) iconDarkMode.classList.replace('fa-moon', 'fa-sun');
        }
    }

    // 2. Solo asignar la acción de clic si el botón existe en esta pantalla
    if (btnDarkMode) {
        btnDarkMode.addEventListener('click', (e) => {
            e.stopPropagation(); 
            document.body.classList.toggle('dark-mode');
            const iconDarkMode = btnDarkMode.querySelector('i');
            
            if (document.body.classList.contains('dark-mode')) {
                localStorage.setItem('tema', 'oscuro');
                textDarkMode.innerText = "Modo Claro";
                iconDarkMode.classList.replace('fa-moon', 'fa-sun');
            } else {
                localStorage.setItem('tema', 'claro');
                textDarkMode.innerText = "Modo Oscuro";
                iconDarkMode.classList.replace('fa-sun', 'fa-moon');
            }
        });
    }
});