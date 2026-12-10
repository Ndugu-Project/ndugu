import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Header, Notice, Screen } from '@/components/ui';
import { authErrorMessage, supabase, toE164 } from '@/lib/supabase';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { prettyPhone } from '@/utils/format';

const RESEND_DELAY = 30;
const CODE_LENGTH = 6;

export default function Otp() {
  const { phone, firstName, lastName, mode } = useLocalSearchParams<{ phone: string; firstName?: string; lastName?: string; mode?: string }>();
  const { login } = useApp();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(RESEND_DELAY);
  const [loading, setLoading] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const verify = async (value = code) => {
    if (value.length < CODE_LENGTH || loading) return;
    setLoading(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone: toE164(phone), token: value, type: 'sms' });
    if (verifyError || !data.user) {
      setLoading(false);
      setError(authErrorMessage(verifyError));
      setCode('');
      return;
    }
    // Le profil client est créé par la base à la vérification du numéro.
    // Filet de sécurité : s'il manque (compte plus ancien), on le crée ici.
    let { data: customer } = await supabase.from('customers').select('first_name, last_name').eq('id', data.user.id).maybeSingle();
    if (!customer) {
      const { data: created, error: regError } = await supabase.rpc('register_customer', {
        p_first_name: firstName || 'Client',
        p_last_name: lastName || 'Ndugu',
      });
      if (regError) {
        setLoading(false);
        setError('Impossible de créer votre profil. Réessayez.');
        return;
      }
      customer = created;
    }
    setLoading(false);
    login({ firstName: customer?.first_name ?? firstName ?? '', lastName: customer?.last_name ?? lastName ?? '', phone: prettyPhone(phone) });
    router.dismissAll();
    router.replace('/(tabs)');
  };

  const resend = async () => {
    setLeft(RESEND_DELAY);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: toE164(phone),
      options: { shouldCreateUser: mode === 'signup', data: mode === 'signup' ? { first_name: firstName, last_name: lastName } : undefined },
    });
    if (otpError) setError(authErrorMessage(otpError));
  };

  return (
    <Screen footer={<Button title="Valider" onPress={() => verify()} disabled={code.length < CODE_LENGTH} loading={loading} />}>
      <Header title="" onBack={() => router.back()} />
      <Text style={font.h1}>Code de vérification</Text>
      <Text style={[font.small, { marginTop: 6 }]}>
        Saisissez le code à 6 chiffres envoyé au <Text style={{ fontWeight: '700', color: colors.text }}>+221 {prettyPhone(phone)}</Text>
      </Text>

      <Pressable onPress={() => input.current?.focus()} style={styles.boxes}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <View key={i} style={[styles.box, code.length === i && styles.boxActive, error ? { borderColor: colors.danger } : null]}>
            <Text style={styles.digit}>{code[i] ?? ''}</Text>
          </View>
        ))}
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={(v) => {
          const c = v.replace(/\D/g, '').slice(0, CODE_LENGTH);
          setCode(c);
          setError(null);
          if (c.length === CODE_LENGTH) verify(c);
        }}
        keyboardType="number-pad"
        autoFocus
        maxLength={CODE_LENGTH}
        style={styles.hidden}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
      />
      {error ? <Text style={{ color: colors.danger, textAlign: 'center', marginBottom: space.md }}>{error}</Text> : null}

      <View style={{ alignItems: 'center', marginBottom: space.xl }}>
        {left > 0 ? (
          <Text style={font.small}>Renvoyer le code dans {left} s</Text>
        ) : (
          <Pressable onPress={resend}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Renvoyer le code</Text>
          </Pressable>
        )}
      </View>
      <Notice text="Numéros de test : le code est 123456." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, marginVertical: space.xxl },
  box: {
    width: 46,
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: colors.primary },
  digit: { fontSize: 28, fontWeight: '700', color: colors.text },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
});
