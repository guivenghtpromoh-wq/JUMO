import React, { useEffect } from 'react';
import { AuthProvider } from './hooks/useAuth.tsx';
import { StoreProvider } from './hooks/useStore.tsx';
import { useRouter } from './hooks/useRouter.ts';
import { useAuth } from './hooks/useAuth.tsx';
import { Button, ErrorBoundary, ToastProvider } from './components/ui/Primitives.tsx';
import { PublicLayout } from './components/layout/PublicLayout.tsx';
import { AdminLayout } from './components/layout/AdminLayout.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { CatalogPage } from './pages/public/CatalogPage.tsx';
import { ProductDetailPage } from './pages/public/ProductDetailPage.tsx';
import { SearchPage } from './pages/public/SearchPage.tsx';
import { InfoPage } from './pages/public/InfoPage.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';
import { AdminProducts } from './pages/admin/AdminProducts.tsx';
import { AdminInventory } from './pages/admin/AdminInventory.tsx';
import { AdminContacts } from './pages/admin/AdminContacts.tsx';
import { AdminSettings } from './pages/admin/AdminModules.tsx';
import { AdminBootstrap } from './pages/AdminBootstrap.tsx';

function AppRouter() {
  const { route, navigate } = useRouter();
  const { authReady, isAdmin, aalLevel, supabaseUser } = useAuth();

  useEffect(() => {
    if (!authReady || !isAdmin || route.pathname !== '/') return;
    try {
      if (window.localStorage.getItem('jumo_admin_login_pending') === '1') {
        window.localStorage.removeItem('jumo_admin_login_pending');
        navigate('/admin', true);
      }
    } catch {
      // The explicit /admin redirect remains the primary authentication path.
    }
  }, [authReady, isAdmin, route.pathname, navigate]);

  const path = route.pathname.replace(/\/+$/, '') || '/';

  if (path === '/admin/bootstrap') return <AdminBootstrap navigate={navigate} />;
  if ((path === '/admin' || path.startsWith('/admin/')) && supabaseUser && isAdmin && aalLevel !== 'aal2') {
    return <AdminBootstrap navigate={navigate} />;
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    let adminView: React.ReactNode = <AdminDashboard navigate={navigate} />;
    if (path === '/admin/produits') adminView = <AdminProducts />;
    else if (path === '/admin/stocks') adminView = <AdminInventory />;
    else if (path === '/admin/messages') adminView = <AdminContacts />;
    else if (path === '/admin/parametres') adminView = <AdminSettings />;
    return <AdminLayout pathname={path} navigate={navigate}>{adminView}</AdminLayout>;
  }

  let publicView: React.ReactNode;
  if (path === '/') publicView = <HomePage navigate={navigate} />;
  else if (path === '/catalogue') publicView = <CatalogPage params={route.params} navigate={navigate} />;
  else if (path.startsWith('/produit/')) publicView = <ProductDetailPage slug={decodeURIComponent(path.slice('/produit/'.length))} navigate={navigate} />;
  else if (path === '/recherche') publicView = <SearchPage params={route.params} navigate={navigate} />;
  else if (path.startsWith('/infos/')) publicView = <InfoPage slug={path.slice('/infos/'.length)} navigate={navigate} />;
  else publicView = <div className="mx-auto max-w-[900px] px-4 py-24 text-center"><p className="text-xs font-bold text-[#C8FF3D]">404</p><h1 className="mt-3 text-3xl font-extrabold text-white">Page introuvable</h1><Button className="mt-6" onClick={() => navigate('/')}>Retour à l'accueil</Button></div>;

  return <PublicLayout pathname={path} navigate={navigate}>{publicView}</PublicLayout>;
}

export default function App() {
  return <ErrorBoundary><AuthProvider><StoreProvider><ToastProvider><AppRouter /></ToastProvider></StoreProvider></AuthProvider></ErrorBoundary>;
}
