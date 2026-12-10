import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Field, IconName, Row, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';

function Item({ icon, label, sub, onPress, danger }: { icon: IconName; label: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}>
      <View style={[styles.itemIcon, danger && { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[font.body, { fontWeight: '600' }, danger && { color: colors.danger }]}>{label}</Text>
        {sub ? <Text style={font.small}>{sub}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function Profile() {
  const { user, addresses, updateProfile, logout, deleteAccount, notifications } = useApp();
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState(user?.firstName ?? '');
  const [last, setLast] = useState(user?.lastName ?? '');
  if (!user) return null;
  const unread = notifications.filter((n) => n.audience === 'client' && !n.read).length;

  return (
    <Screen>
      <Text style={[font.h1, { marginTop: space.md, marginBottom: space.lg }]}>Profil</Text>
      <Card>
        {editing ? (
          <>
            <Field label="Prénom" value={first} onChangeText={setFirst} />
            <Field label="Nom" value={last} onChangeText={setLast} />
            <Row style={{ gap: space.sm }}>
              <Button small variant="outline" title="Annuler" style={{ flex: 1 }} onPress={() => setEditing(false)} />
              <Button
                small
                title="Enregistrer"
                style={{ flex: 1 }}
                disabled={first.trim().length < 2 || last.trim().length < 2}
                onPress={() => {
                  updateProfile({ firstName: first.trim(), lastName: last.trim() });
                  setEditing(false);
                }}
              />
            </Row>
          </>
        ) : (
          <Row style={{ gap: space.lg }}>
            <View style={styles.avatar}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>
                {user.firstName[0]}
                {user.lastName[0]}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.h3}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={font.small}>+221 {user.phone}</Text>
            </View>
            <Pressable onPress={() => setEditing(true)} hitSlop={8}>
              <Ionicons name="create-outline" size={22} color={colors.primary} />
            </Pressable>
          </Row>
        )}
      </Card>

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Item icon="location-outline" label="Mes adresses" sub={`${addresses.length} adresse(s) enregistrée(s)`} onPress={() => router.push('/address')} />
        <Item icon="notifications-outline" label="Notifications" sub={unread ? `${unread} non lue(s)` : 'Tout est lu'} onPress={() => router.push('/notifications')} />
        <Item icon="receipt-outline" label="Historique des commandes" onPress={() => router.push('/(tabs)/orders')} />
        <Item icon="briefcase-outline" label="Espace équipe Ndugu" sub="Back-office, préparation, livraisons (démo)" onPress={() => router.push('/team')} />
      </View>

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Item
          icon="log-out-outline"
          label="Se déconnecter"
          onPress={() => {
            logout();
            router.replace('/(auth)/welcome');
          }}
        />
        <Item
          icon="trash-outline"
          danger
          label="Supprimer mon compte"
          onPress={() =>
            confirmAction('Supprimer votre compte ?', 'Vos informations et adresses seront supprimées. Cette action est définitive.', () => {
              deleteAccount();
              router.replace('/(auth)/welcome');
            }, 'Supprimer')
          }
        />
      </View>
      <Text style={[font.tiny, { textAlign: 'center', marginTop: space.xl }]}>Ndugu · version MVP 0.1 (démo hors ligne)</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    padding: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
