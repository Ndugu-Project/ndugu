import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { IconName } from '@/components/ui';
import type { TeamRole } from '@/data/types';
import { colors, font, radius, space } from '@/theme';

export const ROLE_LABEL: Record<TeamRole, string> = {
  admin: 'Administratrice',
  preparateur: 'Préparateur',
  stock: 'Gestionnaire de stock',
  livreur: 'Livreur',
};

export interface Module {
  id: string;
  label: string;
  icon: IconName;
  href: string;
  roles: TeamRole[];
}

export const MODULES: Module[] = [
  { id: 'orders', label: 'Commandes', icon: 'receipt-outline', href: '/team/orders', roles: ['admin', 'preparateur'] },
  { id: 'products', label: 'Produits & stocks', icon: 'cube-outline', href: '/team/products', roles: ['admin', 'stock'] },
  { id: 'delivery', label: 'Livraisons & tournées', icon: 'map-outline', href: '/team/delivery', roles: ['admin'] },
  { id: 'driver', label: 'Ma tournée', icon: 'bicycle-outline', href: '/team/driver', roles: ['livreur', 'admin'] },
  { id: 'suppliers', label: 'Fournisseurs', icon: 'people-circle-outline', href: '/team/suppliers', roles: ['admin', 'stock'] },
  { id: 'customers', label: 'Clients', icon: 'people-outline', href: '/team/customers', roles: ['admin'] },
  { id: 'finance', label: 'Paiements & CA', icon: 'wallet-outline', href: '/team/finance', roles: ['admin'] },
];

export function goTeamHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/team');
}

export function Kpi({ label, value, icon, tone = 'primary', sub }: { label: string; value: string; icon: IconName; tone?: 'primary' | 'accent' | 'danger' | 'info'; sub?: string }) {
  const c = {
    primary: [colors.primary, colors.primarySoft],
    accent: [colors.accent, colors.accentSoft],
    danger: [colors.danger, colors.dangerSoft],
    info: [colors.info, colors.infoSoft],
  }[tone];
  return (
    <View style={styles.kpi}>
      <View style={[styles.kpiIcon, { backgroundColor: c[1] }]}>
        <Ionicons name={icon} size={18} color={c[0]} />
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={font.small}>{label}</Text>
      {sub ? <Text style={font.tiny}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kpi: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  kpiIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  kpiValue: { fontSize: 22, fontWeight: '800', color: colors.text },
});
