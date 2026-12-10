import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Divider, Header, KeyValue, Notice, Row, Screen } from '@/components/ui';
import { buildSlots, zones } from '@/data/mock';
import type { PaymentMethod } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { formatXOF, paymentColor, paymentLabel } from '@/utils/format';

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Row style={{ gap: space.sm, marginBottom: space.md }}>
        <View style={styles.stepN}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{n}</Text>
        </View>
        <Text style={font.h3}>{title}</Text>
      </Row>
      {children}
    </View>
  );
}

export default function Checkout() {
  const { addresses, cartDetailed, subtotal, deliveryFee, discount, total, placeOrder } = useApp();
  const [addressId, setAddressId] = useState(addresses.find((a) => a.isDefault)?.id);
  const slots = useMemo(() => buildSlots(), []);
  const [day, setDay] = useState<'today' | 'tomorrow'>(slots.some((s) => s.day === 'today') ? 'today' : 'tomorrow');
  const [slotId, setSlotId] = useState<string>();
  const [method, setMethod] = useState<PaymentMethod>('wave');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Par défaut : l'adresse choisie, sinon l'adresse par défaut (ex. juste créée)
  const address = addresses.find((a) => a.id === addressId) ?? addresses.find((a) => a.isDefault);
  const zone = zones.find((z) => z.id === address?.zoneId);
  // Un créneau complet n'est plus proposé
  const daySlots = slots.filter((s) => s.day === day && !s.full);
  const slot = slots.find((s) => s.id === slotId);

  const submit = () => {
    setError(null);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const res = placeOrder({ addressId: address?.id, slot, paymentMethod: method });
      if (res.ok) {
        router.dismissAll();
        router.push(`/payment/${res.order.id}`);
        return;
      }
      setError(
        {
          empty: 'Votre panier est vide.',
          address: 'Choisissez une adresse de livraison.',
          zone: 'Cette adresse est hors de notre zone de livraison pour le moment.',
          slot: 'Choisissez un créneau de livraison.',
          stock: `Produit(s) devenu(s) indisponible(s) : ${res.unavailable?.join(', ')}. Retournez au panier pour les retirer.`,
          min: 'Montant minimum non atteint.',
        }[res.reason],
      );
    }, 500);
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={<Button title={`Payer ${formatXOF(total)}`} variant="accent" icon="lock-closed" loading={loading} disabled={!address || !slot || !zone?.served} onPress={submit} />}>
      <Header title="Valider ma commande" onBack={() => router.back()} />

      <Step n={1} title="Adresse de livraison">
        {addresses.length === 0 ? (
          <Button variant="outline" icon="add" title="Ajouter une adresse" onPress={() => router.push('/address/edit')} />
        ) : (
          <View style={{ gap: space.sm }}>
            {addresses.map((a) => {
              const z = zones.find((x) => x.id === a.zoneId);
              const active = a.id === address?.id;
              return (
                <Pressable key={a.id} onPress={() => setAddressId(a.id)} style={[styles.option, active && styles.optionActive]}>
                  <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={20} color={active ? colors.primary : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={[font.body, { fontWeight: '700' }]}>
                      {a.label} · {z?.name}
                    </Text>
                    <Text style={font.small} numberOfLines={2}>
                      {a.street} — {a.landmark}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
            <Pressable onPress={() => router.push('/address/edit')} style={{ paddingVertical: space.sm }}>
              <Text style={{ color: colors.primary, fontWeight: '600' }}>+ Nouvelle adresse</Text>
            </Pressable>
            {address && !zone?.served ? <Notice tone="danger" text={`${zone?.name} n’est pas encore desservi. Choisissez une autre adresse.`} /> : null}
          </View>
        )}
      </Step>

      <Step n={2} title="Créneau de livraison">
        <Row style={{ gap: space.sm, marginBottom: space.md }}>
          {(['today', 'tomorrow'] as const).map((d) => (
            <Pressable key={d} onPress={() => { setDay(d); setSlotId(undefined); }} style={[styles.dayTab, day === d && styles.dayTabActive]}>
              <Text style={{ fontWeight: '700', color: day === d ? '#fff' : colors.text }}>{d === 'today' ? "Aujourd'hui" : 'Demain'}</Text>
            </Pressable>
          ))}
        </Row>
        {daySlots.length ? (
          <View style={styles.slotGrid}>
            {daySlots.map((s) => {
              const active = s.id === slotId;
              return (
                <Pressable key={s.id} onPress={() => setSlotId(s.id)} style={[styles.slot, active && styles.slotActive]}>
                  <Text style={{ fontWeight: '700', color: active ? colors.primaryDark : colors.text }}>
                    {s.start} h – {s.end} h
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Notice tone="warning" text="Plus de créneau disponible aujourd’hui. Choisissez demain." />
        )}
      </Step>

      <Step n={3} title="Paiement">
        <Row style={{ gap: space.md }}>
          {(['wave', 'orange_money'] as const).map((m) => {
            const active = m === method;
            return (
              <Pressable key={m} onPress={() => setMethod(m)} style={[styles.pay, active && { borderColor: paymentColor[m], backgroundColor: '#fff' }]}>
                <View style={[styles.payLogo, { backgroundColor: paymentColor[m] }]}>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{m === 'wave' ? 'W' : 'OM'}</Text>
                </View>
                <Text style={{ fontWeight: '700', color: colors.text }}>{paymentLabel[m]}</Text>
                <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={active ? paymentColor[m] : colors.border} />
              </Pressable>
            );
          })}
        </Row>
      </Step>

      <Card style={{ marginTop: space.xl }}>
        <Text style={[font.h3, { marginBottom: space.sm }]}>Récapitulatif</Text>
        {cartDetailed.map((l) => (
          <KeyValue key={l.productId} k={`${l.product.emoji} ${l.product.name} × ${l.quantity}`} v={formatXOF(l.product.price * l.quantity)} />
        ))}
        <Divider />
        <KeyValue k="Sous-total" v={formatXOF(subtotal)} />
        <KeyValue k="Livraison" v={formatXOF(deliveryFee)} />
        {discount ? <KeyValue k="Réduction" v={`− ${formatXOF(discount)}`} /> : null}
        <Divider />
        <KeyValue k="Total" v={formatXOF(total)} bold />
      </Card>

      {error ? <View style={{ marginTop: space.md }}><Notice tone="danger" text={error} /></View> : null}
      <Pressable onPress={() => router.back()} style={{ alignSelf: 'center', marginTop: space.lg }}>
        <Text style={{ color: colors.textMuted, fontWeight: '600' }}>← Revenir au panier</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepN: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  option: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dayTab: { paddingHorizontal: space.lg, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  dayTabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  slot: {
    width: '31%',
    flexGrow: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  slotActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pay: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  payLogo: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
