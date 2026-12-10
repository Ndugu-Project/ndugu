import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ProductGrid, StatusBadge } from '@/components/shop';
import { IconButton, Row, Screen, SectionTitle } from '@/components/ui';
import { categories, zones } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { formatXOF } from '@/utils/format';

export default function Home() {
  const { user, addresses, products, availability, myOrders, notifications } = useApp();
  const address = addresses.find((a) => a.isDefault);
  const zone = zones.find((z) => z.id === address?.zoneId);
  const featured = products.filter((p) => p.featured && !p.pack && availability(p) !== 'masque');
  const pack = products.find((p) => p.pack && availability(p) !== 'masque');
  const activeOrder = myOrders.find((o) => !['delivered', 'cancelled'].includes(o.status));
  const unread = notifications.filter((n) => n.audience === 'client' && !n.read).length;

  return (
    <Screen padded={false}>
      {/* En-tête vert : recherche + adresse active */}
      <View style={styles.hero}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: colors.primarySoft, fontSize: 13 }}>Na nga def, {user?.firstName} 👋</Text>
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>Qu’est-ce qu’on cuisine ?</Text>
          </View>
          <IconButton icon="notifications-outline" color="#fff" bg="rgba(255,255,255,0.15)" badge={unread} onPress={() => router.push('/notifications')} label="Notifications" />
        </Row>
        <Pressable style={styles.search} onPress={() => router.push('/(tabs)/catalogue?focus=1')}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput editable={false} pointerEvents="none" placeholder="Rechercher un légume, un produit…" placeholderTextColor={colors.textMuted} style={{ flex: 1, fontSize: 15 }} />
        </Pressable>
        <Pressable onPress={() => router.push('/address')} style={styles.addressRow}>
          <Ionicons name="location-outline" size={16} color={colors.primarySoft} />
          <Text style={{ color: colors.primarySoft, fontSize: 13 }}>Livrer à</Text>
          <Text style={{ color: '#fff', fontWeight: '700', flex: 1, fontSize: 13 }} numberOfLines={1}>
            {address ? `${address.label} · ${zone?.name ?? ''}` : 'Ajouter une adresse'}
          </Text>
          <Ionicons name="chevron-down" size={16} color="#fff" />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: space.lg }}>
        {activeOrder ? (
          <Pressable onPress={() => router.push(`/order/${activeOrder.id}`)} style={styles.active}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={font.small}>Commande en cours · {activeOrder.number}</Text>
              <StatusBadge status={activeOrder.status} />
            </View>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Suivre →</Text>
          </Pressable>
        ) : null}

        {/* Bannière pack */}
        {pack ? (
          <Pressable onPress={() => router.push(`/product/${pack.id}`)} style={styles.banner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTag}>PACK RECETTE</Text>
              <Text style={styles.bannerTitle}>Thiéboudiène du dimanche</Text>
              <Text style={{ color: colors.primaryDark, marginTop: 4 }}>Tous les légumes et condiments en un clic</Text>
              <View style={styles.bannerBtn}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>{formatXOF(pack.price)} · Voir le pack</Text>
              </View>
            </View>
            <Text style={{ fontSize: 72 }}>🍲</Text>
          </Pressable>
        ) : null}

        <SectionTitle title="Catégories" action="Tout voir" onAction={() => router.push('/(tabs)/catalogue')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md }}>
          {categories.map((c) => (
            <Pressable key={c.id} onPress={() => router.push(`/(tabs)/catalogue?cat=${c.id}`)} style={styles.cat}>
              <View style={styles.catIcon}>
                <Text style={{ fontSize: 30 }}>{c.emoji}</Text>
              </View>
              <Text style={styles.catLabel} numberOfLines={2}>
                {c.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <SectionTitle title="À la une" action="Catalogue" onAction={() => router.push('/(tabs)/catalogue')} />
        <ProductGrid products={featured} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    padding: space.lg,
    paddingTop: space.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    gap: space.md,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    height: 48,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  active: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    marginTop: space.lg,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.xl,
    padding: space.xl,
    marginTop: space.lg,
  },
  bannerTag: { color: colors.accent, fontWeight: '800', fontSize: 11, letterSpacing: 1 },
  bannerTitle: { fontSize: 20, fontWeight: '800', color: colors.primaryDark, marginTop: 4 },
  bannerBtn: { backgroundColor: colors.accent, alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, marginTop: space.md },
  cat: { width: 82, alignItems: 'center' },
  catIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 6, color: colors.text },
});
