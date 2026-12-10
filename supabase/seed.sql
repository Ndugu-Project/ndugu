-- Données initiales de TEST (générées depuis src/data/mock.ts).
-- Listes exactes des produits, catégories, zones et fournisseurs : [À DÉCIDER].
-- Charger avec : npx supabase db push --include-seed

-- Paiements simulés activés pour l'environnement de test
update public.settings set value = 'true' where key = 'demo_payments';

insert into public.zones (id, name, served, sort) values
  ('plateau', 'Plateau', true, 0),
  ('medina', 'Médina', true, 1),
  ('fann', 'Fann / Point E', true, 2),
  ('mermoz', 'Mermoz / Sacré-Cœur', true, 3),
  ('ouakam', 'Ouakam', true, 4),
  ('liberte', 'Liberté / Sicap', true, 5),
  ('almadies', 'Almadies / Ngor', true, 6),
  ('grand-yoff', 'Grand Yoff', true, 7),
  ('parcelles', 'Parcelles Assainies', false, 8),
  ('pikine', 'Pikine', false, 9),
  ('rufisque', 'Rufisque', false, 10)
on conflict (id) do nothing;

insert into public.categories (id, name, emoji, grp, sort) values
  ('feuilles', 'Légumes feuilles', '🥬', 'legumes', 0),
  ('racines', 'Racines & tubercules', '🥕', 'legumes', 1),
  ('fruits-legumes', 'Fruits-légumes', '🍅', 'legumes', 2),
  ('condiments', 'Condiments', '🧄', 'legumes', 3),
  ('locaux', 'Produits locaux', '🐟', 'locaux', 4),
  ('packs', 'Packs recettes', '🍲', 'packs', 5)
on conflict (id) do nothing;

insert into public.suppliers (id, name, contact, phone, location) values
  ('00000000-0000-4000-8000-000000000001', 'GIE Maraîchers des Niayes', 'Awa Diop', '77 123 45 67', 'Niayes'),
  ('00000000-0000-4000-8000-000000000002', 'Coopérative de Thiès', 'Moussa Fall', '76 234 56 78', 'Thiès'),
  ('00000000-0000-4000-8000-000000000003', 'Femmes transformatrices de Joal', 'Fatou Sarr', '78 345 67 89', 'Joal-Fadiouth'),
  ('00000000-0000-4000-8000-000000000004', 'Ferme Peul de Kolda', 'Amadou Ba', '70 456 78 90', 'Kolda')
on conflict (id) do nothing;

insert into public.products (id, category_id, supplier_id, name, description, origin, emoji, tint, unit, price, stock, is_pack, hidden, archived, featured) values
  ('chou', 'feuilles', '00000000-0000-4000-8000-000000000001', 'Chou pommé', 'Chou bien ferme, idéal pour le thiéboudiène et les salades.', 'GIE Maraîchers des Niayes', '🥬', '#E6F4E1', 'pièce', 500, 40, false, false, false, true),
  ('salade', 'feuilles', '00000000-0000-4000-8000-000000000001', 'Laitue', 'Laitue fraîche cueillie le matin.', 'GIE Maraîchers des Niayes', '🥗', '#EAF6E3', 'pièce', 300, 25, false, false, false, false),
  ('persil', 'feuilles', '00000000-0000-4000-8000-000000000001', 'Persil', 'Persil frais en botte.', 'GIE Maraîchers des Niayes', '🌿', '#E3F2DF', 'botte', 200, 60, false, false, false, false),
  ('bissap-feuilles', 'feuilles', '00000000-0000-4000-8000-000000000002', 'Feuilles de bissap', 'Feuilles d’oseille pour le thiébou diaga ou le sauce.', 'Coopérative de Thiès', '🍃', '#E8F1E0', 'botte', 250, 3, false, false, false, false),
  ('carotte', 'racines', '00000000-0000-4000-8000-000000000001', 'Carotte', 'Carottes croquantes des Niayes.', 'GIE Maraîchers des Niayes', '🥕', '#FDEBD8', 'kg', 800, 30, false, false, false, true),
  ('manioc', 'racines', '00000000-0000-4000-8000-000000000002', 'Manioc', 'Manioc frais, à cuire dans le riz ou en friture.', 'Coopérative de Thiès', '🍠', '#F4E9DC', 'kg', 600, 22, false, false, false, false),
  ('patate', 'racines', '00000000-0000-4000-8000-000000000002', 'Patate douce', 'Patate douce sucrée.', 'Coopérative de Thiès', '🍠', '#F6E4E0', 'kg', 700, 18, false, false, false, false),
  ('navet', 'racines', '00000000-0000-4000-8000-000000000001', 'Navet', 'Navet blanc, incontournable du thiéboudiène.', 'GIE Maraîchers des Niayes', '🥔', '#EFEDF6', 'kg', 700, 15, false, false, false, false),
  ('pomme-de-terre', 'racines', '00000000-0000-4000-8000-000000000001', 'Pomme de terre', 'Pomme de terre locale.', 'GIE Maraîchers des Niayes', '🥔', '#F5EEDC', 'kg', 600, 0, false, false, false, false),
  ('tomate', 'fruits-legumes', '00000000-0000-4000-8000-000000000001', 'Tomate', 'Tomates mûres à point.', 'GIE Maraîchers des Niayes', '🍅', '#FBE3DF', 'kg', 1000, 35, false, false, false, true),
  ('aubergine', 'fruits-legumes', '00000000-0000-4000-8000-000000000002', 'Aubergine', 'Aubergine violette.', 'Coopérative de Thiès', '🍆', '#EFE4F3', 'kg', 600, 20, false, false, false, false),
  ('diakhatou', 'fruits-legumes', '00000000-0000-4000-8000-000000000002', 'Diakhatou', 'Aubergine amère locale, pour le thiéboudiène.', 'Coopérative de Thiès', '🟢', '#E7F2DD', 'kg', 700, 4, false, false, false, false),
  ('gombo', 'fruits-legumes', '00000000-0000-4000-8000-000000000002', 'Gombo', 'Gombo tendre pour soupou kandja.', 'Coopérative de Thiès', '🫑', '#E3F1DE', 'kg', 900, 12, false, false, false, false),
  ('poivron', 'fruits-legumes', '00000000-0000-4000-8000-000000000001', 'Poivron', 'Poivron vert.', 'GIE Maraîchers des Niayes', '🫑', '#E4F3E2', 'kg', 1200, 10, false, false, false, false),
  ('courge', 'fruits-legumes', '00000000-0000-4000-8000-000000000002', 'Courge (potiron)', 'Potiron à chair orange.', 'Coopérative de Thiès', '🎃', '#FDE9D3', 'kg', 500, 14, false, false, false, false),
  ('oignon', 'condiments', '00000000-0000-4000-8000-000000000001', 'Oignon', 'Oignon local, bien sec.', 'GIE Maraîchers des Niayes', '🧅', '#F6E8E3', 'kg', 700, 50, false, false, false, true),
  ('ail', 'condiments', '00000000-0000-4000-8000-000000000001', 'Ail', 'Têtes d’ail en tas.', 'GIE Maraîchers des Niayes', '🧄', '#F3F1EA', 'tas', 300, 40, false, false, false, false),
  ('piment', 'condiments', '00000000-0000-4000-8000-000000000001', 'Piment', 'Piment frais en tas.', 'GIE Maraîchers des Niayes', '🌶️', '#FBE1DD', 'tas', 200, 45, false, false, false, false),
  ('citron', 'condiments', '00000000-0000-4000-8000-000000000002', 'Citron vert', 'Citron vert juteux.', 'Coopérative de Thiès', '🍋', '#EEF5D9', 'kg', 500, 16, false, false, false, false),
  ('guetj', 'locaux', '00000000-0000-4000-8000-000000000003', 'Guedj', 'Poisson séché et fermenté, pour relever le riz et les sauces.', 'Femmes transformatrices de Joal', '🐟', '#E9EEF2', 'sachet', 1500, 20, false, false, false, true),
  ('yet', 'locaux', '00000000-0000-4000-8000-000000000003', 'Yet', 'Cymbium fermenté et séché, goût puissant.', 'Femmes transformatrices de Joal', '🐚', '#F1ECE6', 'sachet', 1000, 18, false, false, false, false),
  ('yap', 'locaux', '00000000-0000-4000-8000-000000000004', 'Yap (viande séchée)', 'Viande séchée traditionnelle.', 'Ferme Peul de Kolda', '🥩', '#F6E3E0', 'sachet', 2500, 8, false, false, false, false),
  ('beurre', 'locaux', '00000000-0000-4000-8000-000000000004', 'Beurre de karité / diwu nior', 'Beurre local artisanal.', 'Ferme Peul de Kolda', '🧈', '#FBF3D9', 'pot', 2000, 12, false, false, false, false),
  ('tamarin', 'locaux', '00000000-0000-4000-8000-000000000002', 'Tamarin (dakhar)', 'Pulpe de tamarin pour sauces et jus.', 'Coopérative de Thiès', '🟤', '#F1E7DC', 'sachet', 500, 0, false, false, false, false),
  ('huile-palme', 'locaux', '00000000-0000-4000-8000-000000000004', 'Huile de palme', 'Huile de palme rouge de Casamance.', 'Ferme Peul de Kolda', '🫙', '#FCE6D4', 'litre', 1800, 10, false, true, false, false),
  ('pack-thieb', 'packs', '00000000-0000-4000-8000-000000000001', 'Pack thiéboudiène', 'Tous les légumes et condiments pour un thiéboudiène familial (6 à 8 personnes). Le poisson et le riz ne sont pas inclus.', 'Composé par Ndugu', '🍲', '#FDEBD8', 'pack', 6000, 10, true, false, false, true)
on conflict (id) do nothing;

insert into public.product_costs (product_id, purchase_price) values
  ('chou', 300),
  ('salade', 150),
  ('persil', 100),
  ('bissap-feuilles', 120),
  ('carotte', 500),
  ('manioc', 350),
  ('patate', 400),
  ('navet', 400),
  ('pomme-de-terre', 380),
  ('tomate', 650),
  ('aubergine', 350),
  ('diakhatou', 400),
  ('gombo', 550),
  ('poivron', 800),
  ('courge', 300),
  ('oignon', 450),
  ('ail', 150),
  ('piment', 100),
  ('citron', 300),
  ('guetj', 900),
  ('yet', 600),
  ('yap', 1700),
  ('beurre', 1300),
  ('tamarin', 250),
  ('huile-palme', 1200),
  ('pack-thieb', 3800)
on conflict (product_id) do nothing;

insert into public.pack_items (pack_id, product_id, quantity) values
  ('pack-thieb', 'chou', 1),
  ('pack-thieb', 'carotte', 1),
  ('pack-thieb', 'manioc', 1),
  ('pack-thieb', 'navet', 0.5),
  ('pack-thieb', 'aubergine', 0.5),
  ('pack-thieb', 'diakhatou', 0.5),
  ('pack-thieb', 'courge', 0.5),
  ('pack-thieb', 'oignon', 1),
  ('pack-thieb', 'piment', 1),
  ('pack-thieb', 'persil', 1),
  ('pack-thieb', 'ail', 1),
  ('pack-thieb', 'guetj', 1),
  ('pack-thieb', 'yet', 1)
on conflict do nothing;

-- Créneaux des 7 prochains jours
select public.generate_delivery_slots(7);
