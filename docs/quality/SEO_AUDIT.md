# Audit SEO — JUMO

Date: 27 décembre 2026  
Repository: `guivenghtpromoh-wq/JUMO`  
Production domain: `https://jumo-vitrine.pages.dev`

## Résumé

Le socle SEO technique existe déjà : titre et description globaux, canonical, Open Graph, Twitter cards, données structurées Organization, favicon, HTTPS, robots.txt et sitemap XML. Les pages publiques définissent aussi leurs propres titres et descriptions avec le hook `useSeo`. Les fiches produit injectent un JSON-LD `Product` après le chargement des données.

## Corrections apportées dans cette branche

- Métadonnées de projet corrigées : la description ne présente plus JUMO comme une boutique limitée aux protéines ou comme un système de commandes/paiement.
- Page « À propos » corrigée pour décrire les catégories réelles : nutrition sportive, accessoires, vêtements, chaussures et équipements.
- Le hook SEO accepte maintenant une directive robots par page.
- La recherche interne est définie en `noindex, follow` et retirée du sitemap : les résultats de recherche internes ne sont pas des pages de destination stables.
- Les routes d'information inconnues sont définies en `noindex, follow` et ne réutilisent plus une URL canonique de page inexistante.
- Le sitemap conserve les pages publiques éditoriales et le catalogue.

## Points déjà présents et vérifiés dans le dépôt

- `public/robots.txt` autorise l'exploration publique, exclut `/admin`, `/compte`, `/checkout` et `/api/`, et déclare le sitemap.
- `public/sitemap.xml` est un XML Sitemap valide dans sa structure et pointe vers le domaine de production.
- `index.html` contient la balise de vérification Google Search Console, une description, un canonical, les métadonnées Open Graph/Twitter et un JSON-LD Organization.
- Les pages d'accueil, catalogue, recherche, informations et produit possèdent des titres/descriptions dédiés.
- La fiche produit produit un JSON-LD Product avec prix HTG, disponibilité, nom et description lorsque les données sont chargées.

## Limites importantes — non résolues dans cette livraison

1. **Rendu SEO côté serveur / pré-rendu :** l'application est une SPA React/Vite. Les titres, descriptions de routes et données structurées des fiches produits sont injectés après le chargement JavaScript. Les moteurs peuvent rendre JavaScript, mais le HTML initial ne contient pas le contenu complet de chaque route. Un pré-rendu ou un rendu serveur est la prochaine amélioration majeure.
2. **Sitemap des fiches produits :** le sitemap statique ne contient pas les URLs des produits publiés. Comme les produits sont chargés depuis Supabase à l'exécution, il faut un générateur de sitemap dynamique ou une étape de génération sécurisée qui lit uniquement les produits publiés. Ne pas inclure les brouillons ou produits privés.
3. **Domaine :** les canonicals et le sitemap utilisent actuellement `jumo-vitrine.pages.dev`. Si un domaine personnalisé devient le domaine officiel, toutes les URLs canoniques, Open Graph, le sitemap et la propriété Search Console devront être alignés.
4. **Contenu et mots-clés :** l'optimisation des textes doit se baser sur les produits réellement disponibles, les catégories et les recherches observées dans Search Console. Éviter les répétitions artificielles de mots-clés et les promesses commerciales non vérifiées.
5. **Performance réelle :** aucune mesure Lighthouse/PageSpeed ou Core Web Vitals n'est incluse dans cet audit du dépôt. Les scores de vitesse ne doivent pas être supposés.
6. **Indexation Google :** la vérification de propriété et la soumission du sitemap ne garantissent pas l'indexation. Contrôler les rapports Pages et Sitemaps dans Search Console après déploiement.

## Contrôles à effectuer après fusion et déploiement

- Ouvrir `/robots.txt` et `/sitemap.xml` sur le domaine public et vérifier le code HTTP 200.
- Dans Search Console, vérifier que le sitemap est lu sans erreur.
- Inspecter l'URL d'accueil, du catalogue et d'une fiche produit réelle avec l'outil d'inspection d'URL.
- Vérifier que les pages de recherche ont `noindex, follow`.
- Lancer Lighthouse mobile et contrôler LCP, INP, CLS, poids des images et erreurs console.
- Ajouter les fiches produits publiées au sitemap via une solution dynamique avant de considérer la couverture sitemap complète.

## Conclusion

Cette branche corrige les incohérences de métadonnées et les directives d'indexation des pages utilitaires. Elle ne prétend pas garantir l'indexation ni résoudre le rendu SEO des fiches produits. Le pré-rendu et le sitemap dynamique des produits restent les deux chantiers techniques prioritaires.
