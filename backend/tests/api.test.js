const request = require('supertest');
const app = require('../app'); // Importamos tu aplicación

describe('Pruebas Iniciales de la API - UTMedic', () => {

    // PRUEBA 1: Seguridad de rutas protegidas
    test('GET /api/sesion-actual debe rechazar el acceso (401) si no hay sesión iniciada', async () => {
        // Simulamos una petición GET a la ruta sin haber hecho login
        const respuesta = await request(app).get('/api/sesion-actual');
        
        // Esperamos que el código de estado sea 401 (No autorizado)
        expect(respuesta.statusCode).toBe(401);
        // Esperamos que el JSON de respuesta contenga el error exacto
        expect(respuesta.body).toEqual({ error: "No autorizado" });
    });

    // PRUEBA 2: Validación del Login
    test('POST /api/login debe fallar (401) si las credenciales son incorrectas', async () => {
        // Simulamos un intento de login con datos falsos
        const respuesta = await request(app)
            .post('/api/login')
            .send({
                usuario: 'usuario_inexistente_123',
                password: 'clave_equivocada'
            });

        // Esperamos que sea rechazado
        expect(respuesta.statusCode).toBe(401);
        // Esperamos que el mensaje nos advierta de datos incorrectos
        expect(respuesta.body.mensaje).toBe("Usuario o contraseña incorrectos. Verifica tus datos.");
    });

});