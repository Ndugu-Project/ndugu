import type { Availability, OrderStatus, PaymentMethod, Product, Unit } from '@/data/types';
import { LOW_STOCK_THRESHOLD } from '@/data/mock';
import { colors } from '@/theme';

export function formatXOF(n: number) {
  const s = Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${s} F`;
}

export function priceUnit(price: number, unit: Unit) {
  return `${formatXOF(price)} / ${unit}`;
}

export function formatQty(q: number) {
  return Number.isInteger(q) ? String(q) : q.toString().replace('.', ',');
}

export function formatDateTime(isoStr: string) {
  const d = new Date(isoStr);
  const date = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${time}`;
}

export function formatTime(isoStr: string) {
  return new Date(isoStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** Disponibilité d'un produit simple (4 états du cahier des charges). */
export function baseAvailability(p: Product): Availability {
  if (p.hidden || p.archived) return 'masque';
  if (p.stock <= 0) return 'rupture';
  if (p.stock <= LOW_STOCK_THRESHOLD) return 'limite';
  return 'disponible';
}

export const availabilityLabel: Record<Availability, string> = {
  disponible: 'Disponible',
  limite: 'Stock limité',
  rupture: 'Rupture',
  masque: 'Masqué',
};

export const availabilityColor: Record<Availability, { fg: string; bg: string }> = {
  disponible: { fg: colors.primary, bg: colors.primarySoft },
  limite: { fg: colors.warning, bg: colors.warningSoft },
  rupture: { fg: colors.danger, bg: colors.dangerSoft },
  masque: { fg: colors.textMuted, bg: colors.border },
};

export const statusLabel: Record<OrderStatus, string> = {
  pending_payment: 'En attente de paiement',
  paid: 'Payée',
  preparing: 'En préparation',
  ready: 'Prête',
  delivering: 'En livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  problem: 'Problème',
};

export const statusColor: Record<OrderStatus, { fg: string; bg: string }> = {
  pending_payment: { fg: colors.warning, bg: colors.warningSoft },
  paid: { fg: colors.info, bg: colors.infoSoft },
  preparing: { fg: colors.accent, bg: colors.accentSoft },
  ready: { fg: colors.primaryDark, bg: colors.primarySoft },
  delivering: { fg: colors.info, bg: colors.infoSoft },
  delivered: { fg: colors.primary, bg: colors.primarySoft },
  cancelled: { fg: colors.textMuted, bg: colors.border },
  problem: { fg: colors.danger, bg: colors.dangerSoft },
};

export const ORDER_FLOW: OrderStatus[] = ['pending_payment', 'paid', 'preparing', 'ready', 'delivering', 'delivered'];

// Annulation client autorisée jusqu'à « En préparation » (suggestion du CDC, [À DÉCIDER])
export const CLIENT_CANCELLABLE: OrderStatus[] = ['pending_payment', 'paid', 'preparing'];

export const paymentLabel: Record<PaymentMethod, string> = {
  wave: 'Wave',
  orange_money: 'Orange Money',
};

export const paymentColor: Record<PaymentMethod, string> = {
  wave: '#1DC4F2',
  orange_money: '#FF7900',
};

/** Normalise un numéro sénégalais : 9 chiffres commençant par 7. */
export function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, '').replace(/^221/, '');
  return digits;
}

export function isValidSnPhone(raw: string) {
  return /^7[05678]\d{7}$/.test(normalizePhone(raw));
}

export function prettyPhone(raw: string) {
  const d = normalizePhone(raw);
  if (d.length !== 9) return raw;
  return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
}
