import React, { useRef } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import CookieManager from '@react-native-cookies/cookies';

interface InstagramLoginProps {
  onSessionCaptured: (cookies: string) => void;
}

const injectedJavaScript = `
(function() {
  function sendNavigationEvent() {
    try {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'navigation', href: window.location.href }));
    } catch (e) {
      // Ignorar errores de posteo
    }
  }

  function wrapHistoryMethod(method) {
    const original = window.history[method];
    return function() {
      const result = original.apply(this, arguments);
      sendNavigationEvent();
      return result;
    };
  }

  window.history.pushState = wrapHistoryMethod('pushState');
  window.history.replaceState = wrapHistoryMethod('replaceState');
  window.addEventListener('popstate', sendNavigationEvent);
  document.addEventListener('visibilitychange', sendNavigationEvent);
  window.addEventListener('focus', sendNavigationEvent);
  sendNavigationEvent();
})();
true;
`;

export const InstagramLogin: React.FC<InstagramLoginProps> = ({ onSessionCaptured }) => {
  const webViewRef = useRef<WebView>(null);

  const checkSessionCookie = async () => {
    try {
      const urlsToCheck = ['https://www.instagram.com', 'https://instagram.com'];
      for (const url of urlsToCheck) {
        const cookies = await CookieManager.get(url);
        const sessionCookie = cookies?.sessionid?.value;

        if (sessionCookie) {
          onSessionCaptured(`sessionid=${sessionCookie}`);
          return;
        }
      }

      const allCookies = await CookieManager.getAll();
      const sessionValue = Object.values(allCookies).find(
        (cookie: any) => cookie.name === 'sessionid'
      )?.value;

      if (sessionValue) {
        onSessionCaptured(`sessionid=${sessionValue}`);
      }
    } catch (error) {
      console.warn('[InstagramLogin] Error leyendo cookies:', error);
    }
  };

  const handleMessage = (event: any) => {
    const data = event.nativeEvent.data;

    if (typeof data !== 'string') {
      return;
    }

    try {
      const parsed = JSON.parse(data);
      if (parsed?.type === 'navigation') {
        checkSessionCookie();
      }
    } catch {
      if (data.includes('sessionid')) {
        onSessionCaptured(data);
      }
    }
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    const url = navState.url.toLowerCase();
    const isInstagramHost = url.includes('instagram.com');
    const isLoggedInPath =
      url.includes('instagram.com/feed') ||
      url === 'https://www.instagram.com/' ||
      url.includes('instagram.com/accounts/onetap/') ||
      url.includes('instagram.com/direct/inbox') ||
      url.includes('instagram.com/stories');

    if (isInstagramHost && (isLoggedInPath || !url.includes('/accounts/login'))) {
      checkSessionCookie();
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
        injectedJavaScript={injectedJavaScript}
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