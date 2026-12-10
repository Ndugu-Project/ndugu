import { Redirect } from 'expo-router';

import { useApp } from '@/store/AppStore';

export default function Index() {
  const { user } = useApp();
  return <Redirect href={user ? '/(tabs)' : '/(auth)/welcome'} />;
}
