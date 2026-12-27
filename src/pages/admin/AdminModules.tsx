import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { formatDate, slugify } from '../../lib/format.ts';
import {
  listAuditLogs,
  listBrands,
  listCategories,
  saveBrand,
  saveCategory,
  saveStoreSettings,
  writeAuditLog,
} from '../../services/firestoreService.ts';
import { Button, Input, Textarea, useToast } from '../../components/ui/Primitives.tsx';
import type { AuditLog, Brand, Category, Language } from '../../types/index.ts';

export const AdminSettings: React.FC = () => {
  const { firebaseUser } = useAuth();
  const { settings, language, refreshSettings, refreshCatalog } = useStore();
  const toast = useToast();

  const [form, setForm] = useState({
    storeName: settings.storeName || 'JUMO',
    tagline: settings.tagline || '',
    announcementText: settings.announcementText || '',
    announcementEnabled: settings.announcementEnabled ?? false,
    defaultLanguage: (settings.defaultLanguage || 'fr') as Language,
    supportEmail: settings.supportEmail || '',
    whatsappPhone: settings.whatsappPhone || '50955362378',
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [categoryEditingId, setCategoryEditingId] = useState<string | null>(null);
  const [brandEditingId, setBrandEditingId] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '', sortOrder: '0', isActive: true });
  const [brandForm, setBrandForm] = useState({ name: '', slug: '', description: '', isActive: true });
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingBrand, setSavingBrand] = useState(false);

  useSeo({
    title: 'Paramètres — Administration JUMO',
    description: 'Configuration du catalogue, des catégories et des marques JUMO.',
  });

  useEffect(() => {
    setForm({
      storeName: settings.storeName || 'JUMO',
      tagline: settings.tagline || '',
      announcementText: settings.announcementText || '',
      announcementEnabled: settings.announcementEnabled ?? false,
      defaultLanguage: (settings.defaultLanguage || 'fr') as Language,
      supportEmail: settings.supportEmail || '',
      whatsappPhone: settings.whatsappPhone || '50955362378',
    });
  }, [settings]);

  const load = async () => {
    setLoadingData(true);
    try {
      const [categoryRows, brandRows] = await Promise.all([
        listCategories(true),
        listBrands(true),
      ]);
      setCategories(categoryRows);
      setBrands(brandRows);
      try {
        setLogs(await listAuditLogs(40));
      } catch (auditError) {
        console.error('Audit log read failed:', auditError);
        setLogs([]);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    void load().catch((error) => {
      console.error('Admin settings load failed:', error);
      toast.push('Impossible de charger les paramètres.', 'error');
    });
  }, []);

  const logAction = async (action: string, targetType: string, targetId: string, details: string) => {
    if (!firebaseUser) return;
    try {
      await writeAuditLog({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || undefined,
        action,
        targetType,
        targetId,
        details,
      });
    } catch (error) {
      console.error('Audit log write failed:', error);
    }
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    const whatsappPhone = form.whatsappPhone.replace(/\D/g, '');
    if (whatsappPhone.length < 8 || whatsappPhone.length > 15) {
      toast.push('Saisissez un numéro WhatsApp international valide.', 'error');
      return;
    }
    setSavingSettings(true);
    try {
      await saveStoreSettings({
        storeName: form.storeName.trim(),
        tagline: form.tagline.trim(),
        announcementText: form.announcementText.trim(),
        announcementEnabled: form.announcementEnabled,
        currency: 'HTG',
        defaultLanguage: form.defaultLanguage,
        supportEmail: form.supportEmail.trim(),
        whatsappPhone,
        taxRatePercent: settings.taxRatePercent ?? 0,
        catalogSeeded: settings.catalogSeeded ?? false,
      });
      await refreshSettings();
      toast.push('Paramètres enregistrés.', 'success');
    } catch (error) {
      console.error('Settings save failed:', error);
      toast.push('Erreur lors de la sauvegarde des paramètres.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const resetCategoryForm = () => {
    setCategoryEditingId(null);
    setCategoryForm({ name: '', slug: '', description: '', sortOrder: '0', isActive: true });
  };

  const handleSaveCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    const slug = slugify(categoryForm.slug || categoryForm.name);
    if (!categoryForm.name.trim() || !slug) {
      toast.push('Le nom et le slug de la catégorie sont requis.', 'error');
      return;
    }
    if (categories.some((category) => category.id !== categoryEditingId && (category.id === slug || category.slug === slug))) {
      toast.push('Cette catégorie existe déjà.', 'error');
      return;
    }
    setSavingCategory(true);
    try {
      await saveCategory(
        categoryEditingId || slug,
        {
          name: categoryForm.name.trim(),
          slug,
          description: categoryForm.description.trim() || undefined,
          sortOrder: Math.max(0, Math.round(Number(categoryForm.sortOrder) || 0)),
          isActive: categoryForm.isActive,
        },
        !categoryEditingId,
      );
      await logAction(categoryEditingId ? 'category_updated' : 'category_created', 'category', categoryEditingId || slug, categoryForm.name.trim());
      await Promise.all([load(), refreshCatalog()]);
      resetCategoryForm();
      toast.push(categoryEditingId ? 'Catégorie mise à jour.' : 'Catégorie créée.', 'success');
    } catch (error) {
      console.error('Category save failed:', error);
      toast.push('Impossible d’enregistrer cette catégorie.', 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  const editCategory = (category: Category) => {
    setCategoryEditingId(category.id);
    setCategoryForm({
      name: category.name,
      slug: category.slug,
      description: category.description || '',
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });
  };

  const toggleCategory = async (category: Category) => {
    try {
      await saveCategory(category.id, {
        name: category.name,
        slug: category.slug,
        description: category.description,
        sortOrder: category.sortOrder,
        isActive: !category.isActive,
      }, false);
      await logAction('category_status_changed', 'category', category.id, category.name);
      await Promise.all([load(), refreshCatalog()]);
      toast.push(category.isActive ? 'Catégorie désactivée.' : 'Catégorie activée.', 'success');
    } catch (error) {
      console.error('Category status update failed:', error);
      toast.push('Impossible de modifier cette catégorie.', 'error');
    }
  };

  const resetBrandForm = () => {
    setBrandEditingId(null);
    setBrandForm({ name: '', slug: '', description: '', isActive: true });
  };

  const handleSaveBrand = async (event: React.FormEvent) => {
    event.preventDefault();
    const slug = slugify(brandForm.slug || brandForm.name);
    if (!brandForm.name.trim() || !slug) {
      toast.push('Le nom et le slug de la marque sont requis.', 'error');
      return;
    }
    if (brands.some((brand) => brand.id !== brandEditingId && (brand.id === slug || brand.slug === slug))) {
      toast.push('Cette marque existe déjà.', 'error');
      return;
    }
    setSavingBrand(true);
    try {
      await saveBrand(brandEditingId || slug, {
        name: brandForm.name.trim(),
        slug,
        description: brandForm.description.trim() || undefined,
        isActive: brandForm.isActive,
      }, !brandEditingId);
      await logAction(brandEditingId ? 'brand_updated' : 'brand_created', 'brand', brandEditingId || slug, brandForm.name.trim());
      await Promise.all([load(), refreshCatalog()]);
      resetBrandForm();
      toast.push(brandEditingId ? 'Marque mise à jour.' : 'Marque créée.', 'success');
    } catch (error) {
      console.error('Brand save failed:', error);
      toast.push('Impossible d’enregistrer cette marque.', 'error');
    } finally {
      setSavingBrand(false);
    }
  };

  const editBrand = (brand: Brand) => {
    setBrandEditingId(brand.id);
    setBrandForm({
      name: brand.name,
      slug: brand.slug,
      description: brand.description || '',
      isActive: brand.isActive,
    });
  };

  const toggleBrand = async (brand: Brand) => {
    try {
      await saveBrand(brand.id, {
        name: brand.name,
        slug: brand.slug,
        description: brand.description,
        isActive: !brand.isActive,
      }, false);
      await logAction('brand_status_changed', 'brand', brand.id, brand.name);
      await Promise.all([load(), refreshCatalog()]);
      toast.push(brand.isActive ? 'Marque désactivée.' : 'Marque activée.', 'success');
    } catch (error) {
      console.error('Brand status update failed:', error);
      toast.push('Impossible de modifier cette marque.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#C8FF3D]">Configuration</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Paramètres du catalogue</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A5ABB0]">
          JUMO présente les produits et leurs prix. Les visiteurs contactent le vendeur directement ; aucun panier ni paiement en ligne n’est activé.
        </p>
      </header>

      <form onSubmit={handleSaveSettings} className="space-y-5 rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-7">
        <div>
          <h2 className="text-base font-bold text-white">Identité et présentation</h2>
          <p className="mt-1 text-xs text-[#7F8991]">Informations visibles dans l’en-tête et le pied de page.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Nom de marque" value={form.storeName} onChange={(event) => setForm({ ...form, storeName: event.target.value })} required />
          <Input label="Signature" value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} />
        </div>
        <Input label="E-mail de contact" type="email" value={form.supportEmail} onChange={(event) => setForm({ ...form, supportEmail: event.target.value })} />
        <Input label="WhatsApp du vendeur (format international)" type="tel" inputMode="tel" placeholder="50955362378" value={form.whatsappPhone} onChange={(event) => setForm({ ...form, whatsappPhone: event.target.value })} required hint="Indicatif pays + numéro, sans obligation d’ajouter le signe +." />
        <Input label="Texte de l’annonce" value={form.announcementText} onChange={(event) => setForm({ ...form, announcementText: event.target.value })} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex min-h-11 items-center gap-3 text-sm text-[#D9DEE1]">
            <input type="checkbox" checked={form.announcementEnabled} onChange={(event) => setForm({ ...form, announcementEnabled: event.target.checked })} className="h-4 w-4 accent-[#C8FF3D]" />
            Afficher l’annonce sur le site public
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#8E989F]">Devise : <strong className="text-[#C8FF3D]">HTG — Gourde haïtienne</strong></span>
            <select value={form.defaultLanguage} onChange={(event) => setForm({ ...form, defaultLanguage: event.target.value as Language })} aria-label="Langue par défaut" className="h-11 rounded-lg border border-[#343A40] bg-[#101214] px-3 text-sm text-white">
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>
        <div className="border-t border-white/10 pt-5">
          <Button type="submit" loading={savingSettings}>Enregistrer les paramètres</Button>
        </div>
      </form>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
          <div>
            <h2 className="text-base font-bold text-white">{categoryEditingId ? 'Modifier une catégorie' : 'Ajouter une catégorie'}</h2>
            <p className="mt-1 text-xs text-[#7F8991]">Les catégories inactives restent liées aux anciennes fiches, mais ne sont plus proposées aux nouveaux produits.</p>
          </div>
          <form onSubmit={handleSaveCategory} className="space-y-3">
            <Input label="Nom de la catégorie" value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value, slug: categoryEditingId ? categoryForm.slug : slugify(event.target.value) })} required />
            <Input label="Slug" value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: slugify(event.target.value) })} required />
            <Textarea label="Description (facultative)" value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} />
            <Input label="Ordre d’affichage" type="number" min="0" step="1" value={categoryForm.sortOrder} onChange={(event) => setCategoryForm({ ...categoryForm, sortOrder: event.target.value })} />
            <label className="flex min-h-10 items-center gap-2 text-sm text-[#D9DEE1]"><input type="checkbox" checked={categoryForm.isActive} onChange={(event) => setCategoryForm({ ...categoryForm, isActive: event.target.checked })} className="h-4 w-4 accent-[#C8FF3D]" />Catégorie active</label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={savingCategory}>{categoryEditingId ? 'Enregistrer' : 'Créer la catégorie'}</Button>
              {categoryEditingId && <Button type="button" variant="secondary" onClick={resetCategoryForm}>Annuler</Button>}
            </div>
          </form>
          <div className="divide-y divide-white/[0.06] border-t border-white/10">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{category.name}</p>
                  <p className="truncate text-xs text-[#7F8991]">{category.slug} · {category.isActive ? 'Active' : 'Inactive'}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => editCategory(category)}>Modifier</Button>
                  <Button size="sm" variant="ghost" onClick={() => void toggleCategory(category)}>{category.isActive ? 'Désactiver' : 'Activer'}</Button>
                </div>
              </div>
            ))}
            {loadingData ? <p className="py-4 text-sm text-[#8E989F]">Chargement des catégories…</p> : categories.length === 0 && <p className="py-4 text-sm text-[#8E989F]">Aucune catégorie créée.</p>}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
          <div>
            <h2 className="text-base font-bold text-white">{brandEditingId ? 'Modifier une marque' : 'Ajouter une marque'}</h2>
            <p className="mt-1 text-xs text-[#7F8991]">Les marques inactives restent conservées sur les fiches existantes.</p>
          </div>
          <form onSubmit={handleSaveBrand} className="space-y-3">
            <Input label="Nom de la marque" value={brandForm.name} onChange={(event) => setBrandForm({ ...brandForm, name: event.target.value, slug: brandEditingId ? brandForm.slug : slugify(event.target.value) })} required />
            <Input label="Slug" value={brandForm.slug} onChange={(event) => setBrandForm({ ...brandForm, slug: slugify(event.target.value) })} required />
            <Textarea label="Description (facultative)" value={brandForm.description} onChange={(event) => setBrandForm({ ...brandForm, description: event.target.value })} />
            <label className="flex min-h-10 items-center gap-2 text-sm text-[#D9DEE1]"><input type="checkbox" checked={brandForm.isActive} onChange={(event) => setBrandForm({ ...brandForm, isActive: event.target.checked })} className="h-4 w-4 accent-[#C8FF3D]" />Marque active</label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={savingBrand}>{brandEditingId ? 'Enregistrer' : 'Créer la marque'}</Button>
              {brandEditingId && <Button type="button" variant="secondary" onClick={resetBrandForm}>Annuler</Button>}
            </div>
          </form>
          <div className="divide-y divide-white/[0.06] border-t border-white/10">
            {brands.map((brand) => (
              <div key={brand.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{brand.name}</p>
                  <p className="truncate text-xs text-[#7F8991]">{brand.slug} · {brand.isActive ? 'Active' : 'Inactive'}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => editBrand(brand)}>Modifier</Button>
                  <Button size="sm" variant="ghost" onClick={() => void toggleBrand(brand)}>{brand.isActive ? 'Désactiver' : 'Activer'}</Button>
                </div>
              </div>
            ))}
            {loadingData ? <p className="py-4 text-sm text-[#8E989F]">Chargement des marques…</p> : brands.length === 0 && <p className="py-4 text-sm text-[#8E989F]">Aucune marque créée.</p>}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#343A40] bg-[#191D21] p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-white">Journal d’activité</h2>
          <p className="mt-1 text-xs text-[#7F8991]">Actions d’administration enregistrées dans Firestore.</p>
        </div>
        {loadingData ? (
          <p className="text-sm text-[#8E989F]">Chargement du journal…</p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-[#8E989F]">Aucune action enregistrée.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {logs.map((log) => (
              <div key={log.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-white">{log.action.replaceAll('_', ' ')}</p>
                  <p className="truncate text-xs text-[#8E989F]">{log.details || log.targetId || 'Action administrative'}</p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-[#7F8991]">{formatDate(log.createdAt, language, true)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
