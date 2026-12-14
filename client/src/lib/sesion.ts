const CLAVE = "pitz_token";
export const leerToken = () => localStorage.getItem(CLAVE);
export const guardarToken = (t: string) => localStorage.setItem(CLAVE, t);
export const cerrarSesion = () => {
  localStorage.removeItem(CLAVE);
  location.href = "/";
};
