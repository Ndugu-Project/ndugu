import { Alert, Platform } from 'react-native';

/** Confirmation native (Alert) ou navigateur (window.confirm) selon la plateforme. */
export function confirmAction(title: string, message: string, onOk: () => void, ok = 'Confirmer') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: ok, style: 'destructive', onPress: onOk },
  ]);
}

export function info(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
