import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';
import { C, Loading } from '../components/ui';

/** Pintu masuk: sudah login → tab Acara, belum → layar masuk. */
export default function Index() {
  const { user, ready } = useAuth();
  if (!ready)
    return (
      <View style={{ flex: 1, backgroundColor: C.felt, justifyContent: 'center' }}>
        <Loading light />
      </View>
    );
  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}
