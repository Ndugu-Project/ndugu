import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { QtyStepper } from '@/components/shop';
import { Button, Card, Divider, Empty, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { MIN_ORDER_AMOUNT } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';
import { formatXOF } from '@/utils/format';

export default function Cart() {
  const { cartDetailed, setCartQty, removeFromCart, clearCart, subtotal, deliveryFee, discount, total, cartUnavailable, availability } = useApp();

  if (!cartDetailed.length)
    return (
      <Screen>
        <Text style={[font.h1, { marginTop: space.md }]}>Panier</Text>
        <Empty icon="basket-outline" title="Votre panier est vide" text="Ajoutez des légumes frais ou un pack recette." action="Découvrir le catalogue" onAction={() => router.push('/(tabs)/catalogue')} />
      </Screen>
    );

  const belowMin = subtotal < MIN_ORDER_AMOUNT;

  return (
    <Screen
      footer={
        <Button
          title={`Commander · ${formatXOF(total)}`}
          variant="accent"
          icon="arrow-forward"
          disabled={cartUnavailable.length > 0 || belowMin}
          onPress={() => router.push('/checkout')}
        />
      }>
      <Row style={{ justifyContent: 'space-between', marginTop: space.md, marginBottom: space.lg }}>
        <Text style={font.h1}>Panier</Text>
        <Pressable onPress={() => confirmAction('Vider le panier ?', 'Tous les articles seront retirés.', clearCart, 'Vider')}>
          <Text style={{ color: colors.danger, fontWeight: '600' }}>Vider</Text>
        </Pressable>
      </Row>

      {cartUnavailable.length ? (
        <View style={{ marginBottom: space.md, gap: space.sm }}>
          <Notice tone="danger" text={`Certains articles ne sont plus disponibles : ${cartUnavailable.map((l) => l.product.name).join(', ')}.`} />
          <Button small variant="danger" title="Retirer les articles indisponibles" onPress={() => cartUnavailable.forEach((l) => removeFromCart(l.productId))} />
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        {cartDetailed.map((l) => {
          const a = availability(l.product);
          const unavailable = cartUnavailable.some((u) => u.productId === l.productId);
          return (
            <View key={l.productId} style={[styles.line, unavailable && { borderColor: colors.danger }]}>
              <Pressable onPress={() => router.push(`/product/${l.productId}`)} style={[styles.thumb, { backgroundColor: l.product.tint }]}>
                <Text style={{ fontSize: 30 }}>{l.product.emoji}</Text>
              </Pressable>
              <View style={{ flex: 1, gap: 4 }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text style={[font.body, { fontWeight: '600', flex: 1 }]} numberOfLines={1}>
                    {l.product.name}
                  </Text>
                  <Pressable onPress={() => removeFromCart(l.productId)} hitSlop={8} accessibilityLabel="Supprimer">
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </Row>
                <Text style={font.small}>
                  {formatXOF(l.product.price)} / {l.product.unit}
                  {unavailable ? (a === 'rupture' ? ' · rupture' : ` · stock : ${l.product.stock}`) : ''}
                </Text>
                <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                  <QtyStepper compact value={l.quantity} onChange={(v) => setCartQty(l.productId, v)} max={l.product.stock} />
                  <Text style={{ fontWeight: '700', color: colors.primaryDark }}>{formatXOF(l.product.price * l.quantity)}</Text>
                </Row>
              </View>
            </View>
          );
        })}
      </View>

      <Card style={{ marginTop: space.xl }}>
        <KeyValue k="Sous-total" v={formatXOF(subtotal)} />
        <KeyValue k="Frais de livraison (forfait)" v={formatXOF(deliveryFee)} />
        {discount ? <KeyValue k="Réduction" v={`− ${formatXOF(discount)}`} /> : null}
        <Divider />
        <KeyValue k="Total à payer" v={formatXOF(total)} bold />
      </Card>
      {belowMin ? <Notice tone="warning" text={`Montant minimum de commande : ${formatXOF(MIN_ORDER_AMOUNT)}.`} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  thumb: { width: 72, height: 72, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
