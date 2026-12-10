import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { OrderRow } from '@/components/shop';
import { goTeamHome } from '@/components/team';
import { Card, Header, Row, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { formatXOF } from '@/utils/format';

export default function Customers() {
  const { orders } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const customers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; count: number; spent: number }>();
    orders.forEach((o) => {
      const c = map.get(o.customerPhone) ?? { name: o.customerName, phone: o.customerPhone, count: 0, spent: 0 };
      c.count++;
      if (!['pending_payment', 'cancelled'].includes(o.status)) c.spent += o.total;
      map.set(o.customerPhone, c);
    });
    return [...map.values()].sort((a, b) => b.spent - a.spent);
  }, [orders]);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Clients" onBack={goTeamHome} />
      <View style={{ gap: space.md }}>
        {customers.map((c) => (
          <Card key={c.phone}>
            <Pressable onPress={() => setOpen(open === c.phone ? null : c.phone)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <Text style={font.h3}>{c.name}</Text>
                  <Text style={font.small}>+221 {c.phone}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontWeight: '800', color: colors.primaryDark }}>{formatXOF(c.spent)}</Text>
                  <Text style={font.tiny}>{c.count} commande(s)</Text>
                </View>
              </Row>
            </Pressable>
            {open === c.phone ? (
              <View style={{ marginTop: space.md }}>
                {orders
                  .filter((o) => o.customerPhone === c.phone)
                  .map((o) => (
                    <OrderRow key={o.id} order={o} onPress={() => router.push(`/team/order/${o.id}`)} />
                  ))}
                <Text style={[font.tiny, { color: colors.danger }]}>Blocage du compte : disponible avec l’API.</Text>
              </View>
            ) : null}
          </Card>
        ))}
      </View>
    </Screen>
  );
}
