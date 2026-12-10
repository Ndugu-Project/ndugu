import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { QtyStepper } from '@/components/shop';
import { Badge, Button, Card, Empty, Header, IconButton, Notice, Row, Screen } from '@/components/ui';
import { categories } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { availabilityColor, availabilityLabel, formatQty, formatXOF } from '@/utils/format';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { productById, availability, addToCart, cart, cartCount } = useApp();
  const product = productById(id);
  const [qty, setQty] = useState(1);

  if (!product || product.archived)
    return (
      <Screen>
        <Header title="" onBack={() => router.back()} />
        <Empty icon="help-circle-outline" title="Produit introuvable" action="Retour au catalogue" onAction={() => router.replace('/(tabs)/catalogue')} />
      </Screen>
    );

  const a = availability(product);
  const blocked = a === 'rupture' || a === 'masque';
  const inCart = cart.find((l) => l.productId === product.id)?.quantity ?? 0;
  const max = Math.max(1, product.stock - inCart);
  const cat = categories.find((c) => c.id === product.categoryId);

  const add = () => {
    addToCart(product.id, qty);
    router.back();
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      padded={false}
      footer={
        <Row style={{ gap: space.lg }}>
          {!blocked ? <QtyStepper value={qty} onChange={setQty} min={1} max={max} /> : null}
          <Button
            style={{ flex: 1 }}
            variant="accent"
            icon="basket"
            title={blocked ? 'Indisponible' : `Ajouter · ${formatXOF(product.price * qty)}`}
            disabled={blocked}
            onPress={add}
          />
        </Row>
      }>
      <View style={[styles.hero, { backgroundColor: product.tint }]}>
        <Header
          title=""
          onBack={() => router.back()}
          right={<IconButton icon="basket-outline" badge={cartCount} onPress={() => router.push('/(tabs)/cart')} label="Panier" />}
        />
        <Text style={{ fontSize: 120, textAlign: 'center', opacity: blocked ? 0.4 : 1 }}>{product.emoji}</Text>
      </View>

      <View style={{ padding: space.lg, gap: space.md }}>
        <Row style={{ gap: space.sm }}>
          <Badge label={availabilityLabel[a]} fg={availabilityColor[a].fg} bg={availabilityColor[a].bg} />
          {cat ? <Badge label={`${cat.emoji} ${cat.name}`} fg={colors.textMuted} bg={colors.border} /> : null}
        </Row>
        <Text style={font.h1}>{product.name}</Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primaryDark }}>
          {formatXOF(product.price)}
          <Text style={{ fontSize: 15, fontWeight: '400', color: colors.textMuted }}> / {product.unit}</Text>
        </Text>
        <Text style={[font.body, { lineHeight: 22, color: colors.text }]}>{product.description}</Text>

        <Row style={styles.origin}>
          <Ionicons name="leaf-outline" size={18} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={font.tiny}>Origine</Text>
            <Text style={[font.body, { fontWeight: '600' }]}>{product.origin}</Text>
          </View>
        </Row>

        {a === 'limite' ? <Notice tone="warning" text={`Plus que ${product.stock} ${product.unit} en stock.`} /> : null}
        {a === 'rupture' ? <Notice tone="danger" text="Ce produit est en rupture de stock pour le moment." /> : null}
        {inCart > 0 ? <Notice tone="success" text={`Déjà ${formatQty(inCart)} ${product.unit} dans votre panier.`} /> : null}

        {product.pack ? (
          <Card>
            <Text style={[font.h3, { marginBottom: space.sm }]}>Contenu du pack</Text>
            {product.pack.map((it) => {
              const c = productById(it.productId);
              if (!c) return null;
              const out = availability(c) === 'rupture';
              return (
                <Row key={it.productId} style={{ paddingVertical: 6, gap: space.md }}>
                  <Text style={{ fontSize: 20 }}>{c.emoji}</Text>
                  <Text style={[font.body, { flex: 1 }, out && { color: colors.danger }]}>
                    {c.name}
                    {out ? ' (rupture)' : ''}
                  </Text>
                  <Text style={font.small}>
                    {formatQty(it.quantity)} {c.unit}
                  </Text>
                </Row>
              );
            })}
            <Text style={[font.tiny, { marginTop: space.sm }]}>Quantités fixes. Poisson et riz non inclus.</Text>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: space.xl, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  origin: { gap: space.md, backgroundColor: colors.primarySoft, padding: space.md, borderRadius: radius.md },
});
