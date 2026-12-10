import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';

import { useApp } from '@/store/AppStore';
import { colors } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
function icon(name: IconName, active: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={(color as string) ?? colors.textMuted} size={size ?? 22} />;
  };
}

export default function TabsLayout() {
  const { user, cartCount } = useApp();
  if (!user) return <Redirect href="/(auth)/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', paddingBottom: 6 },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="catalogue" options={{ title: 'Catalogue', tabBarIcon: icon('grid-outline', 'grid') }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Panier',
          tabBarIcon: icon('basket-outline', 'basket'),
          tabBarBadge: cartCount > 0 ? (cartCount > 99 ? '99+' : Math.ceil(cartCount)) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: '#fff', fontSize: 10 },
        }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Commandes', tabBarIcon: icon('receipt-outline', 'receipt') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
