import React, { useState } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert 
} from 'react-native';

interface DownloadFormProps {
  onDownloadRequested: (url: string) => Promise<void>;
  onLogoutRequested: () => void;
}

export const DownloadForm: React.FC<DownloadFormProps> = ({ 
  onDownloadRequested, 
  onLogoutRequested 
}) => {
  const [url, setUrl] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const validarYDescargar = async () => {
    if (!url.trim()) {
      Alert.alert('Error', 'Por favor, introduce un enlace de Instagram.');
      return;
    }

    // Validación básica para verificar que sea un dominio de Instagram válido
    const esUrlInstagram = url.includes('instagram.com/reel/') || 
                           url.includes('instagram.com/p/') || 
                           url.includes('instagram.com/tv/');

    if (!esUrlInstagram) {
      Alert.alert('Enlace no válido', 'El enlace debe ser de un Reel, Post o Video de Instagram.');
      return;
    }

    try {
      setIsDownloading(true);
      await onDownloadRequested(url.trim());
      Alert.alert('¡Éxito!', 'El video se ha descargado correctamente en tu dispositivo.');
      setUrl(''); // Limpiar el input tras el éxito
    } catch (error: any) {
      Alert.alert(
        'Error de descarga', 
        error.message || 'No se pudo extraer el video. Asegúrate de tener acceso al contenido.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Extractor de Video IG</Text>
      <Text style={styles.subtitle}>Pega el enlace del Reel o Publicación (Pública o Privada)</Text>

      <TextInput
        style={styles.input}
        placeholder="https://www.instagram.com/reel/..."
        placeholderTextColor="#999"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!isDownloading}
      />

      <TouchableOpacity 
        style={[styles.button, isDownloading && styles.buttonDisabled]} 
        onPress={validarYDescargar}
        disabled={isDownloading}
      >
        {isDownloading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>Descargar Video</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.logoutButton} 
        onPress={onLogoutRequested}
        disabled={isDownloading}
      >
        <Text style={styles.logoutButtonText}>Cerrar Sesión de Instagram</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FAFAFA',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#262626',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#8E8E8E',
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 10,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBDBDB',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#262626',
    marginBottom: 16,
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#E1306C', // Color característico de Instagram
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonDisabled: {
    backgroundColor: '#FFA2C3',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    marginTop: 40,
    padding: 10,
  },
  logoutButtonText: {
    color: '#ED4956',
    fontSize: 14,
    fontWeight: '500',
  },
});