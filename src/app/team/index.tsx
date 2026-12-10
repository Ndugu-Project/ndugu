import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OrderRow } from '@/components/shop';
import { Kpi, MODULES, ROLE_LABEL } from '@/components/team';
import { Header, IconButton, Notice, Row, Screen, SectionTitle } from '@/components/ui';
import { LOW_STOCK_THRESHOLD } from '@/data/mock';
import type { TeamRole } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';
import { formatXOF } from '@/utils/format';

const ROLES: { id: TeamRole; icon: React.ComponentProps<typeof Ionicons>['name']; text: string }[] = [
  { id: 'admin', icon: 'shield-checkmark-outline', text: 'Vue d’ensemble, chiffre d’affaires, tous les modules' },
  { id: 'preparateur', icon: 'basket-outline', text: 'Recevoir, préparer et marquer les commandes prêtes' },
  { id: 'stock', icon: 'cube-outline', text: 'Produits, prix, stocks et fournisseurs' },
  { id: 'livreur', icon: 'bicycle-outline', text: 'Écran simplifié : tournée et confirmation' },
];

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export default function TeamHome() {
  const { teamRole, setTeamRole, orders, products, notifications, resetDemo, user } = useApp();
  const back = () => (user ? router.replace('/(tabs)/profile') : router.replace('/(auth)/welcome'));

  if (!teamRole)
    return (
      <Screen edges={['top', 'bottom']}>
        <Header title="Espace équipe" onBack={back} />
        <Text style={[font.h1, { marginTop: space.md }]}>Connexion équipe</Text>
        <Text style={[font.small, { marginTop: 6, marginBottom: space.lg }]}>
          En production : identifiant + mot de passe, droits selon le rôle. Pour la démo, choisissez un rôle.
        </Text>
        <View style={{ gap: space.md }}>
          {ROLES.map((r) => (
            <Pressable key={r.id} onPress={() => setTeamRole(r.id)} style={({ pressed }) => [styles.role, pressed && { opacity: 0.85 }]}>
              <View style={styles.roleIcon}>
                <Ionicons name={r.icon} size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={font.h3}>{ROLE_LABEL[r.id]}</Text>
                <Text style={font.small}>{r.text}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </Screen>
    );

  if (teamRole === 'livreur') return <Redirect href="/team/driver" />;

  const today = orders.filter((o) => isToday(o.createdAt));
  const paidToday = today.filter((o) => !['pending_payment', 'cancelled'].includes(o.status));
  const revenue = paidToday.reduce((n, o) => n + o.total, 0);
  const avg = paidToday.length ? revenue / paidToday.length : 0;
  const toPrepare = orders.filter((o) => o.status === 'paid' || o.status === 'preparing').length;
  const ready = orders.filter((o) => o.status === 'ready').length;
  const low = products.filter((p) => !p.archived && !p.pack && p.stock <= LOW_STOCK_THRESHOLD);
  const problems = orders.filter((o) => o.status === 'problem');
  const unread = notifications.filter((n) => n.audience === 'team' && !n.read).length;
  const modules = MODULES.filter((m) => m.roles.includes(teamRole));

  return (
    <Screen edges={['top', 'bottom']}>
      <Row style={{ justifyContent: 'space-between', paddingTop: space.md }}>
        <View>
          <Text style={font.small}>Back-office Ndugu</Text>
          <Text style={font.h1}>{ROLE_LABEL[teamRole]}</Text>
        </View>
        <Row style={{ gap: space.sm }}>
          <IconButton icon="notifications-outline" badge={unread} onPress={() => router.push('/notifications?audience=team')} label="Notifications équipe" />
          <IconButton icon="swap-horizontal" onPress={() => setTeamRole(null)} label="Changer de rôle" />
          <IconButton icon="close" onPress={() => { setTeamRole(null); back(); }} label="Quitter" />
        </Row>
      </Row>

      {teamRole === 'admin' ? (
        <>
          <View style={styles.kpis}>
            <Kpi icon="cash-outline" label="CA du jour" value={formatXOF(revenue)} />
            <Kpi icon="receipt-outline" label="Commandes du jour" value={String(today.length)} tone="info" />
            <Kpi icon="basket-outline" label="Panier moyen" value={formatXOF(avg)} tone="accent" />
            <Kpi icon="time-outline" label="À préparer / prêtes" value={`${toPrepare} / ${ready}`} tone="info" />
          </View>
          {low.length ? <Notice tone="warning" text={`Stock bas : ${low.map((p) => `${p.name} (${p.stock})`).join(', ')}`} /> : null}
          {problems.length ? <View style={{ marginTop: space.sm }}><Notice tone="danger" text={`${problems.length} commande(s) en problème à traiter.`} /></View> : null}
        </>
      ) : null}

      <SectionTitle title="Modules" />
      <View style={styles.modules}>
        {modules.map((m) => (
          <Pressable key={m.id} onPress={() => router.push(m.href as never)} style={({ pressed }) => [styles.module, pressed && { opacity: 0.85 }]}>
            <Ionicons name={m.icon} size={26} color={colors.primary} />
            <Text style={[font.body, { fontWeight: '700' }]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>

      {teamRole !== 'stock' ? (
        <>
          <SectionTitle title="À traiter" action="Toutes" onAction={() => router.push('/team/orders')} />
          {orders
            .filter((o) => ['paid', 'preparing', 'problem'].includes(o.status))
            .slice(0, 5)
            .map((o) => (
              <OrderRow key={o.id} order={o} showCustomer onPress={() => router.push(`/team/order/${o.id}`)} />
            ))}
        </>
      ) : null}

      {teamRole === 'admin' ? (
        <Pressable onPress={() => confirmAction('Réinitialiser la démo ?', 'Produits, stocks et commandes reviennent à l’état initial.', resetDemo, 'Réinitialiser')} style={{ alignSelf: 'center', marginTop: space.xl }}>
          <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Réinitialiser les données de démo</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.lg, marginBottom: space.md },
  modules: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  module: {
    width: '47%',
    flexGrow: 1,
    gap: space.sm,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
