import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Badge, Button, Card, Chip, Field, Header, Notice, Row, Screen } from '@/components/ui';
import { categories, LOW_STOCK_THRESHOLD, suppliers } from '@/data/mock';
import type { CategoryId, Unit } from '@/data/types';
import { useApp } from '@/store/AppStore';
import { colors, font, space } from '@/theme';
import { confirmAction } from '@/utils/confirm';
import { availabilityColor, availabilityLabel, formatDateTime, formatXOF } from '@/utils/format';

const UNITS: Unit[] = ['kg', 'pièce', 'botte', 'sachet', 'pot', 'tas', 'litre', 'pack'];
const REASON = { entree: 'Entrée', ajustement: 'Ajustement', commande: 'Commande', annulation: 'Annulation' };

export default function TeamProduct() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { productById, updateProduct, adjustStock, addProduct, availability, stockMoves, teamRole } = useApp();
  const isNew = id === 'new';
  const p = isNew ? undefined : productById(id);

  const [name, setName] = useState(p?.name ?? '');
  const [categoryId, setCategoryId] = useState<CategoryId>(p?.categoryId ?? 'feuilles');
  const [unit, setUnit] = useState<Unit>(p?.unit ?? 'kg');
  const [price, setPrice] = useState(String(p?.price ?? ''));
  const [purchase, setPurchase] = useState(String(p?.purchasePrice ?? ''));
  const [description, setDescription] = useState(p?.description ?? '');
  const [supplierId, setSupplierId] = useState(p?.supplierId ?? suppliers[0].id);
  const [emoji, setEmoji] = useState(p?.emoji ?? '🥬');
  const [initialStock, setInitialStock] = useState('0');
  const [entry, setEntry] = useState('');
  const [saved, setSaved] = useState(false);

  if (!isNew && !p) return <Screen><Header title="Produit introuvable" onBack={() => router.back()} /></Screen>;

  const priceN = parseInt(price, 10);
  const purchaseN = parseInt(purchase, 10);
  const valid = name.trim().length > 1 && priceN > 0 && purchaseN >= 0;
  const margin = priceN > 0 && purchaseN >= 0 ? Math.round(((priceN - purchaseN) / priceN) * 100) : null;
  const supplier = suppliers.find((s) => s.id === supplierId)!;
  const moves = p ? stockMoves.filter((m) => m.productId === p.id).slice(0, 10) : [];

  const save = () => {
    if (!valid) return;
    const patch = { name: name.trim(), categoryId, unit, price: priceN, purchasePrice: purchaseN, description: description.trim(), supplierId, origin: supplier.name, emoji };
    if (isNew) {
      addProduct({ ...patch, tint: colors.primarySoft, stock: parseInt(initialStock, 10) || 0, hidden: false, archived: false });
      router.back();
    } else {
      updateProduct(p!.id, patch);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    }
  };

  const a = p ? availability(p) : null;

  return (
    <Screen edges={['top', 'bottom']} footer={<Button title={isNew ? 'Créer le produit' : 'Enregistrer'} disabled={!valid} onPress={save} />}>
      <Header title={isNew ? 'Nouveau produit' : p!.name} onBack={() => router.back()} />
      {saved ? <Notice tone="success" text="Modifications enregistrées : visibles immédiatement dans l’app client." /> : null}

      {p && a ? (
        <Card style={{ marginTop: space.md, gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={font.h3}>Stock : {p.stock} {p.unit}</Text>
            <Badge label={availabilityLabel[a]} fg={availabilityColor[a].fg} bg={availabilityColor[a].bg} />
          </Row>
          {p.stock <= LOW_STOCK_THRESHOLD ? <Notice tone="warning" text={`Sous le seuil d’alerte (${LOW_STOCK_THRESHOLD}).`} /> : null}
          <Row style={{ gap: space.sm, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Field label="Entrée de marchandise" value={entry} onChangeText={setEntry} keyboardType="numeric" placeholder="Quantité reçue" />
            </View>
            <Button small title="Ajouter" style={{ marginBottom: space.lg }} disabled={!(parseFloat(entry) > 0)} onPress={() => { adjustStock(p.id, parseFloat(entry), 'entree'); setEntry(''); }} />
          </Row>
          <Row style={{ gap: space.sm }}>
            <Button small variant="outline" style={{ flex: 1 }} title="Mettre en rupture" onPress={() => adjustStock(p.id, -p.stock)} />
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={font.body}>Masquer (produit de saison)</Text>
            <Switch value={p.hidden} onValueChange={(v) => updateProduct(p.id, { hidden: v })} trackColor={{ true: colors.primary, false: colors.border }} />
          </Row>
          {moves.length ? (
            <View>
              <Text style={[font.small, { fontWeight: '700', marginBottom: 4 }]}>Derniers mouvements</Text>
              {moves.map((m) => (
                <Text key={m.id} style={font.tiny}>
                  {formatDateTime(m.at)} · {REASON[m.reason]} {m.delta > 0 ? '+' : ''}
                  {m.delta} · {m.by}
                </Text>
              ))}
            </View>
          ) : null}
        </Card>
      ) : null}

      <View style={{ marginTop: space.xl }}>
        <Field label="Nom" value={name} onChangeText={setName} />
        <Field label="Icône (emoji, en attendant les photos)" value={emoji} onChangeText={setEmoji} maxLength={4} />
        <Text style={styles.label}>Catégorie</Text>
        <View style={styles.wrap}>
          {categories.map((c) => (
            <Chip key={c.id} icon={c.emoji} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
          ))}
        </View>
        <Text style={styles.label}>Unité de vente</Text>
        <View style={styles.wrap}>
          {UNITS.map((u) => (
            <Chip key={u} label={u} active={unit === u} onPress={() => setUnit(u)} />
          ))}
        </View>
        <Row style={{ gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Field label="Prix de vente (F)" value={price} onChangeText={setPrice} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Prix d’achat (F)" value={purchase} onChangeText={setPurchase} keyboardType="numeric" />
          </View>
        </Row>
        {margin !== null && teamRole === 'admin' ? <Text style={[font.small, { marginTop: -8, marginBottom: space.lg }]}>Marge : {margin} % ({formatXOF(priceN - purchaseN)} / {unit})</Text> : null}
        {isNew ? <Field label="Stock initial" value={initialStock} onChangeText={setInitialStock} keyboardType="numeric" /> : null}
        <Field label="Description" value={description} onChangeText={setDescription} multiline />
        <Text style={styles.label}>Fournisseur</Text>
        <View style={styles.wrap}>
          {suppliers.map((s) => (
            <Chip key={s.id} label={s.name} active={supplierId === s.id} onPress={() => setSupplierId(s.id)} />
          ))}
        </View>
      </View>

      {p ? (
        <Pressable
          onPress={() =>
            confirmAction('Archiver ce produit ?', 'Il disparaît du catalogue mais reste dans l’historique des commandes.', () => {
              updateProduct(p.id, { archived: true });
              router.back();
            }, 'Archiver')
          }
          style={{ alignSelf: 'center', marginTop: space.lg }}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Archiver le produit</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
});
