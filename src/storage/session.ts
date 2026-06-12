import EncryptedStorage from 'react-native-encrypted-storage';

// Clave única bajo la cual guardaremos el string de cookies cifrado
const INSTAGRAM_SESSION_KEY = 'ig_secure_session_cookies';

/**
 * Guarda las cookies capturadas del WebView de forma segura en el dispositivo.
 * @param cookies String completo extraído del documento de Instagram (debe incluir el sessionid).
 */
export const guardarSesionInstagram = async (cookies: string): Promise<void> => {
  try {
    if (!cookies || !cookies.includes('sessionid')) {
      throw new Error('Las cookies proporcionadas no contienen una sesión válida.');
    }
    
    await EncryptedStorage.setItem(INSTAGRAM_SESSION_KEY, cookies);
    console.log('[Storage] Sesión de Instagram almacenada con éxito.');
  } catch (error) {
    console.error('[Storage] Error al guardar la sesión:', error);
    throw new Error('No se pudo asegurar el inicio de sesión localmente.');
  }
};

/**
 * Recupera las cookies guardadas del almacenamiento cifrado.
 * @returns El string de cookies si existe, o null si no hay sesión activa.
 */
export const obtenerSesionInstagram = async (): Promise<string | null> => {
  try {
    const cookies = await EncryptedStorage.getItem(INSTAGRAM_SESSION_KEY);
    
    if (cookies && cookies.includes('sessionid')) {
      return cookies;
    }
    
    // Si los datos están corruptos o no tienen el identificador, limpiamos la sesión
    if (cookies) {
      await eliminarSesionInstagram();
    }
    
    return null;
  } catch (error) {
    console.error('[Storage] Error al recuperar la sesión:', error);
    return null;
  }
};

/**
 * Elimina por completo las cookies guardadas. Útil para el flujo de Cierre de Sesión.
 */
export const eliminarSesionInstagram = async (): Promise<void> => {
  try {
    await EncryptedStorage.removeItem(INSTAGRAM_SESSION_KEY);
    console.log('[Storage] Sesión de Instagram eliminada correctamente.');
  } catch (error) {
    console.error('[Storage] Error al eliminar la sesión:', error);
    throw new Error('No se pudo borrar la sesión del almacenamiento seguro.');
  }
};

/**
 * Utilidad rápida para verificar si existe una sesión activa sin devolver los datos sensibles.
 */
export const tieneSesionActiva = async (): Promise<boolean> => {
  const cookies = await obtenerSesionInstagram();
  return cookies !== null;
};