// Données fictives : aucune API pour l'instant.
// Les listes exactes (produits, catégories, zones, fournisseurs) sont [À DÉCIDER] dans le cahier des charges.
import type { Category, Driver, Order, Product, Slot, Supplier, Zone } from './types';

export const DELIVERY_FEE = 1000; // forfait unique [CONFIRMÉ], montant illustratif
export const LOW_STOCK_THRESHOLD = 5; // seuil d'alerte [PROPOSITION]
export const MIN_ORDER_AMOUNT = 0; // [À DÉCIDER]
export const DEMO_OTP = '1234';

export const categories: Category[] = [
  { id: 'feuilles', name: 'Légumes feuilles', emoji: '🥬', group: 'legumes' },
  { id: 'racines', name: 'Racines & tubercules', emoji: '🥕', group: 'legumes' },
  { id: 'fruits-legumes', name: 'Fruits-légumes', emoji: '🍅', group: 'legumes' },
  { id: 'condiments', name: 'Condiments', emoji: '🧄', group: 'legumes' },
  { id: 'locaux', name: 'Produits locaux', emoji: '🐟', group: 'locaux' },
  { id: 'packs', name: 'Packs recettes', emoji: '🍲', group: 'packs' },
];

export const suppliers: Supplier[] = [
  { id: 's1', name: 'GIE Maraîchers des Niayes', contact: 'Awa Diop', phone: '77 123 45 67', location: 'Niayes' },
  { id: 's2', name: 'Coopérative de Thiès', contact: 'Moussa Fall', phone: '76 234 56 78', location: 'Thiès' },
  { id: 's3', name: 'Femmes transformatrices de Joal', contact: 'Fatou Sarr', phone: '78 345 67 89', location: 'Joal-Fadiouth' },
  { id: 's4', name: 'Ferme Peul de Kolda', contact: 'Amadou Ba', phone: '70 456 78 90', location: 'Kolda' },
];

const p = (x: Omit<Product, 'hidden' | 'archived'> & Partial<Pick<Product, 'hidden' | 'archived'>>): Product => ({
  hidden: false,
  archived: false,
  ...x,
});

export const initialProducts: Product[] = [
  // Légumes feuilles
  p({ id: 'chou', name: 'Chou pommé', categoryId: 'feuilles', emoji: '🥬', tint: '#E6F4E1', price: 500, purchasePrice: 300, unit: 'pièce', stock: 40, description: 'Chou bien ferme, idéal pour le thiéboudiène et les salades.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1', featured: true }),
  p({ id: 'salade', name: 'Laitue', categoryId: 'feuilles', emoji: '🥗', tint: '#EAF6E3', price: 300, purchasePrice: 150, unit: 'pièce', stock: 25, description: 'Laitue fraîche cueillie le matin.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'persil', name: 'Persil', categoryId: 'feuilles', emoji: '🌿', tint: '#E3F2DF', price: 200, purchasePrice: 100, unit: 'botte', stock: 60, description: 'Persil frais en botte.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'bissap-feuilles', name: 'Feuilles de bissap', categoryId: 'feuilles', emoji: '🍃', tint: '#E8F1E0', price: 250, purchasePrice: 120, unit: 'botte', stock: 3, description: 'Feuilles d’oseille pour le thiébou diaga ou le sauce.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  // Racines & tubercules
  p({ id: 'carotte', name: 'Carotte', categoryId: 'racines', emoji: '🥕', tint: '#FDEBD8', price: 800, purchasePrice: 500, unit: 'kg', stock: 30, description: 'Carottes croquantes des Niayes.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1', featured: true }),
  p({ id: 'manioc', name: 'Manioc', categoryId: 'racines', emoji: '🍠', tint: '#F4E9DC', price: 600, purchasePrice: 350, unit: 'kg', stock: 22, description: 'Manioc frais, à cuire dans le riz ou en friture.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'patate', name: 'Patate douce', categoryId: 'racines', emoji: '🍠', tint: '#F6E4E0', price: 700, purchasePrice: 400, unit: 'kg', stock: 18, description: 'Patate douce sucrée.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'navet', name: 'Navet', categoryId: 'racines', emoji: '🥔', tint: '#EFEDF6', price: 700, purchasePrice: 400, unit: 'kg', stock: 15, description: 'Navet blanc, incontournable du thiéboudiène.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'pomme-de-terre', name: 'Pomme de terre', categoryId: 'racines', emoji: '🥔', tint: '#F5EEDC', price: 600, purchasePrice: 380, unit: 'kg', stock: 0, description: 'Pomme de terre locale.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  // Fruits-légumes
  p({ id: 'tomate', name: 'Tomate', categoryId: 'fruits-legumes', emoji: '🍅', tint: '#FBE3DF', price: 1000, purchasePrice: 650, unit: 'kg', stock: 35, description: 'Tomates mûres à point.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1', featured: true }),
  p({ id: 'aubergine', name: 'Aubergine', categoryId: 'fruits-legumes', emoji: '🍆', tint: '#EFE4F3', price: 600, purchasePrice: 350, unit: 'kg', stock: 20, description: 'Aubergine violette.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'diakhatou', name: 'Diakhatou', categoryId: 'fruits-legumes', emoji: '🟢', tint: '#E7F2DD', price: 700, purchasePrice: 400, unit: 'kg', stock: 4, description: 'Aubergine amère locale, pour le thiéboudiène.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'gombo', name: 'Gombo', categoryId: 'fruits-legumes', emoji: '🫑', tint: '#E3F1DE', price: 900, purchasePrice: 550, unit: 'kg', stock: 12, description: 'Gombo tendre pour soupou kandja.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'poivron', name: 'Poivron', categoryId: 'fruits-legumes', emoji: '🫑', tint: '#E4F3E2', price: 1200, purchasePrice: 800, unit: 'kg', stock: 10, description: 'Poivron vert.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'courge', name: 'Courge (potiron)', categoryId: 'fruits-legumes', emoji: '🎃', tint: '#FDE9D3', price: 500, purchasePrice: 300, unit: 'kg', stock: 14, description: 'Potiron à chair orange.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  // Condiments
  p({ id: 'oignon', name: 'Oignon', categoryId: 'condiments', emoji: '🧅', tint: '#F6E8E3', price: 700, purchasePrice: 450, unit: 'kg', stock: 50, description: 'Oignon local, bien sec.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1', featured: true }),
  p({ id: 'ail', name: 'Ail', categoryId: 'condiments', emoji: '🧄', tint: '#F3F1EA', price: 300, purchasePrice: 150, unit: 'tas', stock: 40, description: 'Têtes d’ail en tas.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'piment', name: 'Piment', categoryId: 'condiments', emoji: '🌶️', tint: '#FBE1DD', price: 200, purchasePrice: 100, unit: 'tas', stock: 45, description: 'Piment frais en tas.', origin: 'GIE Maraîchers des Niayes', supplierId: 's1' }),
  p({ id: 'citron', name: 'Citron vert', categoryId: 'condiments', emoji: '🍋', tint: '#EEF5D9', price: 500, purchasePrice: 300, unit: 'kg', stock: 16, description: 'Citron vert juteux.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  // Produits locaux
  p({ id: 'guetj', name: 'Guedj', categoryId: 'locaux', emoji: '🐟', tint: '#E9EEF2', price: 1500, purchasePrice: 900, unit: 'sachet', stock: 20, description: 'Poisson séché et fermenté, pour relever le riz et les sauces.', origin: 'Femmes transformatrices de Joal', supplierId: 's3', featured: true }),
  p({ id: 'yet', name: 'Yet', categoryId: 'locaux', emoji: '🐚', tint: '#F1ECE6', price: 1000, purchasePrice: 600, unit: 'sachet', stock: 18, description: 'Cymbium fermenté et séché, goût puissant.', origin: 'Femmes transformatrices de Joal', supplierId: 's3' }),
  p({ id: 'yap', name: 'Yap (viande séchée)', categoryId: 'locaux', emoji: '🥩', tint: '#F6E3E0', price: 2500, purchasePrice: 1700, unit: 'sachet', stock: 8, description: 'Viande séchée traditionnelle.', origin: 'Ferme Peul de Kolda', supplierId: 's4' }),
  p({ id: 'beurre', name: 'Beurre de karité / diwu nior', categoryId: 'locaux', emoji: '🧈', tint: '#FBF3D9', price: 2000, purchasePrice: 1300, unit: 'pot', stock: 12, description: 'Beurre local artisanal.', origin: 'Ferme Peul de Kolda', supplierId: 's4' }),
  p({ id: 'tamarin', name: 'Tamarin (dakhar)', categoryId: 'locaux', emoji: '🟤', tint: '#F1E7DC', price: 500, purchasePrice: 250, unit: 'sachet', stock: 0, description: 'Pulpe de tamarin pour sauces et jus.', origin: 'Coopérative de Thiès', supplierId: 's2' }),
  p({ id: 'huile-palme', name: 'Huile de palme', categoryId: 'locaux', emoji: '🫙', tint: '#FCE6D4', price: 1800, purchasePrice: 1200, unit: 'litre', stock: 10, description: 'Huile de palme rouge de Casamance.', origin: 'Ferme Peul de Kolda', supplierId: 's4', hidden: true }),
  // Pack
  p({
    id: 'pack-thieb',
    name: 'Pack thiéboudiène',
    categoryId: 'packs',
    emoji: '🍲',
    tint: '#FDEBD8',
    price: 6000, // prix fixe illustratif : somme ou prix fixe [À DÉCIDER]
    purchasePrice: 3800,
    unit: 'pack',
    stock: 10,
    description: 'Tous les légumes et condiments pour un thiéboudiène familial (6 à 8 personnes). Le poisson et le riz ne sont pas inclus.',
    origin: 'Composé par Ndugu',
    supplierId: 's1',
    featured: true,
    pack: [
      { productId: 'chou', quantity: 1 },
      { productId: 'carotte', quantity: 1 },
      { productId: 'manioc', quantity: 1 },
      { productId: 'navet', quantity: 0.5 },
      { productId: 'aubergine', quantity: 0.5 },
      { productId: 'diakhatou', quantity: 0.5 },
      { productId: 'courge', quantity: 0.5 },
      { productId: 'oignon', quantity: 1 },
      { productId: 'piment', quantity: 1 },
      { productId: 'persil', quantity: 1 },
      { productId: 'ail', quantity: 1 },
      { productId: 'guetj', quantity: 1 },
      { productId: 'yet', quantity: 1 },
    ],
  }),
];

export const zones: Zone[] = [
  { id: 'plateau', name: 'Plateau', served: true },
  { id: 'medina', name: 'Médina', served: true },
  { id: 'fann', name: 'Fann / Point E', served: true },
  { id: 'mermoz', name: 'Mermoz / Sacré-Cœur', served: true },
  { id: 'ouakam', name: 'Ouakam', served: true },
  { id: 'liberte', name: 'Liberté / Sicap', served: true },
  { id: 'almadies', name: 'Almadies / Ngor', served: true },
  { id: 'grand-yoff', name: 'Grand Yoff', served: true },
  { id: 'parcelles', name: 'Parcelles Assainies', served: false },
  { id: 'pikine', name: 'Pikine', served: false },
  { id: 'rufisque', name: 'Rufisque', served: false },
];

export const drivers: Driver[] = [
  { id: 'd1', name: 'Ibrahima Ndiaye', phone: '77 987 65 43', available: true, capacity: 8 },
  { id: 'd2', name: 'Cheikh Mbaye', phone: '76 876 54 32', available: true, capacity: 8 },
  { id: 'd3', name: 'Ousmane Sy', phone: '78 765 43 21', available: false, capacity: 6 },
];

// Créneaux d'une heure (durée, heure limite et capacité : [À DÉCIDER])
const FULL_SLOTS = new Set(['today-12', 'tomorrow-10']);
export function buildSlots(now = new Date()): Slot[] {
  const out: Slot[] = [];
  const hour = now.getHours();
  for (const day of ['today', 'tomorrow'] as const) {
    for (let h = 9; h < 20; h++) {
      if (day === 'today' && h <= hour + 1) continue; // délai minimal de préparation
      const id = `${day}-${h}`;
      out.push({ id, day, start: h, end: h + 1, full: FULL_SLOTS.has(id) });
    }
  }
  return out;
}

export function slotLabel(s: Slot) {
  return `${s.day === 'today' ? "Aujourd'hui" : 'Demain'}, ${s.start} h – ${s.end} h`;
}

// Quelques commandes existantes pour peupler l'historique et le back-office.
const iso = (minAgo: number) => new Date(Date.now() - minAgo * 60000).toISOString();
const mkAddr = (zoneId: string, street: string, landmark: string, phone: string) => ({
  id: `a-${zoneId}`,
  label: 'Maison',
  zoneId,
  street,
  landmark,
  details: '',
  phone,
  isDefault: true,
});

export const seedOrders: Order[] = [
  {
    id: 'o121',
    number: 'NDG-000121',
    customerName: 'Mariama Diallo',
    customerPhone: '77 111 22 33',
    lines: [
      { productId: 'tomate', name: 'Tomate', emoji: '🍅', unit: 'kg', unitPrice: 1000, quantity: 2 },
      { productId: 'oignon', name: 'Oignon', emoji: '🧅', unit: 'kg', unitPrice: 700, quantity: 1 },
    ],
    subtotal: 2700,
    deliveryFee: 1000,
    discount: 0,
    total: 3700,
    address: mkAddr('mermoz', 'Rue MZ-12', 'En face de la pharmacie Mermoz', '77 111 22 33'),
    zoneName: 'Mermoz / Sacré-Cœur',
    slot: { id: 'today-11', day: 'today', start: 11, end: 12, full: false },
    slotLabel: "Aujourd'hui, 11 h – 12 h",
    paymentMethod: 'wave',
    status: 'paid',
    history: [
      { status: 'pending_payment', at: iso(50) },
      { status: 'paid', at: iso(48) },
    ],
    createdAt: iso(50),
  },
  {
    id: 'o122',
    number: 'NDG-000122',
    customerName: 'Abdou Seck',
    customerPhone: '76 444 55 66',
    lines: [
      { productId: 'pack-thieb', name: 'Pack thiéboudiène', emoji: '🍲', unit: 'pack', unitPrice: 6000, quantity: 1 },
    ],
    subtotal: 6000,
    deliveryFee: 1000,
    discount: 0,
    total: 7000,
    address: mkAddr('ouakam', 'Cité Avion', 'Derrière la mosquée de la Divinité', '76 444 55 66'),
    zoneName: 'Ouakam',
    slot: { id: 'today-13', day: 'today', start: 13, end: 14, full: false },
    slotLabel: "Aujourd'hui, 13 h – 14 h",
    paymentMethod: 'orange_money',
    status: 'ready',
    history: [
      { status: 'pending_payment', at: iso(120) },
      { status: 'paid', at: iso(118) },
      { status: 'preparing', at: iso(60) },
      { status: 'ready', at: iso(20) },
    ],
    createdAt: iso(120),
  },
  {
    id: 'o123',
    number: 'NDG-000123',
    customerName: 'Khady Faye',
    customerPhone: '78 777 88 99',
    lines: [
      { productId: 'guetj', name: 'Guedj', emoji: '🐟', unit: 'sachet', unitPrice: 1500, quantity: 1 },
      { productId: 'carotte', name: 'Carotte', emoji: '🥕', unit: 'kg', unitPrice: 800, quantity: 2 },
    ],
    subtotal: 3100,
    deliveryFee: 1000,
    discount: 0,
    total: 4100,
    address: mkAddr('medina', 'Rue 11 x 22', 'À côté du marché Tilène', '78 777 88 99'),
    zoneName: 'Médina',
    slot: { id: 'today-12', day: 'today', start: 12, end: 13, full: false },
    slotLabel: "Aujourd'hui, 12 h – 13 h",
    paymentMethod: 'wave',
    status: 'ready',
    history: [
      { status: 'pending_payment', at: iso(140) },
      { status: 'paid', at: iso(139) },
      { status: 'preparing', at: iso(80) },
      { status: 'ready', at: iso(30) },
    ],
    createdAt: iso(140),
  },
  {
    id: 'o120',
    number: 'NDG-000120',
    customerName: 'Mariama Diallo',
    customerPhone: '77 111 22 33',
    lines: [
      { productId: 'chou', name: 'Chou pommé', emoji: '🥬', unit: 'pièce', unitPrice: 500, quantity: 2 },
      { productId: 'beurre', name: 'Beurre de karité / diwu nior', emoji: '🧈', unit: 'pot', unitPrice: 2000, quantity: 1 },
    ],
    subtotal: 3000,
    deliveryFee: 1000,
    discount: 0,
    total: 4000,
    address: mkAddr('mermoz', 'Rue MZ-12', 'En face de la pharmacie Mermoz', '77 111 22 33'),
    zoneName: 'Mermoz / Sacré-Cœur',
    slot: { id: 'tomorrow-18', day: 'tomorrow', start: 18, end: 19, full: false },
    slotLabel: 'Hier, 18 h – 19 h',
    paymentMethod: 'orange_money',
    status: 'delivered',
    history: [
      { status: 'pending_payment', at: iso(1500) },
      { status: 'paid', at: iso(1498) },
      { status: 'preparing', at: iso(1400) },
      { status: 'ready', at: iso(1380) },
      { status: 'delivering', at: iso(1360) },
      { status: 'delivered', at: iso(1330) },
    ],
    createdAt: iso(1500),
    driverId: 'd1',
  },
];
