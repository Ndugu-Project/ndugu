# Ndugu — MVP front-end (Expo / React Native)

Application de vente et de livraison de légumes et produits locaux au Sénégal, d'après le
cahier des charges fonctionnel v1.0 (19 novembre 2026).

> **Front-end uniquement.** Aucune API : les données sont fictives (`src/data/mock.ts`) et
> l'état est conservé sur l'appareil (AsyncStorage). Le store `src/store/AppStore.tsx` joue le
> rôle de la « base unique » : une action côté back-office est visible tout de suite côté client.

## Lancer

```bash
npm install
npx expo start          # puis « a » (Android), « i » (iOS) ou « w » (web)
```

Comptes de démo : n'importe quel numéro sénégalais valide (ex. `77 123 45 67`), code SMS **1234**.
Le numéro `77 111 22 33` retrouve un compte qui a déjà un historique.

## Ce qui est couvert

**Application client** (`src/app/(auth)`, `(tabs)`, `product`, `checkout`, `payment`, `order`, `address`)
- Inscription / connexion par téléphone + code SMS (renvoi après 30 s)
- Accueil : recherche, adresse active, bannière pack, catégories, produits à la une
- Catalogue : catégories, recherche, tri nom / prix, filtre disponibles, 4 états de disponibilité
- Fiche produit (prix / unité, origine producteur, contenu du pack thiéboudiène)
- Panier conservé, quantités, frais de livraison forfaitaires, total, articles indisponibles
- Validation en 3 étapes : adresse (avec repère, zones desservies), créneau (complets masqués), paiement Wave / Orange Money
- Paiement simulé (succès / échec, changement de moyen), confirmation automatique simulée
- Suivi par statuts, annulation jusqu'à « En préparation », contact service client, recommander
- Profil, adresses multiples (une par défaut), notifications, suppression de compte

**Espace équipe** (`src/app/team`, rôle choisi en démo)
- Administratrice : tableau de bord (CA du jour, panier moyen, alertes stock)
- Commandes : filtres statut / zone, changement de statut, bon de préparation, problème, annulation
- Produits & stocks : prix, prix d'achat / marge, entrées de stock, rupture, masquer, archiver, mouvements
- Livraisons : affectation simple (zone puis créneau), disponibilité livreurs, réaffectation
- Écran livreur : arrêts ordonnés, itinéraire, appel, départ, livrée, problème
- Fournisseurs, clients, paiements & chiffre d'affaires (jour / 7 j / 30 j, export CSV)

## Points [À DÉCIDER] du cahier des charges, codés avec une valeur par défaut

| Sujet | Valeur actuelle | Où changer |
| --- | --- | --- |
| Frais de livraison (forfait) | 1 000 F | `DELIVERY_FEE` dans `src/data/mock.ts` |
| Montant minimum | aucun | `MIN_ORDER_AMOUNT` |
| Seuil d'alerte stock | 5 | `LOW_STOCK_THRESHOLD` |
| Créneaux | 1 h, 9 h–20 h, délai mini 1 h | `buildSlots()` |
| Zones desservies | Dakar centre / ouest | `zones` |
| Annulation client | jusqu'à « En préparation » | `CLIENT_CANCELLABLE` dans `src/utils/format.ts` |
| Prix du pack | prix fixe 6 000 F | produit `pack-thieb` |

## Brancher l'API ensuite

Remplacer les fonctions du store (`placeOrder`, `confirmPayment`, `setOrderStatus`, `adjustStock`,
`autoAssign`…) par des appels HTTP ; les écrans n'ont pas besoin de changer.
Les photos produit sont aujourd'hui des emojis sur fond coloré, à remplacer par de vraies photos.

## Back-end

Le back-end Supabase (schéma, règles d’accès, fonctions métier, données de test) est dans [`supabase/`](supabase/README.md). Vérification sans Docker : `npm run db:test`.

## Version de test en ligne (GitHub Pages)

La version web est publiée sur GitHub Pages, sous `https://<compte>.github.io/ndugu/`.

```
npm run deploy
```

Cette commande construit l'app web (`dist/`) avec l'URL et la clé publique Supabase de `.env.local`,
puis la publie sur la branche `gh-pages`. Le chemin `/ndugu` est fixé dans `app.json`
(`experiments.baseUrl`) : il doit correspondre au nom du dépôt GitHub.

Connexion pour les testeurs : numéros de test `77 111 22 33` ou `77 123 45 67`, code `123456`
(tant qu'aucun fournisseur SMS n'est branché). Le catalogue, le panier et les commandes restent des
données de démo enregistrées dans le navigateur de chaque testeur.
