-- =====================================================================
-- Réglages par défaut. Ce sont les points [À DÉCIDER] du cahier des charges :
-- l'administratrice pourra les modifier (table settings).
-- =====================================================================
insert into public.settings (key, value, label) values
  ('delivery_fee',                '1000',  'Frais de livraison (forfait, F CFA)'),
  ('min_order_amount',            '0',     'Montant minimum de commande (F CFA)'),
  ('low_stock_threshold',         '5',     'Seuil d''alerte de stock'),
  ('client_cancellable_statuses', '["pending_payment", "paid", "preparing"]', 'Statuts où le client peut encore annuler'),
  ('payment_timeout_minutes',     '30',    'Délai avant annulation d''une commande non payée (minutes)'),
  ('order_lead_minutes',          '60',    'Délai minimal entre la commande et le début du créneau (minutes)'),
  ('slot_first_hour',             '9',     'Premier créneau (heure)'),
  ('slot_last_hour',              '20',    'Fin du dernier créneau (heure)'),
  ('slot_capacity',               '10',    'Nombre maximal de commandes par créneau'),
  ('demo_payments',               'false', 'Paiements simulés (environnement de test uniquement)')
on conflict (key) do nothing;
