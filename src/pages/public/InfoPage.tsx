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
    subtitle: 'Réponses rapides sur les produits, les commandes et les livraisons.',
    sections: [
      {
        h: 'Comment choisir entre Whey Isolate et Whey Concentrate ?',
        p: 'La Whey Isolate contient généralement davantage de protéines par dose avec moins de sucres et de lipides. La Whey Concentrate offre une texture plus ronde et un profil polyvalent au quotidien.',
      },
      {
        h: 'Quand ma commande est-elle confirmée ?',
        p: 'Toute commande commence en statut « Paiement en attente ». Elle passe en préparation dès confirmation réelle du paiement côté serveur ou par notre équipe.',
      },
      {
        h: 'Puis-je suivre l’expédition ?',
        p: 'Oui. Chaque commande dispose d’un historique horodaté accessible dans votre espace client.',
      },
    ],
  },
  livraison: {
    title: 'Livraison',
    subtitle: 'Frais et délais affichés clairement avant validation finale.',
    sections: [
      {
        h: 'Modes disponibles',
        p: 'Les méthodes de livraison et seuils de gratuité sont configurés depuis l’administration JUMO et calculés automatiquement au panier et au checkout.',
      },
      {
        h: 'Suivi de colis',
        p: 'Lorsque la commande est expédiée, le numéro de suivi est ajouté par l’équipe et affiché dans votre compte client.',
      },
    ],
  },
  retours: {
    title: 'Retours et remboursements',
    subtitle: 'Conditions applicables aux produits de nutrition sportive.',
    sections: [
      {
        h: 'Produits scellés',
        p: 'Pour des raisons d’hygiène et de sécurité alimentaire, seuls les produits non ouverts avec leur opercule d’origine intact peuvent faire l’objet d’un retour sous 14 jours.',
      },
      {
        h: 'Demande de retour',
        p: 'Contactez notre service client via la page Contact en indiquant votre numéro de commande.',
      },
    ],
  },
  cgv: {
    title: 'Conditions générales de vente',
    subtitle: 'Cadre applicable aux commandes passées sur la boutique JUMO.',
    sections: [
      {
        h: 'Prix et devises',
        p: 'Les prix sont enregistrés en unités monétaires entières et affichés toutes taxes applicables selon la configuration de la boutique.',
      },
      {
        h: 'Validation des commandes',
        p: 'Aucune commande n’est considérée payée sans vérification côté serveur ou validation manuelle du paiement déclaré.',
      },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    subtitle: 'Protection et cloisonnement des données personnelles.',
    sections: [
      {
        h: 'Données collectées',
        p: 'Votre adresse e-mail, téléphone et adresses de livraison sont isolés dans un espace privé accessible uniquement à votre compte et aux administrateurs autorisés.',
      },
      {
        h: 'Conservation',
        p: 'Vous pouvez consulter vos coordonnées et supprimer vos adresses enregistrées depuis votre compte client.',
      },
    ],
  },
  cookies: {
    title: 'Politique des cookies',
    subtitle: 'Stockage local strictement nécessaire au fonctionnement de la boutique.',
    sections: [
      {
        h: 'Usage fonctionnel',
        p: 'JUMO utilise le stockage local du navigateur pour conserver votre panier invité, votre préférence de langue et l’historique local de vos recherches récentes.',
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
