import React, { useMemo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { buildCheckoutHtml, isAppLink, parseCheckoutMessage, type CheckoutOptions, type CheckoutResult } from '../services/razorpay';

// Phone version of Razorpay's checkout: shows it in a web view that fills this component and reports the answer.
// (The browser version, RazorpayCheckout.web.tsx, opens Razorpay's window over the page instead.)

export default function RazorpayCheckout({ options, onResult }: {
  options: CheckoutOptions;
  onResult: (result: CheckoutResult) => void;
}) {
  const html = useMemo(() => buildCheckoutHtml(options), [options]);
  return (
    <View style={styles.fill}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.fill}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        onMessage={(e) => onResult(parseCheckoutMessage(e.nativeEvent.data))}
        onError={() => onResult({ type: 'error', message: 'The payment window could not be opened. Please check your internet connection and try again.' })}
        onShouldStartLoadWithRequest={(req) => {
          if (isAppLink(req.url)) {
            Linking.openURL(req.url).catch(() => undefined); // upi://, intent:// ... open the customer's UPI app
            return false;
          }
          return true;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: '#fff' } });
