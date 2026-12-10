import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY manquent dans .env.local');
}

export const supabase = createClient(url, key, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Sur mobile, le rafraîchissement de session ne tourne que quand l'app est au premier plan
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Numéro local (77 123 45 67) → format international attendu par Supabase (+221771234567) */
export const toE164 = (localDigits: string) => `+221${localDigits}`;

/** Messages d'erreur Supabase Auth → texte pour l'utilisateur */
export function authErrorMessage(error: { message?: string; code?: string; status?: number } | null) {
  const msg = (error?.message ?? '').toLowerCase();
  if (msg.includes('signups not allowed') || error?.code === 'otp_disabled')
    return 'Aucun compte avec ce numéro. Créez un compte.';
  if (msg.includes('expired') || msg.includes('invalid')) return 'Code incorrect ou expiré. Réessayez ou renvoyez un code.';
  if (error?.status === 429 || msg.includes('rate')) return 'Trop de tentatives. Patientez un instant puis réessayez.';
  if (msg.includes('sms provider'))
    return "L'envoi de SMS n'est pas encore configuré : seuls les numéros de test fonctionnent pour l'instant (77 111 22 33, 77 123 45 67).";
  if (msg.includes('sms') || msg.includes('provider')) return "L'envoi du SMS a échoué. Réessayez plus tard.";
  if (msg.includes('network') || msg.includes('fetch')) return 'Pas de connexion internet.';
  return 'Une erreur est survenue. Réessayez.';
}
