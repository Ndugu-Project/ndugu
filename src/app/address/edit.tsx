import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Field, Header, Notice, Screen } from '@/components/ui';
import { zones } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, radius, space } from '@/theme';
import { isValidSnPhone, prettyPhone } from '@/utils/format';

const LABELS = ['Maison', 'Bureau', 'Famille'];

export default function EditAddress() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { addresses, saveAddress, user } = useApp();
  const existing = addresses.find((a) => a.id === id);
  const [label, setLabel] = useState(existing?.label ?? 'Maison');
  const [zoneId, setZoneId] = useState(existing?.zoneId ?? '');
  const [street, setStreet] = useState(existing?.street ?? '');
  const [landmark, setLandmark] = useState(existing?.landmark ?? '');
  const [details, setDetails] = useState(existing?.details ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? user?.phone ?? '');
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? addresses.length === 0);
  const [submitted, setSubmitted] = useState(false);

  const zone = zones.find((z) => z.id === zoneId);
  const valid = !!zone && street.trim().length > 1 && landmark.trim().length > 2 && isValidSnPhone(phone);

  const save = () => {
    setSubmitted(true);
    if (!valid) return;
    saveAddress({ id: existing?.id, label, zoneId, street: street.trim(), landmark: landmark.trim(), details: details.trim(), phone: prettyPhone(phone), isDefault });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']} footer={<Button title="Enregistrer l’adresse" onPress={save} />}>
        <Header title={existing ? 'Modifier l’adresse' : 'Nouvelle adresse'} onBack={() => router.back()} />

        <Text style={styles.label}>Nom de l’adresse</Text>
        <View style={styles.wrap}>
          {LABELS.map((l) => (
            <Pressable key={l} onPress={() => setLabel(l)} style={[styles.pill, label === l && styles.pillActive]}>
              <Text style={{ fontWeight: '600', color: label === l ? '#fff' : colors.text }}>{l}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Quartier</Text>
        <View style={styles.wrap}>
          {zones.map((z) => (
            <Pressable key={z.id} onPress={() => setZoneId(z.id)} style={[styles.pill, zoneId === z.id && styles.pillActive, !z.served && zoneId !== z.id && { opacity: 0.55 }]}>
              <Text style={{ fontWeight: '600', color: zoneId === z.id ? '#fff' : colors.text }}>{z.name}</Text>
            </Pressable>
          ))}
        </View>
        {submitted && !zone ? <Text style={{ color: colors.danger, marginBottom: space.md }}>Choisissez un quartier</Text> : null}
        {zone && !zone.served ? (
          <View style={{ marginBottom: space.lg }}>
            <Notice tone="warning" text={`${zone.name} n’est pas encore desservi. Vous pouvez enregistrer l’adresse, mais pas y être livré pour le moment.`} />
          </View>
        ) : null}

        <Field label="Rue ou lieu" value={street} onChangeText={setStreet} placeholder="Ex. Cité Keur Gorgui, villa 12" error={submitted && street.trim().length < 2 ? 'Champ requis' : undefined} />
        <Field label="Repère" value={landmark} onChangeText={setLandmark} placeholder="Ex. en face de la pharmacie" hint="Très utile pour le livreur quand il n’y a pas de numéro de rue." error={submitted && landmark.trim().length < 3 ? 'Ajoutez un repère' : undefined} />
        <Field label="Précisions (facultatif)" value={details} onChangeText={setDetails} placeholder="Bâtiment, étage, portail bleu…" />
        <Field label="Téléphone du destinataire" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={submitted && !isValidSnPhone(phone) ? 'Numéro invalide' : undefined} />

        <Pressable onPress={() => setIsDefault(!isDefault)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[styles.check, isDefault && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            {isDefault ? <Text style={{ color: '#fff', fontWeight: '900' }}>✓</Text> : null}
          </View>
          <Text style={{ fontWeight: '600' }}>Adresse par défaut</Text>
        </Pressable>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: space.lg }}>Position sur la carte : prévue dans une prochaine version.</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  check: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
