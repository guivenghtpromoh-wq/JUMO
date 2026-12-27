# Intégration Google AdSense

## État de l'intégration

Le composant publicitaire est prêt, mais reste volontairement invisible tant que les identifiants AdSense ne sont pas configurés. Aucun identifiant fictif n'est embarqué dans le site et aucun emplacement publicitaire ne s'affiche dans l'espace d'administration.

## Configuration Cloudflare Pages

Ajouter les variables d'environnement de build suivantes au projet Pages `jumo-vitrine` :

- `VITE_ADSENSE_CLIENT_ID` : identifiant éditeur fourni par AdSense, au format `ca-pub-XXXXXXXXXXXXXXXX`.
- `VITE_ADSENSE_FOOTER_SLOT` : identifiant numérique de l'unité publicitaire responsive créée dans AdSense.

Les variables doivent être définies pour l'environnement Production puis déclencher un nouveau déploiement. Elles sont publiques par nature : ne jamais y placer de clé secrète.

## Activation AdSense

1. Créer ou ouvrir le compte sur https://www.google.com/adsense/.
2. Renseigner les informations réelles du titulaire et le pays de paiement exact.
3. Ajouter `jumo-vitrine.pages.dev` dans Sites et suivre la procédure de validation de propriété indiquée par Google.
4. Copier l'identifiant éditeur dans `VITE_ADSENSE_CLIENT_ID`.
5. Créer une unité responsive, puis placer son identifiant dans `VITE_ADSENSE_FOOTER_SLOT`.
6. Créer le fichier public `ads.txt` avec la ligne exacte fournie dans le compte AdSense. Ne pas inventer le code éditeur ni le champ de relation.
7. Demander l'examen du site dans AdSense. Les annonces ne seront servies qu'après approbation.

## Paiements depuis Haïti

La documentation Google consultée indique que Haïti est éligible à l'inscription AdSense. Pour un compte de paiement AdSense basé en Haïti, le virement bancaire international est indiqué comme disponible ; le chèque et l'EFT ne le sont pas. Le titulaire doit confirmer dans son compte les coordonnées et conditions bancaires applicables avant de compter sur un versement.

## Confidentialité et consentement

La politique de confidentialité et la politique des cookies du site signalent l'utilisation possible de cookies et technologies publicitaires Google. Si le trafic ou le ciblage couvre l'Espace économique européen, le Royaume-Uni ou la Suisse, configurer une CMP certifiée Google conforme aux exigences applicables avant d'y diffuser des annonces. Cette intégration ne constitue pas à elle seule un système de gestion du consentement.

## Emplacement

Une seule unité responsive est prévue sous le contenu public et avant le pied de page. Elle n'est pas intégrée à l'administration et ne masque pas le catalogue. Les annonces sont absentes tant que les deux variables de configuration ne sont pas renseignées.
