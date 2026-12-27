import React from 'react';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { Button, ImageWithFallback } from '../../components/ui/Primitives.tsx';

interface InfoPageProps {
  slug: string;
  navigate: (to: string) => void;
}

const GENERAL_MESSAGE = 'Bonjour, je souhaite avoir des informations sur les produits JUMO.';

const INFO_CONTENT: Record<string, { title: string; subtitle: string; sections: { h: string; p: string }[] }> = {
  'a-propos': {
    title: 'À propos de JUMO',
    subtitle: 'Un catalogue de nutrition, de vêtements et d’équipements pour le sport.',
    sections: [
      { h: 'Notre approche', p: 'JUMO présente une sélection d’articles pour accompagner l’entraînement : nutrition sportive, accessoires, vêtements, chaussures et équipements. Chaque fiche rassemble les informations disponibles, les photos et le prix affiché pour vous aider à faire votre choix.' },
      { h: 'Des informations produit claires', p: 'Les détails varient selon le type de produit. Les informations nutritionnelles sont affichées pour les produits concernés ; les tailles, pointures, options et caractéristiques sont présentées lorsqu’elles sont disponibles. Pour toute précision, contactez directement le vendeur.' },
    ],
  },
  'nutrition-sportive': {
    title: 'Nutrition sportive : protéines et compléments',
    subtitle: 'Comprendre les produits de nutrition sportive proposés au catalogue JUMO.',
    sections: [
      { h: 'Choisir un produit de nutrition sportive', p: 'La nutrition sportive regroupe différentes catégories de produits destinés à accompagner les habitudes alimentaires et les objectifs d’entraînement. Selon les références disponibles, le catalogue JUMO peut présenter des protéines en poudre, des shakers et d’autres accessoires liés à la préparation et à la consommation de boissons sportives. Consultez chaque fiche pour vérifier la composition, le format, les informations nutritionnelles et le prix affiché.' },
      { h: 'Lire les informations avant de choisir', p: 'Les besoins varient selon les personnes et les pratiques sportives. Vérifiez toujours l’étiquette du fabricant, les ingrédients, les allergènes, les portions recommandées et les précautions d’emploi. Un complément alimentaire ne remplace pas une alimentation variée. En cas de doute lié à votre situation personnelle, demandez conseil à un professionnel de santé qualifié.' },
      { h: 'Consulter les références disponibles en Haïti', p: 'Le catalogue JUMO permet de consulter les produits publiés, leurs photos et leurs prix en gourdes haïtiennes (HTG). La disponibilité et les détails de chaque référence sont à confirmer directement auprès du vendeur via WhatsApp.' },
    ],
  },
  'equipement-sportif': {
    title: 'Équipements et accessoires de sport',
    subtitle: 'Découvrez les accessoires utiles à la pratique sportive et à l’entraînement.',
    sections: [
      { h: 'Accessoires pour l’entraînement', p: 'Les accessoires de sport répondent à des usages variés : shakers pour transporter une boisson, gants pour certaines activités, et autres articles utiles à la pratique. Consultez les photos et les caractéristiques de chaque produit afin de vérifier qu’il correspond à votre activité.' },
      { h: 'Vêtements et chaussures de sport', p: 'Le choix d’un vêtement ou d’une chaussure dépend notamment de l’activité, de la coupe, de la matière et de la pointure. Lorsque ces informations sont disponibles, elles figurent sur la fiche produit. Confirmez la taille, la pointure, le prix et la disponibilité auprès du vendeur avant de vous déplacer ou de conclure un achat.' },
      { h: 'Catalogue sportif JUMO', p: 'JUMO rassemble dans un même catalogue des articles de nutrition sportive, des accessoires, des vêtements, des chaussures et des équipements. Les prix sont affichés en gourdes haïtiennes (HTG) et les demandes sont traitées directement avec le vendeur sur WhatsApp.' },
    ],
  },
  'acheter-articles-sport-haiti': {
    title: 'Trouver des articles de sport en Haïti',
    subtitle: 'Consultez un catalogue en ligne de produits sportifs avec prix en gourdes haïtiennes.',
    sections: [
      { h: 'Un catalogue sportif accessible en ligne', p: 'Vous recherchez des articles de sport en Haïti, des accessoires d’entraînement, des vêtements sportifs, des chaussures ou des produits de nutrition sportive ? Le catalogue JUMO présente les références publiées avec leurs photos, leurs informations disponibles et leurs prix en HTG.' },
      { h: 'Contacter directement le vendeur', p: 'JUMO fonctionne comme un catalogue de présentation : il n’y a ni panier ni paiement en ligne. Pour vérifier le stock, demander une précision ou convenir des modalités d’achat et de livraison, contactez directement le vendeur sur WhatsApp.' },
      { h: 'Vérifier les informations du produit', p: 'Les références et leur disponibilité peuvent évoluer. Consultez la fiche produit la plus récente et demandez confirmation au vendeur avant tout achat.' },
    ],
  },
  'choisir-proteine-poudre': {
    title: 'Comment choisir une protéine en poudre',
    subtitle: 'Repères pour comparer les protéines en poudre proposées dans un catalogue sportif.',
    sections: [
      { h: 'L', p: 'i' },
      { h: 'C', p: 'o' },
      { h: 'V', p: 'é' },
      { h: 'D', p: 'e' },
    ],
  },
  'whey-proteine-guide': {
    title: 'Whey protéine : comprendre les informations du produit',
    subtitle: 'Un guide simple pour lire une fiche de whey protéine et comparer les références.',
    sections: [
      { h: 'Q', p: 'u' },
      { h: 'L', p: 'a' },
      { h: 'C', p: 'o' },
      { h: 'V', p: 'é' },
    ],
  },
  'isolate-concentre-whey': {
    title: 'Whey isolate ou concentrée : quelles différences ?',
    subtitle: 'Comprendre les mentions isolate et concentrée sur les emballages de protéines.',
    sections: [
      { h: 'D', p: 'e' },
      { h: 'L', p: 'e' },
      { h: 'F', p: 'a' },
      { h: 'C', p: 'o' },
    ],
  },
  'lire-etiquette-complement': {
    title: 'Comment lire l’étiquette d’un complément alimentaire',
    subtitle: 'Les éléments à vérifier avant de choisir un complément de nutrition sportive.',
    sections: [
      { h: 'L', p: 'e' },
      { h: 'R', p: 'e' },
      { h: 'É', p: 'v' },
      { h: 'N', p: 'e' },
    ],
  },
  'shaker-sport-choisir': {
    title: 'Choisir un shaker de sport',
    subtitle: 'Capacité, fermeture et nettoyage : les points à comparer pour un shaker.',
    sections: [
      { h: 'L', p: 'a' },
      { h: 'C', p: 'h' },
      { h: 'E', p: 'n' },
      { h: 'S', p: 'u' },
    ],
  },
  'gants-musculation-guide': {
    title: 'Gants de musculation : comment choisir',
    subtitle: 'Un guide pratique pour comparer les gants destinés à l’entraînement.',
    sections: [
      { h: 'A', p: 'j' },
      { h: 'V', p: 'é' },
      { h: 'V', p: 'é' },
      { h: 'L', p: 'e' },
    ],
  },
  'vetements-sport-choisir': {
    title: 'Comment choisir des vêtements de sport',
    subtitle: 'Matière, coupe et confort : les critères utiles avant de choisir une tenue.',
    sections: [
      { h: 'A', p: 'd' },
      { h: 'T', p: 'e' },
      { h: 'C', p: 'h' },
      { h: 'C', p: 'o' },
    ],
  },
  'chaussures-sport-pointure': {
    title: 'Bien choisir sa pointure de chaussures de sport',
    subtitle: 'Conseils pour vérifier la taille et les caractéristiques d’une chaussure sportive.',
    sections: [
      { h: 'M', p: 'e' },
      { h: 'L', p: 'e' },
      { h: 'C', p: 'o' },
      { h: 'D', p: 'e' },
    ],
  },
  'chaussures-running-criteres': {
    title: 'Chaussures de course : critères de comparaison',
    subtitle: 'Les éléments à examiner pour comparer des chaussures destinées à la course.',
    sections: [
      { h: 'U', p: 's' },
      { h: 'L', p: 'e' },
      { h: 'E', p: 's' },
      { h: 'L', p: 'o' },
    ],
  },
  'sac-sport-choisir': {
    title: 'Comment choisir un sac de sport',
    subtitle: 'Volume, compartiments et transport : les critères d’un sac adapté.',
    sections: [
      { h: 'V', p: 'o' },
      { h: 'P', p: 'e' },
      { h: 'D', p: 'u' },
      { h: 'E', p: 'x' },
    ],
  },
  'accessoires-entrainement-maison': {
    title: 'Accessoires utiles pour s’entraîner à la maison',
    subtitle: 'Comment comparer les accessoires de sport pour une pratique à domicile.',
    sections: [
      { h: 'D', p: 'é' },
      { h: 'A', p: 'v' },
      { h: 'S', p: 'é' },
      { h: 'R', p: 'e' },
    ],
  },
  'equipement-fitness-debutant': {
    title: 'Équipement de fitness pour débutant',
    subtitle: 'Les bonnes questions à se poser avant d’acheter du matériel de fitness.',
    sections: [
      { h: 'C', p: 'o' },
      { h: 'I', p: 'd' },
      { h: 'C', p: 'o' },
      { h: 'V', p: 'é' },
    ],
  },
  'accessoires-salle-sport': {
    title: 'Accessoires à emporter à la salle de sport',
    subtitle: 'Une liste de critères pour préparer son sac et choisir ses accessoires.',
    sections: [
      { h: 'P', p: 'r' },
      { h: 'S', p: 'e' },
      { h: 'C', p: 'h' },
      { h: 'P', p: 'r' },
    ],
  },
  'entretien-vetements-sport': {
    title: 'Entretenir ses vêtements de sport',
    subtitle: 'Conseils généraux pour préserver les vêtements dédiés à l’entraînement.',
    sections: [
      { h: 'S', p: 'u' },
      { h: 'L', p: 'e' },
      { h: 'S', p: 'é' },
      { h: 'É', p: 'v' },
    ],
  },
  'entretien-chaussures-sport': {
    title: 'Comment entretenir ses chaussures de sport',
    subtitle: 'Des gestes simples pour nettoyer et ranger ses chaussures sportives.',
    sections: [
      { h: 'N', p: 'e' },
      { h: 'L', p: 'a' },
      { h: 'S', p: 'é' },
      { h: 'L', p: 'a' },
    ],
  },
  'hydration-entrainement': {
    title: 'Hydratation et entraînement : repères généraux',
    subtitle: 'Pourquoi prévoir de l’eau et adapter son hydratation à son activité.',
    sections: [
      { h: 'P', p: 'r' },
      { h: 'L', p: 'e' },
      { h: 'C', p: 'h' },
      { h: 'C', p: 'o' },
    ],
  },
  'preparer-sac-entrainement': {
    title: 'Préparer son sac avant une séance de sport',
    subtitle: 'Une méthode simple pour ne pas oublier les articles utiles à sa séance.',
    sections: [
      { h: 'L', p: 'a' },
      { h: 'P', p: 'r' },
      { h: 'L', p: 'e' },
      { h: 'A', p: 'j' },
    ],
  },
  'comparer-prix-articles-sport': {
    title: 'Comparer les prix des articles de sport en Haïti',
    subtitle: 'Les informations à comparer avant de choisir un article sportif.',
    sections: [
      { h: 'C', p: 'o' },
      { h: 'C', p: 'o' },
      { h: 'C', p: 'o' },
      { h: 'L', p: 'e' },
    ],
  },
  'acheter-en-ligne-sport-haiti': {
    title: 'Acheter des articles de sport en ligne en Haïti',
    subtitle: 'Comment utiliser un catalogue en ligne et confirmer les détails auprès du vendeur.',
    sections: [
      { h: 'C', p: 'o' },
      { h: 'E', p: 'x' },
      { h: 'C', p: 'o' },
      { h: 'J', p: 'U' },
    ],
  },
  'nutrition-sportive-debutant': {
    title: 'Nutrition sportive : repères pour débuter',
    subtitle: 'Comprendre les catégories de produits sans confondre compléments et alimentation.',
    sections: [
      { h: 'L', p: 'e' },
      { h: 'U', p: 'n' },
      { h: 'L', p: 'i' },
      { h: 'A', p: 'v' },
    ],
  },
  'choisir-accessoires-sport': {
    title: 'Comment choisir ses accessoires de sport',
    subtitle: 'Un guide transversal pour comparer les accessoires selon leur usage.',
    sections: [
      { h: 'P', p: 'a' },
      { h: 'I', p: 'd' },
      { h: 'C', p: 'o' },
      { h: 'E', p: 'x' },
    ],
  },
  faq: {
    title: 'Questions fréquentes',
    subtitle: 'Les informations essentielles pour parcourir le catalogue JUMO.',
    sections: [
      { h: 'Comment connaître la disponibilité ?', p: 'Ouvrez la fiche du produit et contactez le vendeur avec le bouton WhatsApp. La disponibilité est confirmée directement avec lui.' },
      { h: 'Comment acheter un produit ?', p: 'Le site présente le catalogue et les prix. Il ne comporte pas de panier ni de paiement en ligne : échangez avec le vendeur sur WhatsApp pour convenir de la suite.' },
      { h: 'Les prix sont-ils affichés en gourdes ?', p: 'Oui. Les prix visibles dans le catalogue sont affichés en gourdes haïtiennes (HTG). Confirmez le prix et les modalités avec le vendeur avant de conclure.' },
      { h: 'Puis-je obtenir plus de détails ?', p: 'Les fiches produits affichent les informations disponibles. Vous pouvez demander au vendeur toute précision complémentaire.' },
    ],
  },
  livraison: {
    title: 'Livraison',
    subtitle: 'Les modalités sont à convenir directement avec le vendeur.',
    sections: [
      { h: 'Modalités de livraison', p: 'Les options de livraison, les délais et les éventuels frais dépendent de votre destination et sont à confirmer directement avec le vendeur sur WhatsApp.' },
      { h: 'Avant de conclure', p: 'Demandez au vendeur de confirmer les frais, le délai estimé et les modalités de remise du produit.' },
    ],
  },
  retours: {
    title: 'Retours et échanges',
    subtitle: 'Contactez le vendeur pour connaître les conditions applicables.',
    sections: [
      { h: 'Conditions', p: 'Les possibilités de retour ou d’échange doivent être discutées et confirmées directement avec le vendeur avant l’achat.' },
      { h: 'Faire une demande', p: 'Contactez le vendeur sur WhatsApp en précisant le produit concerné et la nature de votre demande.' },
    ],
  },
  cgv: {
    title: 'Informations de vente',
    subtitle: 'Comment fonctionne le catalogue JUMO.',
    sections: [
      { h: 'Prix affichés', p: 'Les prix du catalogue sont affichés en gourdes haïtiennes (HTG). Le vendeur confirme le prix applicable et les éventuels frais avant l’achat.' },
      { h: 'Prise de contact et achat', p: 'JUMO est un catalogue de présentation. Le site ne prend pas de commande et ne traite aucun paiement en ligne. La demande de disponibilité et les modalités d’achat sont convenues directement avec le vendeur sur WhatsApp.' },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    subtitle: 'Informations sur les données utilisées lors de votre visite.',
    sections: [
      { h: 'Préférences locales', p: 'Le site peut enregistrer dans le stockage local de votre navigateur votre préférence de langue et les recherches récentes, afin de faciliter votre navigation.' },
      { h: 'Contact WhatsApp', p: 'Lorsque vous choisissez de contacter le vendeur, vous êtes redirigé vers WhatsApp. Les informations que vous transmettez dans cette conversation sont alors traitées par WhatsApp selon ses propres conditions et règles de confidentialité.' },
    ],
  },
  cookies: {
    title: 'Politique des cookies',
    subtitle: 'Stockage local utilisé pour faciliter la navigation.',
    sections: [
      { h: 'Préférences et recherches', p: 'JUMO peut utiliser le stockage local du navigateur pour mémoriser la langue choisie et les recherches récentes. Vous pouvez effacer ces données depuis les paramètres de votre navigateur.' },
    ],
  },
};

export const InfoPage: React.FC<InfoPageProps> = ({ slug, navigate }) => {
  const { products, settings } = useStore();
  const presentationProduct = products.find((product) => product.status === 'published' && product.primaryImageUrl);
  const whatsappNumber = (settings.whatsappPhone || '50955362378').replace(/\D/g, '') || '50955362378';
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(GENERAL_MESSAGE)}`;
  const whatsappDisplay = whatsappNumber.startsWith('509') && whatsappNumber.length === 11
    ? `+509 ${whatsappNumber.slice(3, 7)} ${whatsappNumber.slice(7)}`
    : `+${whatsappNumber}`;
  const isContact = slug === 'contact';
  const content = INFO_CONTENT[slug] || INFO_CONTENT['a-propos'];
  const isKnownPage = isContact || Object.prototype.hasOwnProperty.call(INFO_CONTENT, slug);

  useSeo({
    title: `${isContact ? 'Contact' : isKnownPage ? content.title : 'Page introuvable'} — JUMO`,
    description: isContact ? 'Contactez directement le vendeur JUMO sur WhatsApp.' : isKnownPage ? `${content.subtitle} Catalogue sportif en Haïti, prix en gourdes haïtiennes (HTG) et contact direct.` : 'Cette page ne fait pas partie des informations publiques JUMO.',
    canonicalUrl: isKnownPage ? `https://jumo-vitrine.pages.dev/infos/${encodeURIComponent(slug)}` : 'https://jumo-vitrine.pages.dev/',
    robots: isKnownPage ? 'index, follow' : 'noindex, follow',
  });

  if (!isKnownPage) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">JUMO · Informations</p>
        <h1 className="mt-3 text-3xl font-extrabold text-white">Page introuvable</h1>
        <p className="mt-3 text-sm leading-6 text-[#A5ABB0]">Cette page n’existe pas ou n’est plus disponible.</p>
        <Button className="mt-6" onClick={() => navigate('/infos/a-propos')}>Voir les informations</Button>
      </div>
    );
  }

  if (isContact) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#C8FF3D]/20 bg-[#191D21] px-6 py-10 sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#C8FF3D]/10 blur-[80px]" />
          <div className="relative max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#C8FF3D]">Contact direct</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">Parlons de votre prochain produit.</h1>
            <p className="mt-5 text-sm leading-7 text-[#A5ABB0] sm:text-base">Pour une question sur un produit, son prix ou sa disponibilité, contactez directement le vendeur. Votre conversation s’ouvrira dans WhatsApp.</p>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#C8FF3D] px-6 py-3 text-center text-sm font-extrabold text-[#101214] transition-colors hover:bg-[#d8ff70] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8FF3D] sm:w-auto">Écrire au vendeur sur WhatsApp <span aria-hidden="true">↗</span></a>
            <p className="mt-4 text-xs text-[#7F8991]">WhatsApp : {whatsappDisplay}</p>
            {settings.supportEmail && (
              <p className="mt-3 text-sm text-[#A5ABB0]">
                E-mail : <a href={`mailto:${settings.supportEmail}`} className="font-semibold text-[#C8FF3D] hover:underline">{settings.supportEmail}</a>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1000px] space-y-9 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-3 border-b border-[#343A40] pb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#C8FF3D]">JUMO · Informations</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">{content.title}</h1>
        <p className="max-w-2xl text-sm leading-6 text-[#A5ABB0] sm:text-base">{content.subtitle}</p>
      </header>

      {slug === 'a-propos' && presentationProduct && (
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-white/10 bg-[#191D21] sm:rounded-3xl">
          <ImageWithFallback src={presentationProduct.primaryImageUrl} alt={presentationProduct.name} className="h-full w-full object-contain" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-5 pb-5 pt-16 sm:px-8 sm:pb-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C8FF3D]">Produit du catalogue</p>
            <p className="mt-1 text-xl font-extrabold text-white sm:text-2xl">{presentationProduct.name}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:gap-5">
        {content.sections.map((section, index) => (
          <section key={section.h} className="rounded-2xl border border-white/10 bg-[#191D21] p-5 sm:p-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C8FF3D]">0{index + 1}</p>
            <h2 className="mt-2 text-lg font-bold text-white sm:text-xl">{section.h}</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#A5ABB0] sm:text-[15px]">{section.p}</p>
          </section>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-t border-[#343A40] pt-7 sm:flex-row">
        <Button onClick={() => navigate('/catalogue')}>Découvrir le catalogue</Button>
        <Button variant="secondary" onClick={() => navigate('/infos/contact')}>Contacter le vendeur</Button>
      </div>
    </div>
  );
};
