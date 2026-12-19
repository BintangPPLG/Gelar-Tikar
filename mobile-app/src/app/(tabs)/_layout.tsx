import { Redirect } from 'expo-router';
import Tabs from 'expo-router/js-tabs';
import { ColorValue, Text } from 'react-native';
import { useAuth } from '../../lib/auth';
import { C } from '../../components/ui';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { user, ready } = useAuth();
  if (ready && !user) return <Redirect href="/login" />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.feltDeep },
        headerTintColor: C.chalk,
        tabBarStyle: { backgroundColor: C.feltDeep, borderTopColor: C.feltLine },
        tabBarActiveTintColor: C.chalk,
        tabBarInactiveTintColor: C.chalkDim,
        sceneStyle: { backgroundColor: C.felt },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Acara', tabBarIcon: icon('♪') }} />
      <Tabs.Screen name="orders" options={{ title: 'Pesanan saya', tabBarIcon: icon('▤') }} />
      <Tabs.Screen name="account" options={{ title: 'Akun', tabBarIcon: icon('●') }} />
    </Tabs>
  );
}
