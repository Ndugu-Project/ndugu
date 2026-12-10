import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { goTeamHome } from '@/components/team';
import { Badge, Chip, Header, Row, Screen } from '@/components/ui';
import { categories } from '@/data/mock';
import type { CategoryId } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { availabilityColor, availabilityLabel, formatXOF } from '@/utils/format';

export default function TeamProducts() {
  const { products, availability, adjustStock } = useApp();
  const [cat, setCat] = useState<CategoryId | 'all' | 'alerts'>('all');
  const [q, setQ] = useState('');
  const list = products
    .filter((p) => !p.archived)
    .filter((p) => (cat === 'all' ? true : cat === 'alerts' ? ['limite', 'rupture'].includes(availability(p)) : p.categoryId === cat))
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Produits & stocks" onBack={goTeamHome} right={<Pressable onPress={() => router.push('/team/product/new')}><Text style={{ color: colors.primary, fontWeight: '700' }}>+ Ajouter</Text></Pressable>} />
      <TextInput value={q} onChangeText={setQ} placeholder="Rechercher un produit" placeholderTextColor={colors.textMuted} style={styles.search} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: space.md }}>
        <Chip label="Tous" active={cat === 'all'} onPress={() => setCat('all')} />
        <Chip label="⚠️ Alertes" active={cat === 'alerts'} onPress={() => setCat('alerts')} />
        {categories.map((c) => (
          <Chip key={c.id} icon={c.emoji} label={c.name} active={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>
      <View style={{ gap: space.sm }}>
        {list.map((p) => {
          const a = availability(p);
          return (
            <Pressable key={p.id} onPress={() => router.push(`/team/product/${p.id}`)} style={styles.row}>
              <View style={[styles.thumb, { backgroundColor: p.tint }]}>
                <Text style={{ fontSize: 24 }}>{p.emoji}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[font.body, { fontWeight: '700' }]} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={font.small}>
                  {formatXOF(p.price)} / {p.unit} · achat {formatXOF(p.purchasePrice)}
                </Text>
                <Badge label={availabilityLabel[a]} fg={availabilityColor[a].fg} bg={availabilityColor[a].bg} />
              </View>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text style={[font.tiny]}>Stock</Text>
                <Row style={{ gap: 6 }}>
                  <Pressable onPress={() => adjustStock(p.id, -1)} style={styles.mini}>
                    <Text style={styles.miniText}>−</Text>
                  </Pressable>
                  <Text style={[font.h3, { minWidth: 28, textAlign: 'center' }]}>{p.stock}</Text>
                  <Pressable onPress={() => adjustStock(p.id, 1, 'entree')} style={[styles.mini, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.miniText, { color: '#fff' }]}>+</Text>
                  </Pressable>
                </Row>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 15 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  mini: { width: 28, height: 28, borderRadius: 8, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  miniText: { fontSize: 16, fontWeight: '800', color: colors.primary, lineHeight: 18 },
});
