import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput } from 'react-native';

import { OrderRow } from '@/components/shop';
import { goTeamHome } from '@/components/team';
import { Chip, Empty, Header, Screen } from '@/components/ui';
import { zones } from '@/data/mock';
import type { OrderStatus } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { statusLabel } from '@/utils/format';

const FILTERS: (OrderStatus | 'all')[] = ['all', 'paid', 'preparing', 'ready', 'delivering', 'pending_payment', 'delivered', 'problem', 'cancelled'];

export default function TeamOrders() {
  const { orders } = useApp();
  const [status, setStatus] = useState<OrderStatus | 'all'>('all');
  const [zone, setZone] = useState<string>('all');
  const [q, setQ] = useState('');
  const list = orders
    .filter((o) => status === 'all' || o.status === status)
    .filter((o) => zone === 'all' || o.address.zoneId === zone)
    .filter((o) => !q || `${o.number} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Commandes" onBack={goTeamHome} />
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="N° de commande, client, téléphone…"
        placeholderTextColor={colors.textMuted}
        style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 15 }}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: space.md }}>
        {FILTERS.map((f) => (
          <Chip
            key={f}
            label={`${f === 'all' ? 'Toutes' : statusLabel[f]} (${orders.filter((o) => f === 'all' || o.status === f).length})`}
            active={status === f}
            onPress={() => setStatus(f)}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}>
        <Chip label="Toutes zones" active={zone === 'all'} onPress={() => setZone('all')} />
        {zones.filter((z) => z.served).map((z) => (
          <Chip key={z.id} label={z.name} active={zone === z.id} onPress={() => setZone(z.id)} />
        ))}
      </ScrollView>
      <Text style={[font.small, { marginBottom: space.sm }]}>{list.length} commande(s)</Text>
      {list.length ? list.map((o) => <OrderRow key={o.id} order={o} showCustomer onPress={() => router.push(`/team/order/${o.id}`)} />) : <Empty icon="receipt-outline" title="Aucune commande" />}
    </Screen>
  );
}
