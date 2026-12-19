import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../lib/auth';
import { C } from '../components/ui';

/** Navigasi utama: layar masuk/daftar, tab (Acara, Pesanan, Akun), lalu layar detail. */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.feltDeep },
            headerTintColor: C.chalk,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: C.felt },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ title: 'Daftar akun' }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="event/[id]" options={{ title: 'Detail acara' }} />
          <Stack.Screen name="book/[tierId]" options={{ title: 'Pesan tiket' }} />
          <Stack.Screen name="order/[code]" options={{ title: 'Detail pesanan' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
