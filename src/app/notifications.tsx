import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Empty, Header, Screen } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, radius, space } from '@/theme';
import { formatDateTime } from '@/utils/format';

export default function Notifications() {
  const { audience = 'client' } = useLocalSearchParams<{ audience?: 'client' | 'team' }>();
  const { notifications, markNotificationsRead } = useApp();
  const list = notifications.filter((n) => n.audience === audience);

  useEffect(() => {
    return () => markNotificationsRead(audience);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Notifications" onBack={() => router.back()} />
      {!list.length ? <Empty icon="notifications-off-outline" title="Aucune notification" /> : null}
      <View style={{ gap: space.sm }}>
        {list.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => n.orderId && router.push(audience === 'team' ? `/team/order/${n.orderId}` : `/order/${n.orderId}`)}
            style={{
              flexDirection: 'row',
              gap: space.md,
              padding: space.md,
              borderRadius: radius.lg,
              backgroundColor: n.read ? colors.surface : colors.primarySoft,
              borderWidth: 1,
              borderColor: n.priority ? colors.danger : colors.border,
            }}>
            <Ionicons name={n.priority ? 'alert-circle' : 'notifications'} size={20} color={n.priority ? colors.danger : colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[font.body, { fontWeight: '700' }]}>{n.title}</Text>
              <Text style={font.small}>{n.body}</Text>
              <Text style={[font.tiny, { marginTop: 4 }]}>{formatDateTime(n.at)}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
