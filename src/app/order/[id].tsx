import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';

import { OrderTimeline, StatusBadge } from '@/components/shop';
import { Button, Card, Divider, Empty, Header, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { confirmAction, info } from '@/utils/confirm';
import { CLIENT_CANCELLABLE, formatDateTime, formatQty, formatXOF, paymentLabel } from '@/utils/format';

const SUPPORT_PHONE = '+221770000000';

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, setOrderStatus, reorder, drivers } = useApp();
  const order = orders.find((o) => o.id === id);

  if (!order)
    return (
      <Screen>
        <Header title="" onBack={() => router.back()} />
        <Empty icon="receipt-outline" title="Commande introuvable" />
      </Screen>
    );

  const canCancel = CLIENT_CANCELLABLE.includes(order.status);
  const driver = drivers.find((d) => d.id === order.driverId);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/orders'));

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title={order.number} onBack={goBack} />

      <Card style={{ gap: space.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <StatusBadge status={order.status} />
          <Text style={font.small}>{formatDateTime(order.createdAt)}</Text>
        </Row>
        <Row style={{ gap: space.sm, marginTop: space.sm }}>
          <Ionicons name="time-outline" size={18} color={colors.primary} />
          <Text style={font.body}>
            Livraison prévue : <Text style={{ fontWeight: '700' }}>{order.slotLabel}</Text>
          </Text>
        </Row>
        {order.status === 'delivering' && driver ? (
          <Row style={{ gap: space.sm }}>
            <Ionicons name="bicycle-outline" size={18} color={colors.primary} />
            <Text style={font.body}>Votre livreur : {driver.name}</Text>
          </Row>
        ) : null}
      </Card>

      {order.status === 'pending_payment' ? (
        <View style={{ marginTop: space.md, gap: space.sm }}>
          <Notice tone="warning" text="Paiement non confirmé. Finalisez-le pour lancer la préparation." />
          <Button title={`Payer ${formatXOF(order.total)}`} variant="accent" onPress={() => router.push(`/payment/${order.id}`)} />
        </View>
      ) : null}

      <Card style={{ marginTop: space.md }}>
        <Text style={[font.h3, { marginBottom: space.lg }]}>Suivi</Text>
        <OrderTimeline order={order} />
      </Card>

      <Card style={{ marginTop: space.md }}>
        <Text style={[font.h3, { marginBottom: space.sm }]}>Articles</Text>
        {order.lines.map((l) => (
          <KeyValue key={l.productId} k={`${l.emoji} ${l.name} × ${formatQty(l.quantity)} ${l.unit}`} v={formatXOF(l.unitPrice * l.quantity)} />
        ))}
        <Divider />
        <KeyValue k="Sous-total" v={formatXOF(order.subtotal)} />
        <KeyValue k="Livraison" v={formatXOF(order.deliveryFee)} />
        <KeyValue k="Total" v={formatXOF(order.total)} bold />
        <Text style={[font.small, { marginTop: space.sm }]}>Payé via {paymentLabel[order.paymentMethod]}</Text>
      </Card>

      <Card style={{ marginTop: space.md }}>
        <Text style={[font.h3, { marginBottom: space.sm }]}>Adresse</Text>
        <Text style={font.body}>
          {order.address.label} · {order.zoneName}
        </Text>
        <Text style={font.small}>{order.address.street}</Text>
        <Text style={font.small}>Repère : {order.address.landmark}</Text>
        {order.address.details ? <Text style={font.small}>{order.address.details}</Text> : null}
      </Card>

      <View style={{ gap: space.sm, marginTop: space.xl }}>
        {order.status === 'delivered' || order.status === 'cancelled' ? (
          <Button
            title="Recommander"
            icon="refresh"
            onPress={() => {
              const n = reorder(order.id);
              if (n) router.push('/(tabs)/cart');
              else info('Indisponible', 'Les produits de cette commande ne sont plus disponibles.');
            }}
          />
        ) : null}
        <Button variant="outline" icon="call-outline" title="Contacter le service client" onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)} />
        <Button variant="ghost" icon="logo-whatsapp" title="Écrire sur WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_PHONE.replace('+', '')}?text=${encodeURIComponent(`Bonjour, au sujet de ma commande ${order.number}`)}`)} />
        {canCancel ? (
          <Button
            variant="danger"
            icon="close-circle-outline"
            title="Annuler la commande"
            onPress={() =>
              confirmAction(
                'Annuler la commande ?',
                order.status === 'pending_payment' ? 'La commande sera annulée.' : 'Vous serez remboursé selon nos conditions.',
                () => setOrderStatus(order.id, 'cancelled', 'Annulée par le client'),
                'Annuler la commande',
              )
            }
          />
        ) : null}
      </View>
    </Screen>
  );
}
