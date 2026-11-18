import { randomUUID } from 'node:crypto';
import { expect, request } from '@playwright/test';
import { API_URL } from '../../entorno.js';

// Inicia sesión por API y devuelve el objeto "user" que el frontend guarda en
// localStorage (clave asteron_auth, ver frontend/src/utils/auth.js).
export async function iniciarSesionPorApi({ correo, contrasena }) {
  const api = await request.newContext();
  const respuesta = await api.post(`${API_URL}/auth/login`, { data: { correo, contrasena } });
  expect(respuesta.ok(), `login de ${correo}: ${respuesta.status()}`).toBe(true);
  const { user } = await respuesta.json();
  await api.dispose();
  return user;
}

// Contexto de API autenticado para preparar los datos de un test (Arrange),
// sin pasar por la interfaz. Recuerda llamar a dispose() al terminar.
export async function apiComo(usuario) {
  const { token } = await iniciarSesionPorApi(usuario);
  return request.newContext({
    baseURL: `${API_URL}/`,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
}

// Valor único por corrida y por worker: los tests corren en paralelo sobre la
// misma BD, así que dos tests nunca deben crear datos con el mismo nombre.
// Date.now() no basta: dos workers pueden crear datos en el mismo milisegundo.
export const sufijoUnico = () => randomUUID().slice(0, 8);
export const unico = (prefijo) => `${prefijo} ${sufijoUnico()}`;
