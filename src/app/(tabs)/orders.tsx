import { router } from 'expo-router';
import { Text } from 'react-native';

import { OrderRow } from '@/components/shop';
import { Empty, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { font, space } from '@/theme';

export default function Orders() {
  const { myOrders } = useApp();
  const current = myOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const past = myOrders.filter((o) => ['delivered', 'cancelled'].includes(o.status));
  return (
    <Screen>
      <Text style={[font.h1, { marginTop: space.md, marginBottom: space.lg }]}>Mes commandes</Text>
      {!myOrders.length ? (
        <Empty icon="receipt-outline" title="Aucune commande pour l’instant" text="Vos commandes apparaîtront ici." action="Faire mes courses" onAction={() => router.push('/(tabs)/catalogue')} />
      ) : null}
      {current.length ? <Text style={[font.h3, { marginBottom: space.sm }]}>En cours</Text> : null}
      {current.map((o) => (
        <OrderRow key={o.id} order={o} onPress={() => router.push(`/order/${o.id}`)} />
      ))}
      {past.length ? <Text style={[font.h3, { marginTop: space.lg, marginBottom: space.sm }]}>Historique</Text> : null}
      {past.map((o) => (
        <OrderRow key={o.id} order={o} onPress={() => router.push(`/order/${o.id}`)} />
      ))}
    </Screen>
  );
}
