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
    subtitle: 'Notre catalogue de nutrition sportive.',
    sections: [
      { h: 'Notre approche', p: 'JUMO présente une sélection de produits de nutrition sportive. Chaque fiche rassemble les informations disponibles, les photos et le prix affiché pour vous aider à faire votre choix.' },
      { h: 'Des informations produit claires', p: 'Les compositions, valeurs nutritionnelles, ingrédients et allergènes sont affichés lorsqu’ils ont été renseignés pour le produit concerné. Pour toute précision, contactez directement le vendeur.' },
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
      { h: 'Publicités Google AdSense', p: 'Si les annonces Google AdSense sont activées, Google et ses partenaires peuvent utiliser des cookies ou technologies similaires pour diffuser, mesurer et limiter la répétition des publicités. Ces technologies peuvent traiter des informations liées au navigateur, à l’appareil et à l’utilisation du site. Les annonces ne sont chargées que lorsque la configuration AdSense est activée. Vous pouvez consulter les règles de confidentialité et les paramètres publicitaires de Google pour gérer les choix proposés.' },
      { h: 'Contact WhatsApp', p: 'Lorsque vous choisissez de contacter le vendeur, vous êtes redirigé vers WhatsApp. Les informations que vous transmettez dans cette conversation sont alors traitées par WhatsApp selon ses propres conditions et règles de confidentialité.' },
    ],
  },
  cookies: {
    title: 'Politique des cookies',
    subtitle: 'Stockage local et technologies publicitaires utilisés pour faciliter la navigation.',
    sections: [
      { h: 'Préférences et recherches', p: 'JUMO peut utiliser le stockage local du navigateur pour mémoriser la langue choisie et les recherches récentes. Vous pouvez effacer ces données depuis les paramètres de votre navigateur.' },
      { h: 'Cookies publicitaires', p: 'Lorsque Google AdSense est activé, Google et ses partenaires peuvent utiliser des cookies ou technologies similaires pour diffuser et mesurer les annonces, prévenir la fraude et limiter leur répétition. Les options de personnalisation et de confidentialité sont proposées par Google selon votre région. Pour les visiteurs de l’Espace économique européen, du Royaume-Uni ou de la Suisse, une plateforme de gestion du consentement conforme aux exigences Google doit être configurée avant la diffusion des annonces.' },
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
    description: isContact ? 'Contactez directement le vendeur JUMO sur WhatsApp.' : isKnownPage ? content.subtitle : 'Cette page ne fait pas partie des informations publiques JUMO.',
    canonicalUrl: `https://jumo-vitrine.pages.dev/infos/${encodeURIComponent(slug)}`,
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
