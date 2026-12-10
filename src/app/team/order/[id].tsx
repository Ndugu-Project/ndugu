import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';

import { OrderTimeline, StatusBadge } from '@/components/shop';
import { Button, Card, Chip, Divider, Empty, Header, KeyValue, Notice, Row, Screen } from '@/components/ui';
import type { OrderStatus, TeamRole } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';
import { formatDateTime, formatQty, formatXOF, paymentLabel, statusLabel } from '@/utils/format';

// Qui peut faire passer la commande à quel statut (section 5.4)
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string; roles: TeamRole[] }>> = {
  paid: { to: 'preparing', label: 'Commencer la préparation', roles: ['admin', 'preparateur'] },
  preparing: { to: 'ready', label: 'Marquer « Prête »', roles: ['admin', 'preparateur'] },
  ready: { to: 'delivering', label: 'Départ en livraison', roles: ['admin', 'livreur'] },
  delivering: { to: 'delivered', label: 'Marquer « Livrée »', roles: ['admin', 'livreur'] },
};

export default function TeamOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, setOrderStatus, teamRole, drivers, assignDriver } = useApp();
  const [problem, setProblem] = useState('');
  const [showProblem, setShowProblem] = useState(false);
  const [slip, setSlip] = useState(false);
  const order = orders.find((o) => o.id === id);
  const role = teamRole ?? 'admin';

  if (!order)
    return (
      <Screen>
        <Header title="" onBack={() => router.back()} />
        <Empty icon="receipt-outline" title="Commande introuvable" />
      </Screen>
    );

  const next = NEXT[order.status];
  const closed = ['delivered', 'cancelled'].includes(order.status);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title={order.number} onBack={() => router.back()} />
      <Card style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <StatusBadge status={order.status} />
          <Text style={font.small}>{formatDateTime(order.createdAt)}</Text>
        </Row>
        <Text style={[font.h3, { marginTop: space.sm }]}>{order.customerName}</Text>
        <Pressable onPress={() => Linking.openURL(`tel:+221${order.customerPhone.replace(/\s/g, '')}`)}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>📞 +221 {order.customerPhone}</Text>
        </Pressable>
        <Text style={font.body}>
          {order.zoneName} · {order.address.street}
        </Text>
        <Text style={font.small}>Repère : {order.address.landmark}</Text>
        <Text style={[font.body, { fontWeight: '700', marginTop: 4 }]}>🕒 {order.slotLabel}</Text>
        <Text style={font.small}>
          {formatXOF(order.total)} · {paymentLabel[order.paymentMethod]}
        </Text>
      </Card>

      {order.status === 'problem' && order.problemNote ? <View style={{ marginTop: space.md }}><Notice tone="danger" text={`Problème : ${order.problemNote}`} /></View> : null}

      <View style={{ gap: space.sm, marginTop: space.md }}>
        {next && next.roles.includes(role) ? <Button title={next.label} icon="arrow-forward-circle" onPress={() => setOrderStatus(order.id, next.to)} /> : null}
        {order.status === 'problem' && role === 'admin' ? (
          <Row style={{ gap: space.sm }}>
            <Button small style={{ flex: 1 }} title="Nouvelle tentative" onPress={() => setOrderStatus(order.id, 'ready', 'Nouvelle tentative de livraison')} />
            <Button small style={{ flex: 1 }} variant="danger" title="Annuler" onPress={() => setOrderStatus(order.id, 'cancelled', 'Annulée après problème')} />
          </Row>
        ) : null}
        <Button variant="outline" icon="print-outline" title={slip ? 'Masquer le bon de préparation' : 'Bon de préparation'} onPress={() => setSlip(!slip)} />
      </View>

      {slip ? (
        <Card style={{ marginTop: space.md, borderStyle: 'dashed', borderColor: colors.textMuted }}>
          <Text style={[font.h3, { textAlign: 'center' }]}>BON DE PRÉPARATION</Text>
          <Text style={[font.small, { textAlign: 'center', marginBottom: space.md }]}>
            {order.number} · {order.slotLabel}
          </Text>
          {order.lines.map((l) => (
            <Row key={l.productId} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border, gap: space.md }}>
              <Text style={{ fontSize: 18 }}>☐</Text>
              <Text style={[font.body, { flex: 1 }]}>{l.name}</Text>
              <Text style={[font.body, { fontWeight: '700' }]}>
                {formatQty(l.quantity)} {l.unit}
              </Text>
            </Row>
          ))}
          <Text style={[font.small, { marginTop: space.md }]}>
            Client : {order.customerName} · {order.zoneName}
          </Text>
        </Card>
      ) : null}

      {role === 'admin' && ['ready', 'delivering'].includes(order.status) ? (
        <Card style={{ marginTop: space.md }}>
          <Text style={[font.h3, { marginBottom: space.sm }]}>Livreur</Text>
          <Row style={{ flexWrap: 'wrap', gap: space.sm }}>
            {drivers.map((d) => (
              <Chip key={d.id} label={`${d.name}${d.available ? '' : ' (indispo)'}`} active={order.driverId === d.id} onPress={() => assignDriver(order.id, order.driverId === d.id ? undefined : d.id)} />
            ))}
          </Row>
        </Card>
      ) : null}

      <Card style={{ marginTop: space.md }}>
        <Text style={[font.h3, { marginBottom: space.sm }]}>Articles</Text>
        {order.lines.map((l) => (
          <KeyValue key={l.productId} k={`${l.emoji} ${l.name} × ${formatQty(l.quantity)}`} v={formatXOF(l.unitPrice * l.quantity)} />
        ))}
        <Divider />
        <KeyValue k="Livraison" v={formatXOF(order.deliveryFee)} />
        <KeyValue k="Total" v={formatXOF(order.total)} bold />
      </Card>

      <Card style={{ marginTop: space.md }}>
        <Text style={[font.h3, { marginBottom: space.lg }]}>Historique</Text>
        <OrderTimeline order={order} />
        {order.history.map((h, i) => (
          <Text key={i} style={font.tiny}>
            {formatDateTime(h.at)} — {statusLabel[h.status]}
            {h.note ? ` (${h.note})` : ''}
          </Text>
        ))}
      </Card>

      {!closed && order.status !== 'problem' ? (
        <View style={{ gap: space.sm, marginTop: space.xl }}>
          {showProblem ? (
            <Card>
              <Text style={[font.body, { fontWeight: '600', marginBottom: space.sm }]}>Décrire le problème</Text>
              <Row style={{ flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm }}>
                {['Produit manquant', 'Client injoignable', 'Paiement litigieux'].map((t) => (
                  <Chip key={t} label={t} active={problem === t} onPress={() => setProblem(t)} />
                ))}
              </Row>
              <TextInput value={problem} onChangeText={setProblem} placeholder="Précisions…" style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 10, marginBottom: space.sm }} />
              <Button small variant="danger" title="Déclarer le problème" disabled={!problem.trim()} onPress={() => { setOrderStatus(order.id, 'problem', problem.trim()); setShowProblem(false); }} />
            </Card>
          ) : (
            <Button variant="ghost" icon="alert-circle-outline" title="Signaler un problème" onPress={() => setShowProblem(true)} />
          )}
          {role === 'admin' ? (
            <Button variant="danger" icon="close-circle-outline" title="Annuler la commande" onPress={() => confirmAction('Annuler cette commande ?', 'Le stock réservé sera libéré.', () => setOrderStatus(order.id, 'cancelled', 'Annulée par l’administratrice'), 'Annuler')} />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}
