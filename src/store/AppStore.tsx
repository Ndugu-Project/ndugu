// Store local de l'application (aucune API) : il simule la « base de données unique »
// partagée par l'app client et le back-office, persistée sur l'appareil.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import {
  DELIVERY_FEE,
  drivers as seedDrivers,
  initialProducts,
  LOW_STOCK_THRESHOLD,
  seedOrders,
  slotLabel,
  zones,
} from '@/data/mock';
import type {
  Address,
  Availability,
  CartLine,
  Driver,
  Notification,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Slot,
  StockMove,
  TeamRole,
  User,
} from '@/data/types';
import { baseAvailability, formatTime, statusLabel } from '@/utils/format';

const STORAGE_KEY = 'ndugu-state-v1';

interface State {
  user: User | null;
  addresses: Address[];
  cart: CartLine[];
  products: Product[];
  orders: Order[];
  drivers: Driver[];
  stockMoves: StockMove[];
  notifications: Notification[];
  orderSeq: number;
  teamRole: TeamRole | null;
  currentDriverId: string;
}

const initialState: State = {
  user: null,
  addresses: [],
  cart: [],
  products: initialProducts,
  orders: seedOrders,
  drivers: seedDrivers,
  stockMoves: [],
  notifications: [],
  orderSeq: 124,
  teamRole: null,
  currentDriverId: 'd1',
};

const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; reason: 'empty' | 'address' | 'zone' | 'slot' | 'stock' | 'min'; unavailable?: string[] };

function useAppState() {
  const [state, setState] = useState<State>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Chargement / sauvegarde : le panier est conservé si le client quitte l'app.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState({ ...initialState, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);
  useEffect(() => {
    if (hydrated) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const update = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), []);

  // ---------- Sélecteurs ----------
  const productById = useCallback((id: string) => state.products.find((p) => p.id === id), [state.products]);

  const availability = useCallback(
    (p: Product): Availability => {
      const base = baseAvailability(p);
      if (base === 'masque' || base === 'rupture' || !p.pack) return base;
      // Un pack est indisponible si l'un de ses produits est en rupture ([À DÉCIDER] : ou remplacé)
      const broken = p.pack.some((it) => {
        const c = state.products.find((x) => x.id === it.productId);
        return !c || baseAvailability(c) === 'rupture' || c.archived;
      });
      return broken ? 'rupture' : base;
    },
    [state.products],
  );

  const cartDetailed = useMemo(
    () =>
      state.cart
        .map((l) => ({ ...l, product: state.products.find((p) => p.id === l.productId)! }))
        .filter((l) => l.product),
    [state.cart, state.products],
  );
  const cartCount = state.cart.reduce((n, l) => n + l.quantity, 0);
  const subtotal = cartDetailed.reduce((n, l) => n + l.product.price * l.quantity, 0);
  const deliveryFee = state.cart.length ? DELIVERY_FEE : 0;
  const discount = 0; // structure prête pour les codes promo (hors MVP)
  const total = subtotal + deliveryFee - discount;

  const myOrders = useMemo(
    () =>
      state.user
        ? state.orders
            .filter((o) => o.customerPhone.replace(/\s/g, '') === state.user!.phone.replace(/\s/g, ''))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state.orders, state.user],
  );

  // ---------- Notifications ----------
  const notify = (s: State, n: Omit<Notification, 'id' | 'at' | 'read'>): State => ({
    ...s,
    notifications: [{ ...n, id: uid(), at: now(), read: false }, ...s.notifications].slice(0, 80),
  });

  const markNotificationsRead = (audience: 'client' | 'team') =>
    update((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.audience === audience ? { ...n, read: true } : n)),
    }));

  // ---------- Auth ----------
  const login = (user: User) =>
    update((s) => {
      // Un numéro = un compte [PROPOSITION] : on garde les adresses si c'est le même numéro.
      const same = s.user?.phone === user.phone;
      return { ...s, user, addresses: same ? s.addresses : [] };
    });
  const logout = () => {
    supabase.auth.signOut();
    update((s) => ({ ...s, user: null, teamRole: null }));
  };
  const updateProfile = (patch: Partial<User>) =>
    update((s) => (s.user ? { ...s, user: { ...s.user, ...patch } } : s));
  const deleteAccount = () => {
    // Profil anonymisé et adresses supprimées côté serveur, puis déconnexion
    supabase.rpc('delete_my_account').then(() => supabase.auth.signOut());
    update((s) => ({ ...s, user: null, addresses: [], cart: [], teamRole: null }));
  };

  // ---------- Adresses ----------
  const saveAddress = (a: Omit<Address, 'id'> & { id?: string }) =>
    update((s) => {
      const id = a.id ?? uid();
      let list = s.addresses.filter((x) => x.id !== id);
      const isDefault = a.isDefault || list.length === 0;
      if (isDefault) list = list.map((x) => ({ ...x, isDefault: false }));
      return { ...s, addresses: [...list, { ...a, id, isDefault }] };
    });
  const removeAddress = (id: string) =>
    update((s) => {
      const list = s.addresses.filter((x) => x.id !== id);
      if (list.length && !list.some((x) => x.isDefault)) list[0] = { ...list[0], isDefault: true };
      return { ...s, addresses: list };
    });
  const setDefaultAddress = (id: string) =>
    update((s) => ({ ...s, addresses: s.addresses.map((x) => ({ ...x, isDefault: x.id === id })) }));

  // ---------- Panier ----------
  const addToCart = (productId: string, qty = 1) =>
    update((s) => {
      const existing = s.cart.find((l) => l.productId === productId);
      const cart = existing
        ? s.cart.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + qty } : l))
        : [...s.cart, { productId, quantity: qty }];
      return { ...s, cart };
    });
  const setCartQty = (productId: string, quantity: number) =>
    update((s) => ({
      ...s,
      cart:
        quantity <= 0
          ? s.cart.filter((l) => l.productId !== productId)
          : s.cart.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
    }));
  const removeFromCart = (productId: string) =>
    update((s) => ({ ...s, cart: s.cart.filter((l) => l.productId !== productId) }));
  const clearCart = () => update((s) => ({ ...s, cart: [] }));

  const cartUnavailable = useMemo(
    () =>
      cartDetailed.filter((l) => {
        const a = availability(l.product);
        return a === 'rupture' || a === 'masque' || l.product.stock < l.quantity;
      }),
    [cartDetailed, availability],
  );

  // ---------- Commande ----------
  const placeOrder = (args: { addressId?: string; slot?: Slot; paymentMethod: PaymentMethod }): PlaceOrderResult => {
    const s = stateRef.current;
    if (!s.cart.length || !s.user) return { ok: false, reason: 'empty' };
    if (cartUnavailable.length)
      return { ok: false, reason: 'stock', unavailable: cartUnavailable.map((l) => l.product.name) };
    const address = s.addresses.find((a) => a.id === args.addressId);
    if (!address) return { ok: false, reason: 'address' };
    const zone = zones.find((z) => z.id === address.zoneId);
    if (!zone?.served) return { ok: false, reason: 'zone' };
    if (!args.slot || args.slot.full) return { ok: false, reason: 'slot' };

    const seq = s.orderSeq;
    const order: Order = {
      id: `o${seq}`,
      number: `NDG-${String(seq).padStart(6, '0')}`,
      customerName: `${s.user.firstName} ${s.user.lastName}`,
      customerPhone: s.user.phone,
      lines: cartDetailed.map((l) => ({
        productId: l.productId,
        name: l.product.name,
        emoji: l.product.emoji,
        unit: l.product.unit,
        unitPrice: l.product.price,
        quantity: l.quantity,
      })),
      subtotal,
      deliveryFee,
      discount,
      total,
      address,
      zoneName: zone.name,
      slot: args.slot,
      slotLabel: slotLabel(args.slot),
      paymentMethod: args.paymentMethod,
      status: 'pending_payment',
      history: [{ status: 'pending_payment', at: now() }],
      createdAt: now(),
    };

    update((st) => {
      // Réservation du stock
      const moves: StockMove[] = [];
      const products = st.products.map((p) => {
        const line = st.cart.find((l) => l.productId === p.id);
        if (!line) return p;
        moves.push({ id: uid(), productId: p.id, delta: -line.quantity, reason: 'commande', at: now(), by: order.number });
        return { ...p, stock: Math.max(0, p.stock - line.quantity) };
      });
      let next: State = {
        ...st,
        products,
        cart: [],
        orders: [order, ...st.orders],
        orderSeq: seq + 1,
        stockMoves: [...moves, ...st.stockMoves],
      };
      next = notify(next, {
        audience: 'client',
        title: 'Commande enregistrée',
        body: `${order.number} est en attente de paiement.`,
        orderId: order.id,
      });
      next = notify(next, {
        audience: 'team',
        title: 'Nouvelle commande',
        body: `${order.number} · ${order.customerName} · ${order.zoneName}`,
        orderId: order.id,
      });
      return next;
    });
    return { ok: true, order };
  };

  const setOrderStatus = (orderId: string, status: OrderStatus, note?: string) =>
    update((s) => {
      const o = s.orders.find((x) => x.id === orderId);
      if (!o || o.status === status) return s;
      let products = s.products;
      let stockMoves = s.stockMoves;
      if (status === 'cancelled') {
        // Libère le stock réservé
        products = s.products.map((p) => {
          const line = o.lines.find((l) => l.productId === p.id);
          return line ? { ...p, stock: p.stock + line.quantity } : p;
        });
        stockMoves = [
          ...o.lines.map((l) => ({
            id: uid(),
            productId: l.productId,
            delta: l.quantity,
            reason: 'annulation' as const,
            at: now(),
            by: o.number,
          })),
          ...stockMoves,
        ];
      }
      const updated: Order = {
        ...o,
        status,
        problemNote: status === 'problem' ? note : o.problemNote,
        history: [...o.history, { status, at: now(), note }],
      };
      let next: State = { ...s, products, stockMoves, orders: s.orders.map((x) => (x.id === orderId ? updated : x)) };
      const clientMsg: Partial<Record<OrderStatus, string>> = {
        paid: `Paiement reçu pour ${o.number}. Merci !`,
        preparing: `${o.number} est en cours de préparation.`,
        delivering: `${o.number} est en route. Arrivée estimée : ${o.slotLabel.split(', ')[1]}.`,
        delivered: `${o.number} a été livrée. Bon appétit !`,
        cancelled: `${o.number} a été annulée.`,
        problem: `Un problème est survenu sur ${o.number}. Le service client vous contacte.`,
      };
      if (clientMsg[status])
        next = notify(next, { audience: 'client', title: statusLabel[status], body: clientMsg[status]!, orderId });
      next = notify(next, {
        audience: 'team',
        title: `${o.number} → ${statusLabel[status]}`,
        body: note ?? `${o.customerName} · ${formatTime(now())}`,
        orderId,
        priority: status === 'cancelled' || status === 'problem',
      });
      return next;
    });

  /** Simule le webhook Wave / Orange Money. Un second appel est ignoré (idempotence). */
  const confirmPayment = (orderId: string) => {
    const o = stateRef.current.orders.find((x) => x.id === orderId);
    if (!o || o.status !== 'pending_payment') return;
    setOrderStatus(orderId, 'paid');
  };
  const changePaymentMethod = (orderId: string, paymentMethod: PaymentMethod) =>
    update((s) => ({ ...s, orders: s.orders.map((o) => (o.id === orderId ? { ...o, paymentMethod } : o)) }));

  const reorder = (orderId: string) => {
    const o = stateRef.current.orders.find((x) => x.id === orderId);
    if (!o) return 0;
    let added = 0;
    o.lines.forEach((l) => {
      const p = stateRef.current.products.find((x) => x.id === l.productId);
      if (p && availability(p) !== 'rupture' && availability(p) !== 'masque') {
        addToCart(l.productId, l.quantity);
        added++;
      }
    });
    return added;
  };

  // ---------- Back-office : produits & stocks ----------
  const updateProduct = (id: string, patch: Partial<Product>) =>
    update((s) => ({ ...s, products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  const adjustStock = (id: string, delta: number, reason: StockMove['reason'] = 'ajustement') =>
    update((s) => {
      const p = s.products.find((x) => x.id === id);
      if (!p) return s;
      const stock = Math.max(0, p.stock + delta);
      let next: State = {
        ...s,
        products: s.products.map((x) => (x.id === id ? { ...x, stock } : x)),
        stockMoves: [{ id: uid(), productId: id, delta, reason, at: now(), by: s.teamRole ?? 'admin' }, ...s.stockMoves],
      };
      if (stock <= LOW_STOCK_THRESHOLD && p.stock > LOW_STOCK_THRESHOLD)
        next = notify(next, {
          audience: 'team',
          title: 'Stock sous le seuil',
          body: `${p.name} : ${stock} ${p.unit} restant(s)`,
          priority: true,
        });
      return next;
    });

  const addProduct = (p: Omit<Product, 'id'>) =>
    update((s) => ({ ...s, products: [...s.products, { ...p, id: uid() }] }));

  // ---------- Back-office : livraisons ----------
  const assignDriver = (orderId: string, driverId: string | undefined) =>
    update((s) => ({
      ...s,
      orders: s.orders.map((o) => (o.id === orderId ? { ...o, driverId, stopIndex: undefined } : o)),
    }));

  /** Version simple [PROPOSITION] : regroupement par zone puis tri par créneau. */
  const autoAssign = () =>
    update((s) => {
      const ready = s.orders
        .filter((o) => o.status === 'ready' && !o.driverId)
        .sort((a, b) => a.zoneName.localeCompare(b.zoneName) || a.slot.start - b.slot.start);
      const available = s.drivers.filter((d) => d.available);
      if (!available.length) return s;
      const load = new Map(available.map((d) => [d.id, s.orders.filter((o) => o.driverId === d.id && o.status !== 'delivered').length]));
      const zoneDriver = new Map<string, string>();
      const assignments = new Map<string, string>();
      for (const o of ready) {
        let d = zoneDriver.get(o.zoneName);
        if (!d || (load.get(d) ?? 0) >= (available.find((x) => x.id === d)?.capacity ?? 0)) {
          d = [...available].sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0].id;
          zoneDriver.set(o.zoneName, d);
        }
        assignments.set(o.id, d);
        load.set(d, (load.get(d) ?? 0) + 1);
      }
      const orders = s.orders.map((o) => (assignments.has(o.id) ? { ...o, driverId: assignments.get(o.id) } : o));
      // Ordre de passage : par créneau puis zone
      const withStops = orders.map((o) => o);
      for (const d of s.drivers) {
        const mine = withStops
          .filter((o) => o.driverId === d.id && ['ready', 'delivering'].includes(o.status))
          .sort((a, b) => a.slot.start - b.slot.start || a.zoneName.localeCompare(b.zoneName));
        mine.forEach((o, i) => {
          const idx = withStops.findIndex((x) => x.id === o.id);
          withStops[idx] = { ...withStops[idx], stopIndex: i + 1 };
        });
      }
      return { ...s, orders: withStops };
    });

  const toggleDriver = (id: string) =>
    update((s) => ({ ...s, drivers: s.drivers.map((d) => (d.id === id ? { ...d, available: !d.available } : d)) }));

  const setTeamRole = (teamRole: TeamRole | null) => update((s) => ({ ...s, teamRole }));
  const setCurrentDriver = (currentDriverId: string) => update((s) => ({ ...s, currentDriverId }));

  const resetDemo = () => {
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    setState((s) => ({ ...initialState, user: s.user, addresses: s.addresses }));
  };

  return {
    ...state,
    hydrated,
    productById,
    availability,
    cartDetailed,
    cartCount,
    subtotal,
    deliveryFee,
    discount,
    total,
    cartUnavailable,
    myOrders,
    markNotificationsRead,
    login,
    logout,
    updateProfile,
    deleteAccount,
    saveAddress,
    removeAddress,
    setDefaultAddress,
    addToCart,
    setCartQty,
    removeFromCart,
    clearCart,
    placeOrder,
    setOrderStatus,
    confirmPayment,
    changePaymentMethod,
    reorder,
    updateProduct,
    adjustStock,
    addProduct,
    assignDriver,
    autoAssign,
    toggleDriver,
    setTeamRole,
    setCurrentDriver,
    resetDemo,
  };
}

type AppStore = ReturnType<typeof useAppState>;
const Ctx = createContext<AppStore | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const store = useAppState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return v;
}
