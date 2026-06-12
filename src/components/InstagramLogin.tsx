import React, { useRef } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';

interface InstagramLoginProps {
  onSessionCaptured: (cookies: string) => void;
}

export const InstagramLogin: React.FC<InstagramLoginProps> = ({ onSessionCaptured }) => {
  const webViewRef = useRef<WebView>(null);

  // Código JS que se ejecuta dentro de la página web para leer las cookies
  // y enviarlas de vuelta a React Native mediante window.ReactNativeWebView.postMessage
  const jsToInject = `
    (function() {
      // Intentar enviar las cookies cada vez que cambie algo en el DOM o tras el login
      if (document.cookie && document.cookie.includes('sessionid')) {
        window.ReactNativeWebView.postMessage(document.cookie);
      }
    })();
    true; // Requerido por la propiedad injectedJavaScript
  `;

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    // Monitoreamos la URL. Si el usuario llega al feed o a páginas internas,
    // significa que el inicio de sesión fue exitoso.
    if (
      navState.url.includes('instagram.com/feed/') || 
      navState.url.includes('instagram.com/accounts/') ||
      navState.url === 'https://www.instagram.com/'
    ) {
      // Forzamos la ejecución del script para extraer las cookies actuales
      webViewRef.current?.injectJavaScript(jsToInject);
    }
  };

  const handleMessage = (event: any) => {
    const cookies = event.nativeEvent.data;

    // Verificamos que la cookie crítica 'sessionid' esté presente antes de guardarla
    if (cookies && cookies.includes('sessionid')) {
      onSessionCaptured(cookies);
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ uri: 'https://www.instagram.com/accounts/login/' }}
        userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
        sharedCookiesEnabled={true}
        thirdPartyCookiesEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        renderLoading={() => (
          <ActivityIndicator size="large" color="#E1306C" style={styles.loader} />
        )}
        injectedJavaScript={jsToInject}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleMessage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loader: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -25 }, { translateY: -25 }],
  },
}); 