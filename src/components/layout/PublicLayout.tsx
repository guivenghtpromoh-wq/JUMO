import React, { useEffect, useState } from 'react';
import { JumoLogo } from '../../icons/JumoLogo.tsx';
import { CloseIcon, MenuIcon, SearchIcon } from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { UI_COPY } from '../../lib/format.ts';
import { AdSenseFooter } from '../ads/AdSenseFooter.tsx';

interface PublicLayoutProps {
  pathname: string;
  navigate: (to: string) => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ pathname, navigate, children }) => {
  const { settings, language, setLanguage } = useStore();
  const { isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const copy = UI_COPY[language];
  const whatsappNumber = (settings.whatsappPhone || '50955362378').replace(/\D/g, '') || '50955362378';
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = document.getElementById('jumo-mobile-menu');
    const focusable = panel
      ? Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      : [];
    document.body.style.overflow = 'hidden';
    focusable[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [menuOpen]);

  const navLinks = [
    { to: '/', label: copy.navHome },
    { to: '/catalogue', label: 'Produits' },
    { to: '/recherche', label: copy.navSearch },
    { to: '/infos/a-propos', label: copy.navAbout },
    ...(isAdmin ? [{ to: '/admin', label: copy.navAdmin }] : []),
  ];

  const go = (to: string) => {
    setMenuOpen(false);
    navigate(to);
  };

  const activeLink = (to: string) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

  return (
    <div className="min-h-screen flex flex-col bg-[#101214] text-[#F5F5F5]">
      {settings.announcementEnabled && settings.announcementText && !announcementHidden && (
        <div className="relative flex h-9 items-center justify-center bg-[#C8FF3D] px-10 text-center text-xs font-semibold tracking-wide text-[#101214]">
          <span className="truncate">{settings.announcementText}</span>
          <button type="button" onClick={() => setAnnouncementHidden(true)} aria-label="Masquer l’annonce" className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded hover:bg-black/10">
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#343A40] bg-[#101214]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu" aria-expanded={menuOpen} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F5F5F5] transition-colors hover:bg-[#202429] focus-visible:outline-2 focus-visible:outline-[#C8FF3D] lg:hidden">
              <MenuIcon size={22} />
            </button>
            <button type="button" onClick={() => go('/')} aria-label="JUMO — Accueil" className="rounded focus-visible:outline-2 focus-visible:outline-[#C8FF3D]">
              <JumoLogo variant="horizontal" tone="dark-bg" height={27} />
            </button>
          </div>

          <nav className="hidden items-center gap-8 lg:flex" aria-label="Navigation principale">
            {navLinks.map((link) => (
              <button key={link.to} type="button" aria-current={activeLink(link.to) ? 'page' : undefined} onClick={() => go(link.to)} className={`relative rounded py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8FF3D] ${activeLink(link.to) ? 'text-[#C8FF3D]' : 'text-[#A5ABB0] hover:text-white'}`}>
                {link.label}
                {activeLink(link.to) && <span className="absolute inset-x-0 -bottom-1 h-px bg-[#C8FF3D]" />}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => go('/recherche')} aria-label={copy.navSearch} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F5F5F5] transition-colors hover:bg-[#202429]">
              <SearchIcon size={19} />
            </button>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hidden h-11 items-center justify-center rounded-full bg-[#C8FF3D] px-5 text-sm font-bold text-[#101214] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#d8ff70] sm:inline-flex">
              Contacter le vendeur
            </a>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu mobile">
          <button type="button" aria-label="Fermer le menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/70" />
          <div id="jumo-mobile-menu" className="jumo-drawer relative flex h-full w-[min(360px,90vw)] flex-col border-r border-[#343A40] bg-[#101214] shadow-2xl">
            <div className="flex h-[72px] items-center justify-between border-b border-[#343A40] px-5">
              <JumoLogo variant="horizontal" tone="dark-bg" height={25} />
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#A5ABB0] hover:bg-[#202429] hover:text-white">
                <CloseIcon size={20} />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
              {navLinks.map((link) => (
                <button key={link.to} type="button" aria-current={activeLink(link.to) ? 'page' : undefined} onClick={() => go(link.to)} className={`flex min-h-12 items-center rounded-lg px-4 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8FF3D] ${activeLink(link.to) ? 'bg-[#202429] text-[#C8FF3D]' : 'text-[#F5F5F5] hover:bg-[#202429]'}`}>
                  {link.label}
                </button>
              ))}
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-[#C8FF3D] px-4 text-sm font-bold text-[#101214] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8FF3D]">
                Contacter le vendeur
              </a>
            </nav>
            <div className="flex items-center justify-between border-t border-[#343A40] p-4">
              <span className="text-xs text-[#A5ABB0]">Langue</span>
              <div className="flex rounded-lg bg-[#202429] p-1">
                {(['fr', 'en'] as const).map((lang) => (
                  <button key={lang} type="button" onClick={() => setLanguage(lang)} className={`rounded-md px-3 py-1.5 text-xs font-bold ${language === lang ? 'bg-[#C8FF3D] text-[#101214]' : 'text-[#A5ABB0]'}`}>
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>
      <AdSenseFooter />

      <footer className="mt-20 border-t border-[#343A40] bg-[#0B0D0F]">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="space-y-4">
            <JumoLogo variant="horizontal" tone="dark-bg" height={27} />
            <p className="max-w-xs text-sm leading-6 text-[#A5ABB0]">{settings.tagline || 'Catalogue de nutrition sportive.'} Découvrez les produits JUMO et contactez directement le vendeur pour toute question ou disponibilité.</p>
          </div>
          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Explorer</h2>
            <div className="flex flex-col items-start gap-3 text-sm text-[#A5ABB0]">
              <button onClick={() => go('/catalogue')} className="transition-colors hover:text-[#C8FF3D]">Tous les produits</button>
              <button onClick={() => go('/recherche')} className="transition-colors hover:text-[#C8FF3D]">Rechercher un produit</button>
              <button onClick={() => go('/infos/a-propos')} className="transition-colors hover:text-[#C8FF3D]">À propos</button>
            </div>
          </div>
          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Contact</h2>
            <p className="mb-3 text-sm leading-6 text-[#A5ABB0]">Une question sur un produit ou sa disponibilité ? Échangez directement avec le vendeur.</p>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#C8FF3D] hover:underline">Écrire sur WhatsApp</a>
            {settings.supportEmail && (
              <a href={`mailto:${settings.supportEmail}`} className="mt-2 block text-sm text-[#A5ABB0] transition-colors hover:text-[#C8FF3D]">{settings.supportEmail}</a>
            )}
          </div>
          <div>
            <h2 className="mb-4 text-sm font-bold text-white">Langue</h2>
            <div className="flex gap-2">
              {(['fr', 'en'] as const).map((lang) => (
                <button key={lang} type="button" onClick={() => setLanguage(lang)} className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${language === lang ? 'border-[#C8FF3D] bg-[#C8FF3D]/10 text-[#C8FF3D]' : 'border-[#343A40] text-[#A5ABB0] hover:text-white'}`}>
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="mt-6 border-t border-white/10 pt-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#7F8991]">Informations</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-3 text-xs text-[#A5ABB0]">
                {[
                  ['FAQ', '/infos/faq'],
                  ['Livraison', '/infos/livraison'],
                  ['Retours', '/infos/retours'],
                  ['Conditions', '/infos/cgv'],
                  ['Confidentialité', '/infos/confidentialite'],
                  ['Cookies', '/infos/cookies'],
                  ['Contact', '/infos/contact'],
                ].map(([label, to]) => (
                  <button key={to} type="button" onClick={() => go(to)} className="text-left transition-colors hover:text-[#C8FF3D] focus-visible:outline-2 focus-visible:outline-[#C8FF3D]">{label}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-[#343A40] px-4 py-5 text-center text-xs text-[#6F777E]">© {new Date().getFullYear()} JUMO. Tous droits réservés.</div>
      </footer>
    </div>
  );
};
