import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';

import { StatusBadge } from '@/components/shop';
import { Button, Card, Chip, Empty, Header, Row, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { formatXOF, paymentLabel } from '@/utils/format';

/** Écran livreur simplifié, utilisable sur téléphone. */
export default function DriverScreen() {
  const { orders, drivers, currentDriverId, setCurrentDriver, setOrderStatus, teamRole, setTeamRole } = useApp();
  const [problemFor, setProblemFor] = useState<string | null>(null);
  const driver = drivers.find((d) => d.id === currentDriverId) ?? drivers[0];
  const stops = orders
    .filter((o) => o.driverId === driver.id && ['ready', 'delivering'].includes(o.status))
    .sort((a, b) => (a.stopIndex ?? 99) - (b.stopIndex ?? 99) || a.slot.start - b.slot.start);
  const done = orders.filter((o) => o.driverId === driver.id && o.status === 'delivered').length;

  const openMaps = (q: string) => {
    const query = encodeURIComponent(`${q}, Dakar, Sénégal`);
    Linking.openURL(Platform.OS === 'ios' ? `maps:0,0?q=${query}` : `https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  const exit = () => {
    if (teamRole === 'livreur') {
      setTeamRole(null);
      router.replace('/team');
    } else router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Ma tournée" onBack={exit} />
      <Row style={{ gap: space.sm, flexWrap: 'wrap', marginBottom: space.md }}>
        {drivers.map((d) => (
          <Chip key={d.id} label={d.name} active={d.id === driver.id} onPress={() => setCurrentDriver(d.id)} />
        ))}
      </Row>
      <Text style={font.small}>
        {stops.length} arrêt(s) restant(s) · {done} livrée(s)
      </Text>

      {!stops.length ? (
        <Empty icon="bicycle-outline" title="Aucune livraison" text="Les commandes vous seront affectées depuis le back-office." />
      ) : (
        <View style={{ gap: space.md, marginTop: space.md }}>
          {stops.map((o, i) => (
            <Card key={o.id} style={i === 0 ? { borderColor: colors.accent, borderWidth: 2 } : undefined}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={font.h3}>
                  Arrêt {o.stopIndex ?? i + 1} · {o.zoneName}
                </Text>
                <StatusBadge status={o.status} />
              </Row>
              <Text style={[font.body, { marginTop: 6, fontWeight: '600' }]}>{o.customerName}</Text>
              <Text style={font.body}>{o.address.street}</Text>
              <Text style={font.small}>Repère : {o.address.landmark}</Text>
              <Text style={[font.small, { marginTop: 4 }]}>
                🕒 {o.slotLabel} · {formatXOF(o.total)} (payé {paymentLabel[o.paymentMethod]})
              </Text>
              <Row style={{ gap: space.sm, marginTop: space.md }}>
                <Button small variant="outline" icon="navigate-outline" title="Itinéraire" style={{ flex: 1 }} onPress={() => openMaps(`${o.address.street}, ${o.zoneName}`)} />
                <Button small variant="outline" icon="call-outline" title="Appeler" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:+221${o.address.phone.replace(/\s/g, '')}`)} />
              </Row>
              <View style={{ marginTop: space.sm, gap: space.sm }}>
                {o.status === 'ready' ? (
                  <Button title="Je pars livrer" icon="bicycle" onPress={() => setOrderStatus(o.id, 'delivering')} />
                ) : (
                  <Button title="Marquer « Livrée »" variant="accent" icon="checkmark-done" onPress={() => setOrderStatus(o.id, 'delivered')} />
                )}
                {problemFor === o.id ? (
                  <Row style={{ gap: space.sm, flexWrap: 'wrap' }}>
                    {['Client injoignable', 'Adresse introuvable', 'Colis refusé'].map((t) => (
                      <Chip key={t} label={t} onPress={() => { setOrderStatus(o.id, 'problem', t); setProblemFor(null); }} />
                    ))}
                  </Row>
                ) : (
                  <Button small variant="ghost" icon="alert-circle-outline" title="Déclarer un problème" onPress={() => setProblemFor(o.id)} />
                )}
              </View>
            </Card>
          ))}
        </View>
      )}
      <Row style={{ gap: 6, marginTop: space.xl, justifyContent: 'center' }}>
        <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
        <Text style={font.tiny}>Position en temps réel : à décider (hors MVP)</Text>
      </Row>
    </Screen>
  );
}
