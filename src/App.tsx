import React from 'react';
import { AuthProvider } from './hooks/useAuth.tsx';
import { StoreProvider } from './hooks/useStore.tsx';
import { CartProvider } from './hooks/useCart.tsx';
import { useRouter } from './hooks/useRouter.ts';
import { Button, ErrorBoundary, ToastProvider } from './components/ui/Primitives.tsx';
import { PublicLayout } from './components/layout/PublicLayout.tsx';
import { AdminLayout } from './components/layout/AdminLayout.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { CatalogPage } from './pages/public/CatalogPage.tsx';
import { ProductDetailPage } from './pages/public/ProductDetailPage.tsx';
import { SearchPage } from './pages/public/SearchPage.tsx';
import { CartPage } from './pages/public/CartPage.tsx';
import { CheckoutPage } from './pages/public/CheckoutPage.tsx';
import { AccountPage } from './pages/public/AccountPage.tsx';
import { InfoPage } from './pages/public/InfoPage.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';
import { AdminProducts } from './pages/admin/AdminProducts.tsx';
import { AdminOrders } from './pages/admin/AdminOrders.tsx';
import { AdminInventory } from './pages/admin/AdminInventory.tsx';
import { AdminCustomers, AdminPromotions, AdminSettings } from './pages/admin/AdminModules.tsx';

function AppRouter() {
  const { route, navigate } = useRouter();
  const path = route.pathname.replace(/\/+$/, '') || '/';

  // Private Administration Environment
  if (path === '/admin' || path.startsWith('/admin/')) {
    let adminView: React.ReactNode = <AdminDashboard navigate={navigate} />;
    if (path === '/admin/produits') adminView = <AdminProducts />;
    else if (path === '/admin/commandes') adminView = <AdminOrders />;
    else if (path === '/admin/stocks') adminView = <AdminInventory />;
    else if (path === '/admin/clients') adminView = <AdminCustomers />;
    else if (path === '/admin/promotions') adminView = <AdminPromotions />;
    else if (path === '/admin/parametres') adminView = <AdminSettings />;

    return (
      <AdminLayout pathname={path} navigate={navigate}>
        {adminView}
      </AdminLayout>
    );
  }

  // Public Storefront Environment
  let publicView: React.ReactNode;
  if (path === '/') {
    publicView = <HomePage navigate={navigate} />;
  } else if (path === '/catalogue') {
    publicView = <CatalogPage params={route.params} navigate={navigate} />;
  } else if (path.startsWith('/produit/')) {
    const slug = decodeURIComponent(path.slice('/produit/'.length));
    publicView = <ProductDetailPage slug={slug} navigate={navigate} />;
  } else if (path === '/recherche') {
    publicView = <SearchPage params={route.params} navigate={navigate} />;
  } else if (path === '/panier') {
    publicView = <CartPage navigate={navigate} />;
  } else if (path === '/checkout') {
    publicView = <CheckoutPage params={route.params} navigate={navigate} />;
  } else if (path === '/compte') {
    publicView = <AccountPage navigate={navigate} />;
  } else if (path.startsWith('/infos/')) {
    const infoSlug = path.slice('/infos/'.length);
    publicView = <InfoPage slug={infoSlug} navigate={navigate} />;
  } else {
    publicView = (
      <div className="max-w-[1000px] mx-auto px-4 py-24 text-center space-y-4">
        <div className="text-sm font-semibold text-[#C8FF3D] tabular-nums">404</div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F5F5F5]">Page introuvable</h1>
        <p className="text-sm text-[#A5ABB0]">La page demandée n’existe pas ou a été déplacée.</p>
        <div className="pt-2">
          <Button onClick={() => navigate('/')}>Retour à l’accueil</Button>
        </div>
      </div>
    );
  }

  return (
    <PublicLayout pathname={path} navigate={navigate}>
      {publicView}
    </PublicLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <CartProvider>
            <ToastProvider>
              <AppRouter />
            </ToastProvider>
          </CartProvider>
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
