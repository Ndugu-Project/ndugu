# Back-end Ndugu (Supabase)

Tout le back-end est dans ce dossier, versionné avec l'app.

| Fichier | Contenu |
| --- | --- |
| `migrations/…001_schema.sql` | Tables : comptes, catalogue, stock, commandes, paiements, livraison, notifications, journal |
| `migrations/…002_access.sql` | Règles d'accès par rôle (client, admin, préparateur, stock, livreur) |
| `migrations/…003_business_logic.sql` | Fonctions métier appelées par les apps + déclencheurs |
| `migrations/…004_platform.sql` | Temps réel, bucket photos produits, tâches planifiées |
| `migrations/…005_default_settings.sql` | Réglages par défaut (points « à décider ») |
| `migrations/…006_api_grants.sql` | Droits de l'API (les nouveaux projets n'en donnent plus par défaut) |
| `seed.sql` | Données de **test** : zones, catégories, fournisseurs, 26 produits, pack, créneaux |
| `tests/validate.mjs` | Vérification complète sans Docker : `npm run db:test` |

## Mise en place du projet de test (plan Free)

1. **Créer le projet** sur [supabase.com](https://supabase.com) → *New project*.
   Nom `ndugu-test`, région européenne, mot de passe de base de données à conserver.
2. **Se connecter avec la CLI** (ouvre le navigateur) :
   ```
   npx supabase login
   ```
3. **Lier le dossier au projet** (l'identifiant du projet est dans l'URL du tableau de bord,
   `supabase.com/dashboard/project/<identifiant>`) ; le mot de passe de la base est demandé :
   ```
   npx supabase link --project-ref <identifiant>
   ```
4. **Envoyer le schéma et les données de test** :
   ```
   npx supabase db push --include-seed
   ```
5. **Connexion par téléphone** : déclarée dans `config.jsonc` (section `auth.sms`), envoyée avec
   ```
   npx supabase config diff     # vérifier : seule la partie téléphone doit changer
   npx supabase config push
   ```
   Numéros de test (aucun SMS envoyé, code `123456`) : `+221 77 111 22 33`, `+221 77 123 45 67`.
   Pour ajouter un numéro de test : l'ajouter dans `test_otp`, puis `config push`.
   **Vrais SMS** : il faut un fournisseur (Twilio, Vonage, MessageBird…) ; renseigner ses
   identifiants dans `config.jsonc` (le jeton secret via une variable d'environnement, jamais en clair).
6. **Comptes équipe** : *Authentication → Users → Add user* (e-mail + mot de passe), puis dans
   *SQL Editor* :
   ```sql
   select public.make_staff('admin@exemple.sn', 'Prénom Nom', 'admin');
   -- rôles : admin, preparateur, stock, livreur
   ```
7. **Clés pour les apps** : *Project Settings → API* : copier l'URL du projet et la clé
   publique (anon / publishable) dans un fichier `.env.local` (non versionné) :
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<identifiant>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<clé publique>
   ```
   La clé `service_role` ne doit **jamais** aller dans une app.

## Fonctions appelées par les apps

**Client** : `register_customer`, `available_slots`, `place_order`, `cancel_my_order`,
`demo_confirm_payment` (test uniquement), `mark_notifications_read`, `delete_my_account`.
Lecture : vue `catalog` (avec la disponibilité calculée), `orders`, `order_items`,
`order_status_history`, `notifications_feed`, `addresses` (écriture directe autorisée).

**Équipe** : `set_order_status` (transitions selon le rôle), `adjust_stock`, `assign_driver`,
`auto_assign_routes`, `set_customer_blocked`, `set_my_availability`, `admin_stats`.
Produits, fournisseurs, réglages : écriture directe selon le rôle (le stock passe obligatoirement
par `adjust_stock`, les prix sont historisés automatiquement).

**Serveur uniquement (clé service)** : `confirm_payment` (webhooks Wave / Orange Money,
idempotent), `expire_unpaid_orders` et `generate_delivery_slots` (planifiées), `make_staff`.

Les erreurs métier sont renvoyées sous forme de codes : `SLOT_FULL`, `ZONE_NOT_SERVED`,
`PRODUCT_UNAVAILABLE` (détail = noms des produits), `CANCEL_NOT_ALLOWED`, `TRANSITION_NOT_ALLOWED`…

## Avant la production

- Réglage `demo_payments` à `false` (le seed de test le met à `true`).
- Ne pas charger `seed.sql` : saisir la vraie liste des produits, zones et fournisseurs.
- Edge Functions à écrire quand les comptes marchands existeront : `payment-init`,
  `webhook-wave`, `webhook-orange-money`, `send-sms`, `send-push`, suppression du compte Auth.
- Passer au plan Pro (sauvegardes quotidiennes, pas de mise en pause).
