import ReactNativeBlobUtil from 'react-native-blob-util';
import { PermissionsAndroid, Platform } from 'react-native';

interface ExtractionResult {
  videoUrl: string;
  htmlData: string;
}

/**
 * Solicita permisos de almacenamiento en dispositivos Android si es necesario.
 */
async function solicitarPermisosAlmacenamiento(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  
  // En Android 13+ (API 33+), ya no se usa WRITE_EXTERNAL_STORAGE para archivos multimedia,
  // pero DownloadManager suele manejarlo de forma nativa. Para versiones anteriores es requerido.
  if (Number(Platform.Version) < 33) {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: 'Permiso de Almacenamiento',
          message: 'La aplicación necesita guardar los videos en tu carpeta de descargas.',
          buttonNeutral: 'Preguntar luego',
          buttonNegative: 'Cancelar',
          buttonPositive: 'Aceptar',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Error al solicitar permisos:', err);
      return false;
    }
  }
  return true;
}

/**
 * Procesa la URL de Instagram, extrae el enlace directo al archivo .mp4
 * e inicia la descarga física en el almacenamiento del dispositivo.
 * * @param instagramUrl Enlace copiado del Reel o Post.
 * @param sessionCookie Hilera de cookies que contiene el 'sessionid'.
 */
export const descargarVideoInstagram = async (
  instagramUrl: string, 
  sessionCookie: string
): Promise<void> => {
  
  // 1. Validar permisos en Android antes de proceder
  const tienePermisos = await solicitarPermisosAlmacenamiento();
  if (!tienePermisos) {
    throw new Error('Permiso de almacenamiento denegado. No se puede guardar el video.');
  }

  try {
    // Asegurar que la URL termine en "/" para formatear rutas secundarias limpiamente
    const urlLimpia = instagramUrl.split('?')[0];
    const urlConSlash = urlLimpia.endsWith('/') ? urlLimpia : `${urlLimpia}/`;

    // 2. Realizar la petición HTTP con los encabezados de sesión
    const response = await fetch(urlConSlash, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
        'Cookie': sessionCookie,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9',
      },
    });

    if (!response.ok) {
      throw new Error(`Error de red: Servidor respondió con estado ${response.status}`);
    }

    const htmlData = await response.text();

    // 3. Extraer la URL del video del HTML usando Expresiones Regulares (Regex)
    // Buscamos patrones comunes donde Meta inyecta los recursos de video (OpenGraph o JSON interno)
    const patronesRegex = [
      /property="og:video" content="([^"]+)"/,
      /"video_url":"([^"]+)"/,
      /<meta[^>]*property="og:video:secure_url"[^>]*content="([^"]+)"/
    ];

    let directVideoUrl: string | null = null;

    for (const regex of patronesRegex) {
      const match = htmlData.match(regex);
      if (match && (match[1] || match[2])) {
        directVideoUrl = match[1] || match[2];
        break;
      }
    }

    if (!directVideoUrl) {
      throw new Error(
        'No se pudo localizar el archivo de video. Verifica si la cuenta es privada y no la sigues.'
      );
    }

    // 4. Corregir caracteres Unicode escapados comunes en las respuestas de Meta (\u0026 -> &)
    if (directVideoUrl.includes('\\u0026')) {
      directVideoUrl = JSON.parse(`"${directVideoUrl}"`);
    }
    // Reemplazar entidades HTML si aparecen
    directVideoUrl = directVideoUrl.replace(/&amp;/g, '&');

    // 5. Configurar la ruta destino del archivo en el dispositivo
    const { dirs } = ReactNativeBlobUtil.fs;
    // Usamos la carpeta de Descargas del sistema en Android, o Documentos en iOS
    const rutaDestinoBase = Platform.OS === 'android' ? dirs.DownloadDir : dirs.DocumentDir;
    const nombreArchivo = `IG_Download_${Date.now()}.mp4`;
    const rutaCompleta = `${rutaDestinoBase}/${nombreArchivo}`;

    // 6. Ejecutar la descarga del binario mediante el cliente nativo
    await ReactNativeBlobUtil.config({
      fileCache: true,
      appendExt: 'mp4',
      path: rutaCompleta,
      addAndroidDownloads: {
        useDownloadManager: true, // Utiliza el gestor de descargas del sistema Android
        notification: true,       // Muestra el progreso en la barra de notificaciones
        title: nombreArchivo,
        description: 'Descargando video extraído de Instagram.',
        mime: 'video/mp4',
        mediaScannable: true,     // Hace que aparezca inmediatamente en la galería
      },
    }).fetch('GET', directVideoUrl, {
      // Pasamos las cookies también a la descarga final por si el CDN del video lo requiere
      'Cookie': sessionCookie,
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
    });

  } catch (error: any) {
    console.error('Error crítico en el proceso de extracción:', error);
    throw new Error(error.message || 'Error inesperado durante la extracción.');
  }
};