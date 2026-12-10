import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Badge, Button, Card, Empty, Header, Row, Screen } from '@/components/ui';
import { zones } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';

export default function Addresses() {
  const { addresses, setDefaultAddress, removeAddress } = useApp();
  return (
    <Screen edges={['top', 'bottom']} footer={<Button title="Nouvelle adresse" icon="add" onPress={() => router.push('/address/edit')} />}>
      <Header title="Mes adresses" onBack={() => router.back()} />
      {!addresses.length ? <Empty icon="location-outline" title="Aucune adresse" text="Ajoutez une adresse avec un repère pour faciliter la livraison." /> : null}
      <View style={{ gap: space.md }}>
        {addresses.map((a) => {
          const z = zones.find((x) => x.id === a.zoneId);
          return (
            <Card key={a.id} onPress={() => setDefaultAddress(a.id)} style={a.isDefault ? { borderColor: colors.primary } : undefined}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row style={{ gap: space.sm }}>
                  <Ionicons name={a.isDefault ? 'radio-button-on' : 'radio-button-off'} size={20} color={a.isDefault ? colors.primary : colors.textMuted} />
                  <Text style={font.h3}>{a.label}</Text>
                  {a.isDefault ? <Badge label="Par défaut" fg={colors.primary} bg={colors.primarySoft} /> : null}
                </Row>
                <Row style={{ gap: space.lg }}>
                  <Pressable hitSlop={8} onPress={() => router.push({ pathname: '/address/edit', params: { id: a.id } })}>
                    <Ionicons name="create-outline" size={20} color={colors.primary} />
                  </Pressable>
                  <Pressable hitSlop={8} onPress={() => confirmAction('Supprimer cette adresse ?', a.label, () => removeAddress(a.id), 'Supprimer')}>
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </Pressable>
                </Row>
              </Row>
              <Text style={[font.body, { marginTop: space.sm }]}>{z?.name}</Text>
              <Text style={font.small}>{a.street}</Text>
              <Text style={font.small}>Repère : {a.landmark}</Text>
              {!z?.served ? <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>Zone non desservie pour le moment</Text> : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
