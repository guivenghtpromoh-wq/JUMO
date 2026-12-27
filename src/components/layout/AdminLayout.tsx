import React, { useState } from 'react';
import { JumoLogo } from '../../icons/JumoLogo.tsx';
import {
  AnalyticsIcon,
  ArrowIcon,
  CloseIcon,
  CustomersIcon,
  InventoryIcon,
  LogOutIcon,
  MenuIcon,
  OrdersIcon,
  PackageIcon,
  SettingsIcon,
  TagIcon,
} from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { Button } from '../ui/Primitives.tsx';

interface AdminLayoutProps {
  pathname: string;
  navigate: (to: string) => void;
  children: React.ReactNode;
}

const ADMIN_NAV = [
  { to: '/admin', label: 'Tableau de bord', Icon: AnalyticsIcon },
  { to: '/admin/produits', label: 'Produits & médias', Icon: PackageIcon },
  { to: '/admin/commandes', label: 'Commandes', Icon: OrdersIcon },
  { to: '/admin/stocks', label: 'Stocks & lots', Icon: InventoryIcon },
  { to: '/admin/clients', label: 'Clients', Icon: CustomersIcon },
  { to: '/admin/promotions', label: 'Promotions & avis', Icon: TagIcon },
  { to: '/admin/parametres', label: 'Paramètres', Icon: SettingsIcon },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ pathname, navigate, children }) => {
  const { firebaseUser, authReady, isAdmin, signIn, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#101214] text-[#A5ABB0] flex items-center justify-center text-sm">
        Vérification de la session...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#101214] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#202429] border border-[#343A40] rounded-lg p-8 text-center space-y-5">
          <JumoLogo variant="horizontal" tone="dark-bg" height={28} className="mx-auto" />
          <h1 className="text-xl font-bold text-[#F5F5F5]">Administration privée JUMO</h1>
          <p className="text-sm text-[#A5ABB0]">
            Connectez-vous avec votre compte administrateur autorisé pour accéder à la gestion de la boutique.
          </p>
          <Button className="w-full" onClick={() => void signIn()}>
            Se connecter avec Google
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => navigate('/')}>
            Retour à la boutique
          </Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#101214] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#202429] border border-[#E35D5B]/50 rounded-lg p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#F5F5F5]">Accès refusé</h1>
          <p className="text-sm text-[#A5ABB0]">
            Le compte <strong className="text-[#F5F5F5]">{firebaseUser.email}</strong> ne dispose pas des droits
            administrateur pour cet espace.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Button variant="secondary" onClick={() => navigate('/')}>
              Retour boutique
            </Button>
            <Button variant="danger" onClick={() => void signOut()}>
              Se déconnecter
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const currentNav = ADMIN_NAV.find((n) => (n.to === '/admin' ? pathname === '/admin' : pathname.startsWith(n.to))) || ADMIN_NAV[0];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#101214] border-r border-[#343A40]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#343A40]">
        <button type="button" onClick={() => navigate('/admin')} className="cursor-pointer">
          <JumoLogo variant="horizontal" tone="dark-bg" height={22} />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Fermer le menu"
          className="lg:hidden text-[#A5ABB0] cursor-pointer"
        >
          <CloseIcon size={20} />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navigation administration">
        {ADMIN_NAV.map(({ to, label, Icon }) => {
          const active = to === '/admin' ? pathname === '/admin' : pathname.startsWith(to);
          return (
            <button
              key={to}
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                navigate(to);
              }}
              className={`w-full h-11 px-3.5 rounded-md flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#C8FF3D] text-[#101214]'
                  : 'text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#202429]'
              }`}
            >
              <Icon size={18} active={active} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#343A40] space-y-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full h-10 px-3.5 rounded-md flex items-center gap-2.5 text-xs font-medium text-[#A5ABB0] hover:text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
        >
          <ArrowIcon size={15} direction="left" />
          Voir la boutique publique
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full h-10 px-3.5 rounded-md flex items-center gap-2.5 text-xs font-medium text-[#E35D5B] hover:bg-[#E35D5B]/10 cursor-pointer"
        >
          <LogOutIcon size={15} />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#101214] text-[#F5F5F5]">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-64 max-w-[85vw] h-full jumo-drawer">{SidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#101214]/95 backdrop-blur-sm border-b border-[#343A40] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir le menu administration"
              className="lg:hidden w-10 h-10 -ml-2 inline-flex items-center justify-center rounded-md text-[#F5F5F5] hover:bg-[#202429] cursor-pointer"
            >
              <MenuIcon size={20} />
            </button>
            <div className="text-sm text-[#A5ABB0] truncate">
              <span>JUMO Admin</span>
              <span className="mx-2">/</span>
              <span className="text-[#F5F5F5] font-semibold">{currentNav.label}</span>
            </div>
          </div>
          <span className="hidden sm:inline text-xs text-[#A5ABB0] truncate max-w-[220px]">
            {firebaseUser.email}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
