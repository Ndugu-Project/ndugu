import { useMemo, useState } from 'react';
import { Share, Text, View } from 'react-native';

import { StatusBadge } from '@/components/shop';
import { goTeamHome, Kpi } from '@/components/team';
import { Button, Card, Chip, Header, Notice, Row, Screen, SectionTitle } from '@/components/ui';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { formatDateTime, formatXOF, paymentColor, paymentLabel } from '@/utils/format';

type Period = 'day' | 'week' | 'month';
const DAYS: Record<Period, number> = { day: 1, week: 7, month: 30 };

export default function Finance() {
  const { orders, products, teamRole } = useApp();
  const [period, setPeriod] = useState<Period>('day');
  const [now] = useState(() => Date.now());

  const stats = useMemo(() => {
    const since = now - DAYS[period] * 86400000;
    const inPeriod = orders.filter((o) => new Date(o.createdAt).getTime() >= since);
    const paid = inPeriod.filter((o) => !['pending_payment', 'cancelled'].includes(o.status));
    const sales = paid.reduce((n, o) => n + o.subtotal, 0);
    const fees = paid.reduce((n, o) => n + o.deliveryFee, 0);
    const cancelled = inPeriod.filter((o) => o.status === 'cancelled').length;
    const cost = paid.reduce(
      (n, o) => n + o.lines.reduce((m, l) => m + (products.find((p) => p.id === l.productId)?.purchasePrice ?? 0) * l.quantity, 0),
      0,
    );
    const top = new Map<string, number>();
    paid.forEach((o) => o.lines.forEach((l) => top.set(l.name, (top.get(l.name) ?? 0) + l.quantity)));
    const zonesCount = new Map<string, number>();
    paid.forEach((o) => zonesCount.set(o.zoneName, (zonesCount.get(o.zoneName) ?? 0) + 1));
    return {
      inPeriod,
      paid,
      sales,
      fees,
      cost,
      cancelRate: inPeriod.length ? Math.round((cancelled / inPeriod.length) * 100) : 0,
      avg: paid.length ? (sales + fees) / paid.length : 0,
      top: [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      zones: [...zonesCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [orders, products, period, now]);

  // Paiements en anomalie : non confirmés depuis plus de 30 min
  const anomalies = orders.filter((o) => o.status === 'pending_payment' && now - new Date(o.createdAt).getTime() > 30 * 60000);

  const exportCsv = () => {
    const header = 'numero;date;client;zone;statut;moyen;sous_total;livraison;total';
    const rows = stats.inPeriod.map((o) => [o.number, o.createdAt, o.customerName, o.zoneName, o.status, o.paymentMethod, o.subtotal, o.deliveryFee, o.total].join(';'));
    Share.share({ title: 'Export Ndugu', message: [header, ...rows].join('\n') }).catch(() => {});
  };

  if (teamRole !== 'admin')
    return (
      <Screen edges={['top', 'bottom']}>
        <Header title="Paiements & CA" onBack={goTeamHome} />
        <Notice tone="danger" text="Données financières réservées à l’administratrice." />
      </Screen>
    );

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Paiements & CA" onBack={goTeamHome} />
      <Row style={{ gap: space.sm }}>
        {(['day', 'week', 'month'] as Period[]).map((p) => (
          <Chip key={p} label={{ day: 'Jour', week: '7 jours', month: '30 jours' }[p]} active={period === p} onPress={() => setPeriod(p)} />
        ))}
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.lg }}>
        <Kpi icon="cash-outline" label="Chiffre d’affaires" value={formatXOF(stats.sales + stats.fees)} sub={`Ventes ${formatXOF(stats.sales)} · Livraison ${formatXOF(stats.fees)}`} />
        <Kpi icon="trending-up-outline" label="Marge brute (ventes)" value={formatXOF(stats.sales - stats.cost)} tone="accent" />
        <Kpi icon="basket-outline" label="Panier moyen" value={formatXOF(stats.avg)} tone="info" />
        <Kpi icon="close-circle-outline" label="Taux d’annulation" value={`${stats.cancelRate} %`} tone="danger" sub={`${stats.paid.length} commande(s) payée(s)`} />
      </View>
      <Button variant="outline" icon="download-outline" title="Exporter en CSV" onPress={exportCsv} style={{ marginTop: space.lg }} />

      <SectionTitle title="Produits les plus vendus" />
      <Card>
        {stats.top.length ? stats.top.map(([n, q]) => <Row key={n} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Text style={font.body}>{n}</Text><Text style={font.small}>{q}</Text></Row>) : <Text style={font.small}>Aucune vente sur la période</Text>}
      </Card>

      <SectionTitle title="Zones les plus actives" />
      <Card>
        {stats.zones.length ? stats.zones.map(([z, n]) => <Row key={z} style={{ justifyContent: 'space-between', paddingVertical: 4 }}><Text style={font.body}>{z}</Text><Text style={font.small}>{n} cmd</Text></Row>) : <Text style={font.small}>—</Text>}
      </Card>

      <SectionTitle title="Transactions" />
      {anomalies.length ? <View style={{ marginBottom: space.sm }}><Notice tone="warning" text={`${anomalies.length} paiement(s) non confirmé(s) depuis plus de 30 min : vérification manuelle.`} /></View> : null}
      <View style={{ gap: space.sm }}>
        {stats.inPeriod.map((o) => (
          <Row key={o.id} style={{ gap: space.md, backgroundColor: colors.surface, padding: space.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            <View style={{ width: 8, alignSelf: 'stretch', borderRadius: 4, backgroundColor: paymentColor[o.paymentMethod] }} />
            <View style={{ flex: 1 }}>
              <Text style={[font.body, { fontWeight: '700' }]}>
                {o.number} · {formatXOF(o.total)}
              </Text>
              <Text style={font.tiny}>
                {paymentLabel[o.paymentMethod]} · {formatDateTime(o.createdAt)}
              </Text>
            </View>
            <StatusBadge status={o.status} />
          </Row>
        ))}
      </View>
    </Screen>
  );
}
