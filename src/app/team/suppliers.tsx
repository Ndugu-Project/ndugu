import { Linking, Pressable, Text, View } from 'react-native';

import { goTeamHome } from '@/components/team';
import { Card, Header, Row, Screen } from '@/components/ui';
import { suppliers } from '@/data/mock';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { formatXOF } from '@/utils/format';

export default function Suppliers() {
  const { products } = useApp();
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Fournisseurs" onBack={goTeamHome} />
      <View style={{ gap: space.md }}>
        {suppliers.map((s) => {
          const items = products.filter((p) => p.supplierId === s.id && !p.archived && !p.pack);
          return (
            <Card key={s.id}>
              <Text style={font.h3}>{s.name}</Text>
              <Text style={font.small}>
                {s.contact} · {s.location}
              </Text>
              <Pressable onPress={() => Linking.openURL(`tel:+221${s.phone.replace(/\s/g, '')}`)}>
                <Text style={{ color: colors.primary, fontWeight: '600', marginTop: 4 }}>📞 {s.phone}</Text>
              </Pressable>
              <View style={{ marginTop: space.md, gap: 4 }}>
                {items.map((p) => (
                  <Row key={p.id} style={{ justifyContent: 'space-between' }}>
                    <Text style={font.body}>
                      {p.emoji} {p.name}
                    </Text>
                    <Text style={font.small}>
                      achat {formatXOF(p.purchasePrice)} / {p.unit} · stock {p.stock}
                    </Text>
                  </Row>
                ))}
              </View>
            </Card>
          );
        })}
      </View>
      <Text style={[font.tiny, { textAlign: 'center', marginTop: space.lg }]}>Commandes d’approvisionnement : à brancher sur l’API.</Text>
    </Screen>
  );
}
