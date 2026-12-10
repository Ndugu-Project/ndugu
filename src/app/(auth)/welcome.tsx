import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

const HIGHLIGHTS = [
  { emoji: '🥬', title: 'Légumes frais', text: 'Directement de nos producteurs' },
  { emoji: '🐟', title: 'Produits locaux', text: 'Guedj, yet, yap, beurre…' },
  { emoji: '🍲', title: 'Packs recettes', text: 'Tout pour votre thiéboudiène' },
  { emoji: '🛵', title: 'Livré chez vous', text: 'À l’heure que vous choisissez' },
];

export default function Welcome() {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.inner}>
        <View style={{ alignItems: 'center', marginTop: space.xl }}>
          <Image source={require('@/assets/images/ndugu-logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.brand}>Ndugu</Text>
          <Text style={[font.body, { color: colors.textMuted, textAlign: 'center', marginTop: 6 }]}>
            Vos légumes et produits du terroir,{'\n'}sans passer par le marché.
          </Text>
        </View>

        <View style={styles.grid}>
          {HIGHLIGHTS.map((h) => (
            <View key={h.title} style={styles.tile}>
              <Text style={{ fontSize: 26 }}>{h.emoji}</Text>
              <Text style={[font.body, { fontWeight: '700', marginTop: 6 }]}>{h.title}</Text>
              <Text style={font.tiny}>{h.text}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: space.md, marginTop: 'auto' }}>
          <Button title="Créer mon compte" variant="accent" onPress={() => router.push('/(auth)/login?mode=signup')} />
          <Button title="J’ai déjà un compte" variant="outline" onPress={() => router.push('/(auth)/login?mode=login')} />
          <Pressable onPress={() => router.push('/team')} style={{ alignSelf: 'center', padding: space.sm }}>
            <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Espace équipe Ndugu →</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, padding: space.xl, width: '100%', maxWidth: 520, alignSelf: 'center' },
  logo: { width: 140, height: 140 },
  brand: { fontSize: 38, fontWeight: '800', color: colors.primaryDark, letterSpacing: 0.5, marginTop: -8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xxl },
  tile: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
