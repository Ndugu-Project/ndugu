import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { Button, Field, Header, Notice, Screen } from '@/components/ui';
import { authErrorMessage, supabase, toE164 } from '@/lib/supabase';
import { colors, font, space } from '@/theme';
import { isValidSnPhone, normalizePhone } from '@/utils/format';

export default function Login() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'signup' | 'login'>(params.mode === 'login' ? 'login' : 'signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneOk = isValidSnPhone(phone);
  const namesOk = mode === 'login' || (firstName.trim().length > 1 && lastName.trim().length > 1);
  const canSubmit = phoneOk && namesOk;

  const submit = async () => {
    setSubmitted(true);
    setError(null);
    if (!canSubmit) return;
    setSending(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: toE164(normalizePhone(phone)),
      options: {
        // Connexion : ne crée pas de compte pour un numéro inconnu
        shouldCreateUser: mode === 'signup',
        data: mode === 'signup' ? { first_name: firstName.trim(), last_name: lastName.trim() } : undefined,
      },
    });
    setSending(false);
    if (otpError) {
      setError(authErrorMessage(otpError));
      return;
    }
    router.push({
      pathname: '/(auth)/otp',
      params: { phone: normalizePhone(phone), firstName: firstName.trim(), lastName: lastName.trim(), mode },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        footer={<Button title="Recevoir mon code par SMS" icon="chatbubble-ellipses-outline" onPress={submit} disabled={submitted && !canSubmit} loading={sending} />}>
        <Header title="" onBack={() => router.back()} />
        <Text style={font.h1}>{mode === 'signup' ? 'Créer votre compte' : 'Bon retour !'}</Text>
        <Text style={[font.small, { marginTop: 6, marginBottom: space.xl }]}>
          {mode === 'signup'
            ? 'Votre numéro de téléphone est votre identifiant. Pas de mot de passe.'
            : 'Saisissez votre numéro, nous vous envoyons un code par SMS.'}
        </Text>

        {mode === 'signup' ? (
          <>
            <Field label="Prénom" value={firstName} onChangeText={setFirstName} placeholder="Aminata" autoCapitalize="words" error={submitted && firstName.trim().length < 2 ? 'Prénom requis' : undefined} />
            <Field label="Nom" value={lastName} onChangeText={setLastName} placeholder="Ndiaye" autoCapitalize="words" error={submitted && lastName.trim().length < 2 ? 'Nom requis' : undefined} />
          </>
        ) : null}
        <View>
          <Field
            label="Numéro de téléphone"
            value={phone}
            onChangeText={setPhone}
            placeholder="77 123 45 67"
            keyboardType="phone-pad"
            maxLength={14}
            hint="Indicatif +221 ajouté automatiquement"
            error={submitted && !phoneOk ? 'Numéro sénégalais invalide (ex. 77 123 45 67)' : undefined}
          />
        </View>
        {error ? <Text style={{ color: colors.danger, marginTop: space.md }}>{error}</Text> : null}
        <Notice text="Test : les numéros 77 111 22 33 et 77 123 45 67 reçoivent le code 123456 (aucun SMS envoyé)." />

        <Pressable onPress={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(null); }} style={{ marginTop: space.xl, alignSelf: 'center' }}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>
            {mode === 'signup' ? 'J’ai déjà un compte' : 'Créer un nouveau compte'}
          </Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}
