import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Empty, Header, Notice, Row, Screen } from '@/components/ui';
import type { PaymentMethod } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { formatXOF, paymentColor, paymentLabel } from '@/utils/format';

type Phase = 'ready' | 'waiting' | 'failed' | 'success';

/**
 * Paiement simulé : en production, l'app ouvre Wave / Orange Money et attend
 * la confirmation automatique (webhook) côté serveur.
 */
export default function Payment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, confirmPayment, changePaymentMethod } = useApp();
  const order = orders.find((o) => o.id === id);
  const [phase, setPhase] = useState<Phase>('ready');

  if (!order)
    return (
      <Screen>
        <Empty icon="alert-circle-outline" title="Commande introuvable" action="Accueil" onAction={() => router.replace('/(tabs)')} />
      </Screen>
    );

  const m = order.paymentMethod;
  const pay = () => {
    setPhase('waiting');
    setTimeout(() => {
      confirmPayment(order.id); // simule le webhook de confirmation
      setPhase('success');
    }, 1800);
  };

  if (phase !== 'success' && order.status !== 'pending_payment') return <Redirect href={`/order/${order.id}`} />;

  if (phase === 'success') {
    return (
      <Screen edges={['top', 'bottom']} footer={<Button title="Suivre ma commande" onPress={() => router.replace(`/order/${order.id}`)} />}>
        <View style={{ alignItems: 'center', marginTop: 80, gap: space.md }}>
          <View style={[styles.big, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="checkmark" size={56} color={colors.primary} />
          </View>
          <Text style={font.h1}>Paiement confirmé</Text>
          <Text style={[font.body, { color: colors.textMuted, textAlign: 'center' }]}>
            Merci ! Votre commande {order.number} est payée.{'\n'}Livraison prévue {order.slotLabel.toLowerCase()}.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Paiement" onBack={() => router.replace(`/order/${order.id}`)} />
      <Card style={{ alignItems: 'center', gap: space.sm, marginTop: space.md }}>
        <View style={[styles.logo, { backgroundColor: paymentColor[m] }]}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 22 }}>{m === 'wave' ? 'W' : 'OM'}</Text>
        </View>
        <Text style={font.small}>Montant à régler via {paymentLabel[m]}</Text>
        <Text style={{ fontSize: 34, fontWeight: '800', color: colors.primaryDark }}>{formatXOF(order.total)}</Text>
        <Text style={font.small}>Commande {order.number}</Text>
      </Card>

      {phase === 'waiting' ? (
        <View style={{ alignItems: 'center', marginTop: space.xxl, gap: space.md }}>
          <ActivityIndicator size="large" color={paymentColor[m]} />
          <Text style={[font.body, { textAlign: 'center' }]}>
            Validez le paiement dans l’application {paymentLabel[m]}…{'\n'}
            <Text style={font.small}>Confirmation automatique en attente</Text>
          </Text>
        </View>
      ) : (
        <View style={{ marginTop: space.xl, gap: space.md }}>
          {phase === 'failed' ? (
            <Notice tone="danger" text="Le paiement n’a pas abouti. Votre commande reste « En attente de paiement » : réessayez ou changez de moyen." />
          ) : null}
          <Button title={`Payer avec ${paymentLabel[m]}`} icon="phone-portrait-outline" style={{ backgroundColor: paymentColor[m], borderColor: paymentColor[m] }} onPress={pay} />
          <Text style={[font.small, { textAlign: 'center' }]}>Changer de moyen de paiement</Text>
          <Row style={{ gap: space.md }}>
            {(['wave', 'orange_money'] as PaymentMethod[]).map((pm) => (
              <Pressable key={pm} onPress={() => changePaymentMethod(order.id, pm)} style={[styles.switch, pm === m && { borderColor: paymentColor[pm] }]}>
                <Text style={{ fontWeight: '700', color: pm === m ? paymentColor[pm] : colors.textMuted }}>{paymentLabel[pm]}</Text>
              </Pressable>
            ))}
          </Row>
          <Card style={{ marginTop: space.lg, backgroundColor: colors.background }}>
            <Text style={[font.tiny, { marginBottom: 6 }]}>MODE DÉMO (sans API de paiement)</Text>
            <Text style={[font.body, { marginBottom: space.sm }]}>Simuler le retour du service de paiement :</Text>
            <Row style={{ gap: space.sm }}>
              <Button small variant="outline" title="Succès" style={{ flex: 1 }} onPress={pay} />
              <Button small variant="danger" title="Échec" style={{ flex: 1 }} onPress={() => setPhase('failed')} />
            </Row>
          </Card>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  big: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  switch: { flex: 1, alignItems: 'center', padding: space.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
});
