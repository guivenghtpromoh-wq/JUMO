import React, { useState } from 'react';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { contactSchema } from '../../lib/validation.ts';
import { submitContactMessage } from '../../services/firestoreService.ts';
import { Button, ImageWithFallback, Input, Textarea, useToast } from '../../components/ui/Primitives.tsx';

interface InfoPageProps {
  slug: string;
  navigate: (to: string) => void;
}

const INFO_CONTENT: Record<string, { title: string; subtitle: string; sections: { h: string; p: string }[] }> = {
  'a-propos': {
    title: 'À propos de JUMO',
    subtitle: 'Fuel Your Potential.',
    sections: [
      {
        h: 'Notre approche',
        p: 'JUMO développe une gamme claire de protéines et compléments alimentaires destinée aux sportifs qui recherchent des étiquettes lisibles, des variantes bien suivies et une expérience d’achat transparente.',
      },
      {
        h: 'Transparence nutritionnelle',
        p: 'Nous affichons systématiquement la teneur en protéines, glucides, sucres, lipides et BCAA par dose ainsi que les ingrédients et allergènes connus.',
      },
    ],
  },
  faq: {
    title: 'Questions fréquentes',
    subtitle: 'Réponses rapides sur les produits et la prise de contact.',
    sections: [
      {
        h: 'Comment choisir entre Whey Isolate et Whey Concentrate ?',
        p: 'La Whey Isolate contient généralement davantage de protéines par dose avec moins de sucres et de lipides. La Whey Concentrate offre une texture plus ronde et un profil polyvalent au quotidien.',
      },
      {
        h: 'Comment demander un produit ?',
        p: 'Ouvrez la fiche du produit puis utilisez le bouton WhatsApp. Votre message sera prérempli avec le nom du produit et son prix affiché.',
      },
      {
        h: 'La disponibilité affichée est-elle définitive ?',
        p: 'Non. La disponibilité est à confirmer directement avec le vendeur sur WhatsApp avant tout achat.',
      },
    ],
  },
  livraison: {
    title: 'Livraison',
    subtitle: 'Frais et délais affichés clairement avant validation finale.',
    sections: [
      {
        h: 'Modalités de livraison',
        p: 'Les modalités et éventuels frais de livraison sont à confirmer directement avec le vendeur sur WhatsApp avant de conclure votre achat.',
      },
      {
        h: 'Avant de conclure',
        p: 'Demandez au vendeur les options disponibles, les délais estimés et les frais applicables à votre destination.',
      },
    ],
  },
  retours: {
    title: 'Retours et remboursements',
    subtitle: 'Conditions applicables aux produits de nutrition sportive.',
    sections: [
      {
        h: 'Conditions de retour',
        p: 'Les conditions de retour et d’échange doivent être confirmées avec le vendeur avant l’achat. Aucune durée ni garantie particulière n’est annoncée sur ce site.',
      },
      {
        h: 'Contacter le vendeur',
        p: 'Pour poser une question sur un produit ou une éventuelle demande de retour, contactez directement le vendeur sur WhatsApp.',
      },
    ],
  },
  cgv: {
    title: 'Conditions générales de vente',
    subtitle: 'Cadre applicable aux commandes passées sur la boutique JUMO.',
    sections: [
      {
        h: 'Prix affichés',
        p: 'Les prix du catalogue sont affichés en gourdes haïtiennes (HTG). Vérifiez le prix et les modalités directement avec le vendeur avant de conclure.',
      },
      {
        h: 'Fonctionnement du site',
        p: 'JUMO présente un catalogue de produits. Le site ne prend pas de commande et ne traite aucun paiement en ligne : la demande de disponibilité et la suite de l’achat se font directement avec le vendeur sur WhatsApp.',
      },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    subtitle: 'Protection et cloisonnement des données personnelles.',
    sections: [
      {
        h: 'Formulaire de contact',
        p: 'Si vous utilisez le formulaire de contact, votre nom, votre adresse e-mail, le sujet et le message sont transmis à JUMO afin de pouvoir répondre à votre demande. Évitez d’y inclure des informations sensibles.',
      },
      {
        h: 'Demandes relatives à vos informations',
        p: 'Pour toute question concernant les informations envoyées via le formulaire, contactez JUMO en précisant l’adresse e-mail utilisée.',
      },
    ],
  },
  cookies: {
    title: 'Politique des cookies',
    subtitle: 'Stockage local strictement nécessaire au fonctionnement de la boutique.',
    sections: [
      {
        h: 'Usage fonctionnel',
        p: 'JUMO utilise le stockage local du navigateur pour conserver votre préférence de langue et l’historique local de vos recherches récentes. Aucun panier n’est utilisé sur le site.',
      },
    ],
  },
};

export const InfoPage: React.FC<InfoPageProps> = ({ slug, navigate }) => {
  const { products } = useStore();
  const presentationProduct = products.find((product) => product.status === 'published' && product.primaryImageUrl);
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const isContact = slug === 'contact';
  const content = INFO_CONTENT[slug] || INFO_CONTENT['a-propos'];

  useSeo({
    title: `${isContact ? 'Contact' : content.title} — JUMO`,
    description: isContact ? 'Contactez l’équipe JUMO pour toute question sur nos produits ou commandes.' : content.subtitle,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Formulaire incomplet.', 'error');
      return;
    }
    setSending(true);
    try {
      await submitContactMessage(parsed.data);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      toast.push('Message envoyé. Nous vous répondrons rapidement.', 'success');
    } catch {
      toast.push('Erreur lors de l’envoi du message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (isContact) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-[32px] font-bold text-[#F5F5F5] mb-2">Contact</h1>
        <p className="text-sm text-[#A5ABB0] mb-8">
          Une question sur un produit ou un partenariat ? Envoyez-nous un message directement.
        </p>
        <form onSubmit={handleSubmit} className="bg-[#202429] border border-[#343A40] rounded-lg p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Nom complet" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Adresse e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <Input label="Sujet" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} required />
          <Button type="submit" loading={sending}>Envoyer le message</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2 border-b border-[#343A40] pb-6">
        <h1 className="text-[32px] sm:text-[40px] font-bold text-[#F5F5F5] tracking-tight">{content.title}</h1>
        <p className="text-base text-[#A5ABB0]">{content.subtitle}</p>
      </div>

      {slug === 'a-propos' && presentationProduct && (
        <div className="aspect-[16/9] rounded-lg overflow-hidden border border-[#343A40] bg-[#191D21]">
          <ImageWithFallback src={presentationProduct.primaryImageUrl} alt={presentationProduct.name} className="h-full w-full object-cover" />
        </div>
      )}

      <div className="space-y-8">
        {content.sections.map((sec) => (
          <section key={sec.h} className="space-y-2">
            <h2 className="text-xl font-bold text-[#F5F5F5]">{sec.h}</h2>
            <p className="text-sm sm:text-[15px] text-[#A5ABB0] leading-relaxed max-w-3xl">{sec.p}</p>
          </section>
        ))}
      </div>

      <div className="pt-6 border-t border-[#343A40] flex flex-wrap gap-3">
        <Button onClick={() => navigate('/catalogue')}>Découvrir le catalogue</Button>
        <Button variant="secondary" onClick={() => navigate('/infos/contact')}>Nous contacter</Button>
      </div>
    </div>
  );
};
