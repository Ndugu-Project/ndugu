import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Row } from '@/components/ui';
import type { Order, OrderStatus, Product } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, shadow, space } from '@/theme';
import {
  availabilityColor,
  availabilityLabel,
  formatDateTime,
  formatQty,
  formatXOF,
  ORDER_FLOW,
  statusColor,
  statusLabel,
} from '@/utils/format';

export function ProductThumb({ product, size = 96, faded }: { product: Product; size?: number; faded?: boolean }) {
  return (
    <View style={[styles.thumb, { width: '100%', height: size, backgroundColor: product.tint }, faded && { opacity: 0.45 }]}>
      <Text style={{ fontSize: size * 0.5 }}>{product.emoji}</Text>
    </View>
  );
}

export function QtyStepper({
  value,
  onChange,
  min = 0,
  max,
  compact,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  compact?: boolean;
}) {
  const s = compact ? 30 : 40;
  const canInc = max === undefined || value < max;
  return (
    <Row style={{ gap: compact ? 8 : 14 }}>
      <Pressable
        accessibilityLabel="Diminuer"
        onPress={() => onChange(Math.max(min, value - 1))}
        style={[styles.step, { width: s, height: s, borderRadius: s / 2 }]}>
        <Ionicons name={value - 1 < 1 && min === 0 ? 'trash-outline' : 'remove'} size={compact ? 15 : 18} color={colors.primary} />
      </Pressable>
      <Text style={[font.h3, { minWidth: 22, textAlign: 'center' }]}>{formatQty(value)}</Text>
      <Pressable
        accessibilityLabel="Augmenter"
        onPress={() => canInc && onChange(value + 1)}
        style={[styles.step, { width: s, height: s, borderRadius: s / 2, backgroundColor: canInc ? colors.primary : colors.disabled, borderColor: 'transparent' }]}>
        <Ionicons name="add" size={compact ? 15 : 18} color="#fff" />
      </Pressable>
    </Row>
  );
}

/** Carte produit en grille avec bouton « + » (ajout en un geste). */
export function ProductCard({ product }: { product: Product }) {
  const { availability, addToCart, cart, setCartQty } = useApp();
  const a = availability(product);
  const blocked = a === 'rupture';
  const inCart = cart.find((l) => l.productId === product.id)?.quantity ?? 0;
  return (
    <Pressable
      onPress={() => router.push(`/product/${product.id}`)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}>
      <ProductThumb product={product} faded={blocked} />
      <View style={{ padding: space.md, gap: 2, flex: 1 }}>
        <Text style={[font.body, { fontWeight: '600' }, blocked && { color: colors.textMuted }]} numberOfLines={1}>
          {product.name}
        </Text>
        {a !== 'disponible' ? (
          <Text style={{ fontSize: 11, fontWeight: '600', color: availabilityColor[a].fg }}>{availabilityLabel[a]}</Text>
        ) : (
          <Text style={font.tiny} numberOfLines={1}>
            {product.origin}
          </Text>
        )}
        <Row style={{ justifyContent: 'space-between', marginTop: 'auto', paddingTop: 6 }}>
          <Text style={{ fontWeight: '700', color: blocked ? colors.textMuted : colors.primaryDark }}>
            {formatXOF(product.price)}
            <Text style={{ fontWeight: '400', color: colors.textMuted, fontSize: 12 }}> / {product.unit}</Text>
          </Text>
          {inCart > 0 && !blocked ? (
            <Pressable
              onPress={() => setCartQty(product.id, inCart + 1)}
              style={[styles.plus, { backgroundColor: colors.primary, borderColor: colors.primary, width: undefined, paddingHorizontal: 8 }]}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{formatQty(inCart)}</Text>
              <Ionicons name="add" size={14} color="#fff" />
            </Pressable>
          ) : (
            <Pressable
              accessibilityLabel={`Ajouter ${product.name} au panier`}
              disabled={blocked}
              onPress={() => addToCart(product.id)}
              style={[styles.plus, blocked && { borderColor: colors.disabled }]}>
              <Ionicons name="add" size={18} color={blocked ? colors.disabled : colors.primary} />
            </Pressable>
          )}
        </Row>
      </View>
    </Pressable>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <View style={styles.grid}>
      {products.map((p) => (
        <View key={p.id} style={styles.gridItem}>
          <ProductCard product={p} />
        </View>
      ))}
    </View>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const c = statusColor[status];
  return <Badge label={statusLabel[status]} fg={c.fg} bg={c.bg} />;
}

export function OrderRow({ order, onPress, showCustomer }: { order: Order; onPress?: () => void; showCustomer?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.orderRow, pressed && { opacity: 0.9 }]}>
      <View style={styles.orderIcon}>
        <Text style={{ fontSize: 22 }}>{order.lines[0]?.emoji ?? '🛒'}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={[font.body, { fontWeight: '700' }]}>{order.number}</Text>
          <Text style={[font.body, { fontWeight: '700', color: colors.primaryDark }]}>{formatXOF(order.total)}</Text>
        </Row>
        <Text style={font.small} numberOfLines={1}>
          {showCustomer ? `${order.customerName} · ${order.zoneName}` : `${order.lines.length} article(s) · ${formatDateTime(order.createdAt)}`}
        </Text>
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <StatusBadge status={order.status} />
          {showCustomer ? <Text style={font.tiny}>{order.slotLabel}</Text> : null}
        </Row>
      </View>
    </Pressable>
  );
}

/** Frise des statuts : étapes franchies, étape en cours, étapes à venir. */
export function OrderTimeline({ order }: { order: Order }) {
  const exception = order.status === 'cancelled' || order.status === 'problem';
  const reached = new Set(order.history.map((h) => h.status));
  const currentIdx = ORDER_FLOW.indexOf(order.status);
  return (
    <View>
      {ORDER_FLOW.map((st, i) => {
        const done = reached.has(st) && (exception || i <= currentIdx);
        const current = !exception && i === currentIdx;
        const ev = order.history.filter((h) => h.status === st).pop();
        const last = i === ORDER_FLOW.length - 1;
        return (
          <Row key={st} style={{ alignItems: 'flex-start' }}>
            <View style={{ alignItems: 'center', width: 28 }}>
              <View
                style={[
                  styles.tlDot,
                  done && { backgroundColor: colors.primary, borderColor: colors.primary },
                  current && { backgroundColor: colors.accent, borderColor: colors.accent },
                ]}>
                {done && !current ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}
              </View>
              {!last ? <View style={[styles.tlLine, done && i < currentIdx && { backgroundColor: colors.primary }]} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 18, paddingLeft: 8 }}>
              <Text style={[font.body, { fontWeight: current ? '700' : '500', color: done || current ? colors.text : colors.textMuted }]}>
                {statusLabel[st]}
              </Text>
              {ev ? <Text style={font.tiny}>{formatDateTime(ev.at)}</Text> : null}
            </View>
          </Row>
        );
      })}
      {exception ? (
        <View style={[styles.exception, { backgroundColor: statusColor[order.status].bg }]}>
          <Ionicons name={order.status === 'cancelled' ? 'close-circle' : 'alert-circle'} size={18} color={statusColor[order.status].fg} />
          <Text style={{ color: statusColor[order.status].fg, fontWeight: '600', flex: 1 }}>
            {statusLabel[order.status]}
            {order.problemNote ? ` : ${order.problemNote}` : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  step: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  gridItem: { width: '50%', padding: 6, minHeight: 210 },
  orderRow: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.sm,
  },
  orderIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlLine: { width: 2, flex: 1, minHeight: 22, backgroundColor: colors.border },
  exception: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: space.md, borderRadius: radius.md, marginTop: space.md },
});
