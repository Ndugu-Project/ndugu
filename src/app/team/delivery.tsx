import { router } from 'expo-router';
import { Pressable, Switch, Text, View } from 'react-native';

import { StatusBadge } from '@/components/shop';
import { goTeamHome } from '@/components/team';
import { Button, Card, Empty, Header, Notice, Row, Screen, SectionTitle } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { formatXOF } from '@/utils/format';

export default function TeamDelivery() {
  const { orders, drivers, autoAssign, toggleDriver, assignDriver } = useApp();
  const unassigned = orders.filter((o) => o.status === 'ready' && !o.driverId).sort((a, b) => a.slot.start - b.slot.start);
  const active = (dId: string) =>
    orders
      .filter((o) => o.driverId === dId && ['ready', 'delivering'].includes(o.status))
      .sort((a, b) => (a.stopIndex ?? 99) - (b.stopIndex ?? 99) || a.slot.start - b.slot.start);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Livraisons & tournées" onBack={goTeamHome} />

      <SectionTitle title={`À affecter (${unassigned.length})`} />
      {unassigned.length ? (
        <>
          {unassigned.map((o) => (
            <Pressable key={o.id} onPress={() => router.push(`/team/order/${o.id}`)} style={{ padding: space.md, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, marginBottom: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[font.body, { fontWeight: '700' }]}>{o.number}</Text>
                <Text style={font.small}>{o.slotLabel}</Text>
              </Row>
              <Text style={font.small}>
                {o.zoneName} · {o.customerName}
              </Text>
            </Pressable>
          ))}
          <Button title="Proposer l’affectation" icon="git-network-outline" onPress={autoAssign} style={{ marginTop: space.sm }} />
          <Text style={[font.tiny, { marginTop: 6 }]}>Version simple : regroupement par zone puis tri par créneau. Modifiable à la main ensuite.</Text>
        </>
      ) : (
        <Notice tone="success" text="Toutes les commandes prêtes sont affectées." />
      )}

      <SectionTitle title="Livreurs" />
      <View style={{ gap: space.md }}>
        {drivers.map((d) => {
          const stops = active(d.id);
          return (
            <Card key={d.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <Text style={font.h3}>{d.name}</Text>
                  <Text style={font.small}>
                    {d.phone} · {stops.length}/{d.capacity} arrêts
                  </Text>
                </View>
                <Row style={{ gap: 6 }}>
                  <Text style={font.small}>{d.available ? 'Disponible' : 'Indispo'}</Text>
                  <Switch value={d.available} onValueChange={() => toggleDriver(d.id)} trackColor={{ true: colors.primary, false: colors.border }} />
                </Row>
              </Row>
              {stops.length ? (
                <View style={{ marginTop: space.md, gap: space.sm }}>
                  {stops.map((o, i) => (
                    <Row key={o.id} style={{ gap: space.md }}>
                      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{o.stopIndex ?? i + 1}</Text>
                      </View>
                      <Pressable style={{ flex: 1 }} onPress={() => router.push(`/team/order/${o.id}`)}>
                        <Text style={[font.body, { fontWeight: '600' }]}>
                          {o.number} · {o.zoneName}
                        </Text>
                        <Text style={font.tiny}>
                          {o.slotLabel} · {formatXOF(o.total)}
                        </Text>
                      </Pressable>
                      <StatusBadge status={o.status} />
                      {o.status === 'ready' ? (
                        <Pressable onPress={() => assignDriver(o.id, undefined)} hitSlop={8}>
                          <Text style={{ color: colors.danger, fontWeight: '700' }}>✕</Text>
                        </Pressable>
                      ) : null}
                    </Row>
                  ))}
                </View>
              ) : (
                <Text style={[font.small, { marginTop: space.sm }]}>Aucune livraison affectée</Text>
              )}
            </Card>
          );
        })}
      </View>
      {!drivers.length ? <Empty icon="bicycle-outline" title="Aucun livreur" /> : null}
    </Screen>
  );
}
