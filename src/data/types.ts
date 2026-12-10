export type CategoryId = 'feuilles' | 'racines' | 'fruits-legumes' | 'condiments' | 'locaux' | 'packs';

export interface Category {
  id: CategoryId;
  name: string;
  emoji: string;
  group: 'legumes' | 'locaux' | 'packs';
}

export type Unit = 'kg' | 'pièce' | 'botte' | 'sachet' | 'pot' | 'tas' | 'pack' | 'litre';

export interface PackItem {
  productId: string;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: CategoryId;
  emoji: string;
  tint: string;
  price: number; // XOF
  purchasePrice: number; // XOF (marge, visible admin uniquement)
  unit: Unit;
  stock: number;
  hidden: boolean;
  archived: boolean;
  featured?: boolean;
  description: string;
  origin: string; // producteur / provenance
  supplierId: string;
  pack?: PackItem[];
}

export type Availability = 'disponible' | 'limite' | 'rupture' | 'masque';

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface Zone {
  id: string;
  name: string;
  served: boolean;
}

export interface Address {
  id: string;
  label: string;
  zoneId: string;
  street: string; // rue ou repère
  landmark: string; // repère (essentiel au Sénégal)
  details: string; // bâtiment, étage
  phone: string;
  isDefault: boolean;
}

export interface Slot {
  id: string;
  day: 'today' | 'tomorrow';
  start: number; // heure
  end: number;
  full: boolean;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'cancelled'
  | 'problem';

export type PaymentMethod = 'wave' | 'orange_money';

export interface OrderLine {
  productId: string;
  name: string;
  emoji: string;
  unit: Unit;
  unitPrice: number;
  quantity: number;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string; // ISO
  note?: string;
}

export interface Order {
  id: string;
  number: string; // NDG-000123
  customerName: string;
  customerPhone: string;
  lines: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  address: Address;
  zoneName: string;
  slot: Slot;
  slotLabel: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  history: StatusEvent[];
  createdAt: string;
  driverId?: string;
  stopIndex?: number;
  problemNote?: string;
}

export interface User {
  firstName: string;
  lastName: string;
  phone: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  available: boolean;
  capacity: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  location: string;
}

export interface StockMove {
  id: string;
  productId: string;
  delta: number;
  reason: 'entree' | 'ajustement' | 'commande' | 'annulation';
  at: string;
  by: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  orderId?: string;
  audience: 'client' | 'team';
  priority?: boolean;
}

export type TeamRole = 'admin' | 'preparateur' | 'stock' | 'livreur';
