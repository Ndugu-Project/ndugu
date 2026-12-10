import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ProductGrid } from '@/components/shop';
import { Chip, Empty, Row, Screen } from '@/components/ui';
import { categories } from '@/data/mock';
import type { CategoryId } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';

type Sort = 'name' | 'price-asc' | 'price-desc';
const SORTS: { id: Sort; label: string }[] = [
  { id: 'name', label: 'Nom A→Z' },
  { id: 'price-asc', label: 'Prix ↑' },
  { id: 'price-desc', label: 'Prix ↓' },
];

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function Catalogue() {
  const params = useLocalSearchParams<{ cat?: string; focus?: string }>();
  const { products, availability } = useApp();
  const [cat, setCat] = useState<CategoryId | 'all'>((params.cat as CategoryId) ?? 'all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('name');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Ouverture depuis l'accueil avec une catégorie : on synchronise le filtre
  const [prevParam, setPrevParam] = useState(params.cat);
  if (params.cat !== prevParam) {
    setPrevParam(params.cat);
    if (params.cat) setCat(params.cat as CategoryId);
  }

  const list = useMemo(() => {
    const nq = normalize(q.trim());
    return products
      .filter((p) => availability(p) !== 'masque')
      .filter((p) => cat === 'all' || p.categoryId === cat)
      .filter((p) => !nq || normalize(p.name).includes(nq) || normalize(p.description).includes(nq))
      .filter((p) => !onlyAvailable || availability(p) !== 'rupture')
      .sort((a, b) =>
        sort === 'name' ? a.name.localeCompare(b.name, 'fr') : sort === 'price-asc' ? a.price - b.price : b.price - a.price,
      );
  }, [products, availability, cat, q, sort, onlyAvailable]);

  return (
    <Screen>
      <Text style={[font.h1, { marginTop: space.md }]}>Catalogue</Text>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus={params.focus === '1'}
          placeholder="Tomate, guedj, thiéboudiène…"
          placeholderTextColor={colors.textMuted}
          style={{ flex: 1, fontSize: 15, color: colors.text }}
          returnKeyType="search"
        />
        {q ? <Ionicons name="close-circle" size={18} color={colors.textMuted} onPress={() => setQ('')} /> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: space.sm }}>
        <Chip label="Tout" active={cat === 'all'} onPress={() => setCat('all')} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} icon={c.emoji} active={cat === c.id} onPress={() => setCat(c.id)} />
        ))}
      </ScrollView>

      <Row style={{ justifyContent: 'space-between', marginTop: space.sm, marginBottom: space.md, flexWrap: 'wrap', gap: space.sm }}>
        <Row style={{ gap: space.sm }}>
          {SORTS.map((s) => (
            <Text key={s.id} onPress={() => setSort(s.id)} style={[styles.sort, sort === s.id && styles.sortActive]}>
              {s.label}
            </Text>
          ))}
        </Row>
        <Text onPress={() => setOnlyAvailable(!onlyAvailable)} style={[styles.sort, onlyAvailable && styles.sortActive]}>
          {onlyAvailable ? '✓ ' : ''}Disponibles
        </Text>
      </Row>

      <Text style={[font.small, { marginBottom: space.sm }]}>{list.length} produit(s)</Text>
      {list.length ? (
        <ProductGrid products={list} />
      ) : (
        <Empty icon="leaf-outline" title="Aucun produit trouvé" text="Essayez un autre mot ou une autre catégorie." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    height: 48,
    marginTop: space.md,
  },
  sort: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  sortActive: { backgroundColor: colors.primarySoft, color: colors.primaryDark },
});
