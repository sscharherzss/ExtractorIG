import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  SafeAreaView, 
  StatusBar, 
  ActivityIndicator, 
  View, 
  Text 
} from 'react-native';
import { InstagramLogin } from './src/components/InstagramLogin';
import { DownloadForm } from './src/components/DownloadForm';
import { descargarVideoInstagram } from './src/services/extractor';
import { 
  obtenerSesionInstagram, 
  guardarSesionInstagram, 
  eliminarSesionInstagram 
} from './src/storage/session';

export default function App() {
  const [estaCargando, setEstaCargando] = useState<boolean>(true);
  const [sessionCookie, setSessionCookie] = useState<string | null>(null);

  // 1. Verificar si ya existe una sesión guardada al abrir la aplicación
  useEffect(() => {
    const verificarSesionExistente = async () => {
      try {
        const cookiesGuardadas = await obtenerSesionInstagram();
        if (cookiesGuardadas) {
          setSessionCookie(cookiesGuardadas);
        }
      } catch (error) {
        console.error('Error verificando la sesión inicial:', error);
      } finally {
        setEstaCargando(false);
      }
    };

    verificarSesionExistente();
  }, []);

  // 2. Manejador para cuando el WebView captura con éxito las cookies
  const handleSessionCaptured = async (cookies: string) => {
    try {
      await guardarSesionInstagram(cookies);
      setSessionCookie(cookies);
    } catch (error) {
      console.error('No se pudo procesar el inicio de sesión:', error);
    }
  };

  // 3. Pasarela que conecta el formulario con el script extractor
  const handleDownloadRequested = async (url: string): Promise<void> => {
    if (!sessionCookie) {
      throw new Error('No hay una sesión activa de Instagram. Por favor, reautentícate.');
    }
    // Llama al motor de extracción pasándole la URL y las cookies cifradas
    await descargarVideoInstagram(url, sessionCookie);
  };

  // 4. Manejador para borrar el rastro de la sesión y volver al Login
  const handleLogoutRequested = async () => {
    try {
      await eliminarSesionInstagram();
      setSessionCookie(null);
    } catch (error) {
      console.error('Error durante el cierre de sesión:', error);
    }
  };

  // Pantalla de carga inicial mientras lee el almacenamiento cifrado (Keychain/Keystore)
  if (estaCargando) {
    return (
      <View style={styles.centerContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
        <ActivityIndicator size="large" color="#E1306C" />
        <Text style={styles.loadingText}>Iniciando extractor seguro...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      
      {sessionCookie ? (
        // Si hay sesión activa, mostramos la interfaz principal de descargas
        <DownloadForm 
          onDownloadRequested={handleDownloadRequested} 
          onLogoutRequested={handleLogoutRequested}
        />
      ) : (
        // Si no hay sesión, forzamos el flujo de Login nativo de Instagram
        <InstagramLogin onSessionCaptured={handleSessionCaptured} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: '#8E8E8E',
    fontWeight: '500',
  },
});