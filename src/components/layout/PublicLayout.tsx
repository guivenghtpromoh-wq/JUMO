import React, { useState } from 'react';
import { JumoLogo } from '../../icons/JumoLogo.tsx';
import {
  CloseIcon,
  MenuIcon,
  SearchIcon,
  ShoppingBagIcon,
  UserIcon,
} from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useCart } from '../../hooks/useCart.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { UI_COPY } from '../../lib/format.ts';

interface PublicLayoutProps {
  pathname: string;
  navigate: (to: string) => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ pathname, navigate, children }) => {
  const { settings, language, setLanguage } = useStore();
  const { itemCount } = useCart();
  const { isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const copy = UI_COPY[language];

  const navLinks = [
    { to: '/', label: copy.navHome },
    { to: '/catalogue', label: copy.navCatalog },
    { to: '/recherche', label: copy.navSearch },
    { to: '/infos/a-propos', label: copy.navAbout },
    ...(isAdmin ? [{ to: '/admin', label: copy.navAdmin }] : []),
  ];

  const go = (to: string) => {
    setMenuOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#101214] text-[#F5F5F5]">
      {/* Dismissible Slim Announcement Bar (<= 36px) */}
      {settings.announcementEnabled && settings.announcementText && !announcementHidden && (
        <div className="bg-[#C8FF3D] text-[#101214] h-9 flex items-center justify-center px-10 relative text-xs font-semibold tracking-wide">
          <span className="truncate">{settings.announcementText}</span>
          <button
            type="button"
            onClick={() => setAnnouncementHidden(true)}
            aria-label="Masquer l’annonce"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center hover:bg-black/10 rounded cursor-pointer"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      {/* Primary Header — 3-Zone Contract */}
      <header className="sticky top-0 z-40 h-16 lg:h-20 bg-[#101214]/95 backdrop-blur-sm border-b border-[#343A40]">
        <div className="max-w-[1320px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden w-10 h-10 -ml-2 inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#202429] rounded-md cursor-pointer"
            >
              <MenuIcon size={22} />
            </button>
            <button
              type="button"
              onClick={() => go('/')}
              className="inline-flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C8FF3D] rounded"
              aria-label="JUMO Accueil"
            >
              <JumoLogo variant="horizontal" tone="dark-bg" height={24} className="sm:hidden" />
              <JumoLogo variant="horizontal" tone="dark-bg" height={28} className="hidden sm:block" />
            </button>
          </div>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Navigation principale">
            {navLinks.map((link) => {
              const active =
                link.to === '/' ? pathname === '/' : pathname === link.to || pathname.startsWith(`${link.to}/`);
              return (
                <button
                  key={link.to}
                  type="button"
                  onClick={() => go(link.to)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#C8FF3D] border-b border-[#C8FF3D]'
                      : 'text-[#A5ABB0] hover:text-[#F5F5F5] border-b border-transparent'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account + Search (mobile) + Shopping Bag */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => go('/recherche')}
              aria-label={copy.navSearch}
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-md text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
            >
              <SearchIcon size={20} />
            </button>
            <button
              type="button"
              onClick={() => go('/compte')}
              aria-label={copy.navAccount}
              className={`w-10 h-10 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                pathname.startsWith('/compte') ? 'text-[#C8FF3D] bg-[#202429]' : 'text-[#F5F5F5] hover:bg-[#202429]'
              }`}
            >
              <UserIcon size={20} active={pathname.startsWith('/compte')} />
            </button>
            <button
              type="button"
              onClick={() => go('/panier')}
              aria-label={`${copy.navCart} (${itemCount})`}
              className={`h-10 px-3 inline-flex items-center gap-2 rounded-md text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                pathname.startsWith('/panier')
                  ? 'bg-[#C8FF3D] text-[#101214]'
                  : 'bg-[#202429] text-[#F5F5F5] hover:bg-[#2B3036]'
              }`}
            >
              <ShoppingBagIcon size={18} />
              <span className="tabular-nums">{itemCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Menu mobile">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMenuOpen(false)} />
          <div className="jumo-drawer relative w-80 max-w-[85vw] h-full bg-[#101214] border-r border-[#343A40] flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#343A40]">
              <JumoLogo variant="horizontal" tone="dark-bg" height={24} />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fermer le menu"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md text-[#A5ABB0] hover:text-[#F5F5F5] cursor-pointer"
              >
                <CloseIcon size={20} />
              </button>
            </div>
            <nav className="flex-1 p-4 flex flex-col gap-1 overflow-y-auto">
              {navLinks.map((link) => {
                const active =
                  link.to === '/' ? pathname === '/' : pathname === link.to || pathname.startsWith(`${link.to}/`);
                return (
                  <button
                    key={link.to}
                    type="button"
                    onClick={() => go(link.to)}
                    className={`h-12 px-4 rounded-md text-left text-base font-medium transition-colors cursor-pointer ${
                      active ? 'bg-[#202429] text-[#C8FF3D]' : 'text-[#F5F5F5] hover:bg-[#202429]'
                    }`}
                  >
                    {link.label}
                  </button>
                );
              })}
              <div className="my-4 border-t border-[#343A40]" />
              <button
                type="button"
                onClick={() => go('/compte')}
                className="h-12 px-4 rounded-md text-left text-sm text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
              >
                {copy.navAccount}
              </button>
              <button
                type="button"
                onClick={() => go('/infos/faq')}
                className="h-12 px-4 rounded-md text-left text-sm text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => go('/infos/contact')}
                className="h-12 px-4 rounded-md text-left text-sm text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
              >
                Contact
              </button>
            </nav>
            <div className="p-4 border-t border-[#343A40] flex items-center justify-between">
              <span className="text-xs text-[#A5ABB0]">Langue</span>
              <div className="flex items-center gap-1 bg-[#202429] p-1 rounded-md">
                <button
                  type="button"
                  onClick={() => setLanguage('fr')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    language === 'fr' ? 'bg-[#C8FF3D] text-[#101214]' : 'text-[#A5ABB0]'
                  }`}
                >
                  FR
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                    language === 'en' ? 'bg-[#C8FF3D] text-[#101214]' : 'text-[#A5ABB0]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#101214] border-t border-[#343A40] mt-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div className="space-y-4">
              <JumoLogo variant="horizontal" tone="dark-bg" height={28} />
              <p className="text-sm text-[#A5ABB0] max-w-xs leading-relaxed">
                {settings.tagline || 'Fuel Your Potential.'} Nutrition sportive, protéines filtrées et formules
                transparentes conçues pour l’entraînement quotidien.
              </p>
              <div className="flex items-center gap-1.5 bg-[#202429] p-1 rounded-md w-fit">
                <button
                  type="button"
                  onClick={() => setLanguage('fr')}
                  className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                    language === 'fr' ? 'bg-[#C8FF3D] text-[#101214]' : 'text-[#A5ABB0] hover:text-[#F5F5F5]'
                  }`}
                >
                  FR
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                    language === 'en' ? 'bg-[#C8FF3D] text-[#101214]' : 'text-[#A5ABB0] hover:text-[#F5F5F5]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#F5F5F5] mb-4">Boutique</h4>
              <ul className="space-y-2.5 text-sm text-[#A5ABB0]">
                <li>
                  <button type="button" onClick={() => go('/catalogue')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Tous les produits
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/catalogue?cat=whey-isolate')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Whey Isolate
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/catalogue?cat=whey-concentrate')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Whey Concentrate
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/catalogue?cat=casein')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Caséine
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/catalogue?cat=plant-protein')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Protéine végétale
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#F5F5F5] mb-4">Informations</h4>
              <ul className="space-y-2.5 text-sm text-[#A5ABB0]">
                <li>
                  <button type="button" onClick={() => go('/infos/a-propos')} className="hover:text-[#F5F5F5] cursor-pointer">
                    À propos de JUMO
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/faq')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Questions fréquentes
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/livraison')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Livraison
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/retours')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Retours et remboursements
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/contact')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#F5F5F5] mb-4">Légal & Espace</h4>
              <ul className="space-y-2.5 text-sm text-[#A5ABB0]">
                <li>
                  <button type="button" onClick={() => go('/infos/cgv')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Conditions générales
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/confidentialite')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Confidentialité
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/infos/cookies')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Politique des cookies
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/compte')} className="hover:text-[#F5F5F5] cursor-pointer">
                    Mon compte
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => go('/admin')} className="hover:text-[#C8FF3D] cursor-pointer">
                    Administration
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#343A40] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A5ABB0]">
            <span>© {new Date().getFullYear()} JUMO. Tous droits réservés.</span>
            <span>{settings.supportEmail || 'contact@jumo-nutrition.com'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
