import React, { useEffect, useState } from 'react';
import {
  DeleteIcon,
  EditIcon,
  ImageUploadIcon,
  PlusIcon,
  VideoUploadIcon,
} from '../../icons/JumoIcons.tsx';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useStore } from '../../hooks/useStore.tsx';
import { useSeo } from '../../hooks/useSeo.ts';
import { useRouter } from '../../hooks/useRouter.ts';
import { formatMoney, slugify } from '../../lib/format.ts';
import { productSchema, variantSchema } from '../../lib/validation.ts';
import { deleteUploadedMedia, uploadMediaWithProgress } from '../../lib/mediaUpload.ts';
import {
  addProductMedia,
  deleteProduct,
  deleteProductMedia,
  deleteProductVariant,
  listBrands,
  listCategories,
  listProductMedia,
  listProducts,
  listProductVariants,
  saveProduct,
  saveProductVariant,
  writeAuditLog,
} from '../../services/supabaseService.ts';
import {
  Button,
  ImageWithFallback,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '../../components/ui/Primitives.tsx';
import type { Brand, Category, Product, ProductMedia, ProductStatus, ProductVariant } from '../../types/index.ts';

const parseOptionalNumber = (value: string): number | undefined => {
  if (!value.trim()) return undefined;
  const parsed = Number(value.trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
};

export const AdminProducts: React.FC = () => {
  const { navigate } = useRouter();
  const { supabaseUser } = useAuth();
  const { currency, language, refreshCatalog } = useStore();
  const toast = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!coverImageFile) {
      setCoverPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(coverImageFile);
    setCoverPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [coverImageFile]);


  const [form, setForm] = useState({
    productType: 'nutrition' as Product['productType'],
    name: '',
    slug: '',
    subtitle: '',
    description: '',
    categoryId: '',
    brandId: '',
    status: 'draft' as ProductStatus,
    priceHtg: '',
    compareAtHtg: '',
    proteinGramsPerServing: '',
    servingSizeGrams: '',
    servingsCount: '',
    caloriesPerServing: '',
    carbsGramsPerServing: '',
    fatGramsPerServing: '',
    sugarGramsPerServing: '',
    bcaaGramsPerServing: '',
    ingredients: '',
    allergens: '',
    usageDirections: '',
    manufacturerInfo: '',
    primaryImageUrl: '',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
  });

  const selectableCategories = categories.filter((category) => category.isActive || category.id === form.categoryId);
  const selectableBrands = brands.filter((brand) => brand.isActive || brand.id === form.brandId);

  // Variants & Media modal
  const [manageProd, setManageProd] = useState<Product | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [mediaList, setMediaList] = useState<ProductMedia[]>([]);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [varForm, setVarForm] = useState({
    sku: '',
    formatLabel: '',
    flavorLabel: '',
    priceHtg: '',
    stockQuantity: '',
    lowStockThreshold: '',
    batchNumber: '',
    expiryDate: '',
    isAvailable: true,
  });

  useSeo({ title: 'Produits & Médias Admin — JUMO', description: 'Gestion des produits, variantes et téléversements mobiles.' });

  const load = async () => {
    setLoading(true);
    try {
      const [prods, cats, brs] = await Promise.all([
        listProducts(true, 150),
        listCategories(true),
        listBrands(true),
      ]);
      setProducts(prods);
      setCategories(cats);
      setBrands(brs);
    } catch {
      toast.push('Erreur de chargement des produits.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCoverImageFile(null);
    setForm({
      productType: 'nutrition',
      name: '',
      slug: '',
      subtitle: '',
      description: '',
      categoryId: '',
      brandId: '',
      status: 'draft',
      priceHtg: '',
      compareAtHtg: '',
      proteinGramsPerServing: '',
      servingSizeGrams: '',
      servingsCount: '',
      caloriesPerServing: '',
      carbsGramsPerServing: '',
      fatGramsPerServing: '',
      sugarGramsPerServing: '',
      bcaaGramsPerServing: '',
      ingredients: '',
      allergens: '',
      usageDirections: '',
      manufacturerInfo: '',
      primaryImageUrl: '',
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setCoverImageFile(null);
    setForm({
      productType: p.productType || 'nutrition',
      name: p.name,
      slug: p.slug,
      subtitle: p.subtitle || '',
      description: p.description,
      categoryId: p.categoryId,
      brandId: p.brandId,
      status: p.status,
      priceHtg: (p.priceCents / 100).toFixed(2),
      compareAtHtg: p.compareAtCents ? (p.compareAtCents / 100).toFixed(2) : '',
      proteinGramsPerServing: p.proteinGramsPerServing != null ? String(p.proteinGramsPerServing) : '',
      servingSizeGrams: p.servingSizeGrams != null ? String(p.servingSizeGrams) : '',
      servingsCount: p.servingsCount !== undefined ? String(p.servingsCount) : '',
      caloriesPerServing: p.caloriesPerServing !== undefined ? String(p.caloriesPerServing) : '',
      carbsGramsPerServing: p.carbsGramsPerServing !== undefined ? String(p.carbsGramsPerServing) : '',
      fatGramsPerServing: p.fatGramsPerServing !== undefined ? String(p.fatGramsPerServing) : '',
      sugarGramsPerServing: p.sugarGramsPerServing !== undefined ? String(p.sugarGramsPerServing) : '',
      bcaaGramsPerServing: p.bcaaGramsPerServing !== undefined ? String(p.bcaaGramsPerServing) : '',
      ingredients: p.ingredients || '',
      allergens: p.allergens || '',
      usageDirections: p.usageDirections || '',
      manufacturerInfo: p.manufacturerInfo || '',
      primaryImageUrl: p.primaryImageUrl || '',
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseOptionalNumber(form.priceHtg);
    const priceCents = parsedPrice !== undefined ? Math.round(parsedPrice * 100) : Number.NaN;
    const parsedCompareAt = parseOptionalNumber(form.compareAtHtg);
    const compareAtCents = parsedCompareAt !== undefined ? Math.round(parsedCompareAt * 100) : undefined;
    const raw = {
      productType: form.productType,
      name: form.name,
      slug: form.slug || slugify(form.name),
      subtitle: form.subtitle || undefined,
      description: form.description.trim(),
      categoryId: form.categoryId,
      brandId: form.brandId,
      status: form.status,
      priceCents,
      compareAtCents: compareAtCents && compareAtCents > 0 ? compareAtCents : undefined,
      proteinGramsPerServing: parseOptionalNumber(form.proteinGramsPerServing) ?? 0,
      servingSizeGrams: parseOptionalNumber(form.servingSizeGrams) ?? 1,
      servingsCount: parseOptionalNumber(form.servingsCount),
      caloriesPerServing: parseOptionalNumber(form.caloriesPerServing),
      carbsGramsPerServing: parseOptionalNumber(form.carbsGramsPerServing),
      fatGramsPerServing: parseOptionalNumber(form.fatGramsPerServing),
      sugarGramsPerServing: parseOptionalNumber(form.sugarGramsPerServing),
      bcaaGramsPerServing: parseOptionalNumber(form.bcaaGramsPerServing),
      ingredients: form.ingredients || undefined,
      allergens: form.allergens || undefined,
      usageDirections: form.usageDirections || undefined,
      manufacturerInfo: form.manufacturerInfo || undefined,
      primaryImageUrl: form.primaryImageUrl || undefined,
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isNewArrival: form.isNewArrival,
    };

    const parsed = productSchema.safeParse(raw);
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Vérifiez les champs du produit.', 'error');
      return;
    }

    setSaving(true);
    let productSaved = false;
    let mediaSaved = !coverImageFile;
    try {
      const cat = categories.find((c) => c.id === parsed.data.categoryId);
      const br = brands.find((b) => b.id === parsed.data.brandId);
      const id = editing ? editing.id : parsed.data.slug;
      const wasEditing = Boolean(editing);
      const savedProduct: Product = {
        ...parsed.data,
        id,
        categoryName: cat?.name,
        brandName: br?.name,
        totalStock: editing?.totalStock ?? 0,
        ratingAvg: editing?.ratingAvg ?? 0,
        reviewCount: editing?.reviewCount ?? 0,
        formats: editing?.formats ?? [],
        flavors: editing?.flavors ?? [],
      };
      await saveProduct(id, savedProduct, !wasEditing);
      productSaved = true;
      setEditing(savedProduct);
      if (coverImageFile) {
        const uploaded = await uploadMediaWithProgress(coverImageFile, id, setUploadPct);
        if (uploaded.kind !== 'image') throw new Error('Le fichier sélectionné doit être une image.');
        await addProductMedia(id, {
          kind: 'image',
          url: uploaded.url,
          alt: parsed.data.name,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          sortOrder: 0,
        });
        mediaSaved = true;
        const productWithImage: Product = { ...savedProduct, primaryImageUrl: uploaded.url };
        await saveProduct(id, productWithImage, false);
        setEditing(productWithImage);
        mediaSaved = true;
        setCoverImageFile(null);
      }
      if (supabaseUser) {
        await writeAuditLog({
          actorUid: supabaseUser.id,
          actorEmail: supabaseUser.email || undefined,
          action: wasEditing ? 'product_updated' : 'product_created',
          targetType: 'product',
          targetId: id,
          details: parsed.data.name,
        });
      }
      setModalOpen(false);
      await Promise.all([load(), refreshCatalog()]);
      toast.push(wasEditing ? 'Produit mis à jour.' : 'Produit créé.', 'success');
    } catch (err) {
      console.error('Product save/upload failed:', err);
      const reason = err instanceof Error ? err.message : 'Erreur inconnue.';
      toast.push(
        productSaved
          ? mediaSaved
            ? `Produit enregistré, mais une étape de finalisation a échoué : ${reason}`
            : `Produit enregistré, mais la photo n'a pas été ajoutée : ${reason}. Tu peux réessayer sans recréer le produit.`
          : `Impossible d'enregistrer le produit : ${reason}`,
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (p: Product) => {
    const newSlug = `${p.slug}-copie-${Date.now().toString(36).slice(-4)}`;
    try {
      await saveProduct(
        newSlug,
        {
          ...p,
          slug: newSlug,
          name: `${p.name} (Copie)`,
          status: 'draft',
          totalStock: 0,
          ratingAvg: 0,
          reviewCount: 0,
        },
        true,
      );
      await Promise.all([load(), refreshCatalog()]);
      toast.push('Produit dupliqué en brouillon.', 'success');
    } catch {
      toast.push('Erreur de duplication.', 'error');
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Supprimer définitivement « ${p.name} » et ses médias associés ?`)) return;
    try {
      const media = await listProductMedia(p.id);
      const uploadedMedia = media.filter((item) =>
        item.url.includes('/storage/v1/object/public/'),
      );
      await deleteProduct(p.id);
      const cleanup = await Promise.allSettled(uploadedMedia.map((item) => deleteUploadedMedia(item.url)));
      if (supabaseUser) {
        await writeAuditLog({
          actorUid: supabaseUser.id,
          actorEmail: supabaseUser.email || undefined,
          action: 'product_deleted',
          targetType: 'product',
          targetId: p.id,
          details: p.name,
        });
      }
      await Promise.all([load(), refreshCatalog()]);
      const cleanupFailed = cleanup.some((result) => result.status === 'rejected');
      toast.push(
        cleanupFailed ? 'Produit supprimé. Certains fichiers médias restent à nettoyer.' : 'Produit supprimé.',
        cleanupFailed ? 'info' : 'success',
      );
    } catch (error) {
      console.error('Product deletion failed:', error);
      toast.push('Erreur lors de la suppression du produit.', 'error');
    }
  };

  const togglePublish = async (p: Product) => {
    const nextStatus: ProductStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await saveProduct(p.id, { ...p, status: nextStatus }, false);
      await Promise.all([load(), refreshCatalog()]);
      toast.push(nextStatus === 'published' ? 'Produit publié.' : 'Produit dépublié.', 'success');
    } catch {
      toast.push('Erreur lors du changement de statut.', 'error');
    }
  };

  // Variants & Media
  const openManage = async (p: Product) => {
    setManageProd(p);
    try {
      const [vars, meds] = await Promise.all([listProductVariants(p.id), listProductMedia(p.id)]);
      setVariants(vars);
      setMediaList(meds);
      const firstImage = meds.find((media) => media.kind === 'image');
      if (!p.primaryImageUrl && firstImage) {
        const { id, createdAt, updatedAt, ...productData } = p;
        await saveProduct(id, { ...productData, primaryImageUrl: firstImage.url }, false);
        const updatedProduct = { ...p, primaryImageUrl: firstImage.url };
        setManageProd(updatedProduct);
        setProducts((current) => current.map((product) => product.id === id ? updatedProduct : product));
        await refreshCatalog();
      }
    } catch (error) {
      console.error('Product media manager load failed:', error);
      toast.push('Impossible de charger les variantes et médias de ce produit.', 'error');
      setManageProd(null);
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageProd) return;
    const raw = {
      sku: varForm.sku.toUpperCase(),
      formatLabel: varForm.formatLabel,
      flavorLabel: varForm.flavorLabel,
      priceCents: Math.round(Number(varForm.priceHtg.replace(',', '.')) * 100),
      stockQuantity: Math.max(0, Math.round(Number(varForm.stockQuantity))),
      lowStockThreshold: Math.max(0, Math.round(Number(varForm.lowStockThreshold))),
      batchNumber: varForm.batchNumber || undefined,
      expiryDate: varForm.expiryDate || undefined,
      isAvailable: varForm.isAvailable,
    };
    const parsed = variantSchema.safeParse(raw);
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message || 'Variante invalide.', 'error');
      return;
    }
    try {
      const varId = slugify(`${parsed.data.formatLabel}-${parsed.data.flavorLabel}-${Date.now().toString(36).slice(-3)}`);
      await saveProductVariant(manageProd.id, varId, parsed.data);
      const updated = await listProductVariants(manageProd.id);
      setVariants(updated);
      setVarForm({ sku: '', formatLabel: '', flavorLabel: '', priceHtg: '', stockQuantity: '', lowStockThreshold: '', batchNumber: '', expiryDate: '', isAvailable: true });
      await Promise.all([load(), refreshCatalog()]);
      toast.push('Variante ajoutée.', 'success');
    } catch {
      toast.push('Erreur lors de l’ajout de la variante.', 'error');
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file || !manageProd) return;
    setUploadPct(0);
    try {
      const res = await uploadMediaWithProgress(file, manageProd.id, setUploadPct);
      await addProductMedia(manageProd.id, {
        kind: res.kind,
        url: res.url,
        alt: manageProd.name,
        mimeType: res.mimeType,
        sizeBytes: res.sizeBytes,
        sortOrder: mediaList.length,
      });
      const updated = await listProductMedia(manageProd.id);
      setMediaList(updated);
      if (res.kind === 'image' && !manageProd.primaryImageUrl) {
        await savePrimaryImage(res.url);
      }
      await Promise.all([load(), refreshCatalog()]);
      toast.push(`${res.kind === 'video' ? 'Vidéo' : 'Image'} téléversée avec succès.`, 'success');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Échec du téléversement.', 'error');
    } finally {
      setUploadPct(null);
    }
  };

  const savePrimaryImage = async (url?: string) => {
    if (!manageProd) return;
    const { id, createdAt, updatedAt, ...productData } = manageProd;
    await saveProduct(id, { ...productData, primaryImageUrl: url }, false);
    const updatedProduct = { ...manageProd, primaryImageUrl: url };
    setManageProd(updatedProduct);
    setProducts((current) => current.map((product) => product.id === id ? updatedProduct : product));
    await refreshCatalog();
  };

  const handleSetPrimaryImage = async (media: ProductMedia) => {
    if (!manageProd || media.kind !== 'image') return;
    try {
      await savePrimaryImage(media.url);
      toast.push('Photo principale mise à jour.', 'success');
    } catch (error) {
      console.error('Primary image update failed:', error);
      toast.push('Impossible de définir cette photo comme image principale.', 'error');
    }
  };

  const handleDeleteMedia = async (m: ProductMedia) => {
    if (!manageProd) return;
    try {
      if (m.url.includes('/storage/v1/object/public/')) {
        await deleteUploadedMedia(m.url);
      }
      await deleteProductMedia(manageProd.id, m.id);
      const remaining = mediaList.filter((item) => item.id !== m.id);
      setMediaList(remaining);
      if (m.kind === 'image' && manageProd.primaryImageUrl === m.url) {
        const nextPrimary = remaining.find((item) => item.kind === 'image')?.url;
        await savePrimaryImage(nextPrimary);
      }
      await load();
      toast.push('Média supprimé.', 'success');
    } catch (error) {
      console.error('Media deletion failed:', error);
      toast.push('Erreur lors de la suppression du média.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Produits & Médias</h1>
          <p className="text-sm text-[#A5ABB0] mt-1">
            Créez vos fiches, gérez les variantes et téléversez photos ou vidéos directement depuis votre téléphone.
          </p>
        </div>
        <Button onClick={openCreate}>
          <PlusIcon size={17} />
          Nouveau produit
        </Button>
      </div>

      {loading ? (
        <div className="text-sm text-[#A5ABB0]">Chargement du catalogue...</div>
      ) : products.length === 0 ? (
        <div className="bg-[#202429] border border-[#343A40] rounded-lg p-10 text-center text-sm text-[#A5ABB0]">
          Aucun produit enregistré. Cliquez sur « Nouveau produit » pour créer la première fiche du catalogue.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {products.map((product) => (
              <article key={product.id} className="rounded-2xl border border-[#343A40] bg-[#191D21] p-4">
                <div className="flex min-w-0 gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#101214]">
                    <ImageWithFallback src={product.primaryImageUrl} alt={product.name} className="h-full w-full object-contain p-1" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-bold text-white">{product.name}</h2>
                    <p className="mt-1 truncate text-xs text-[#8E989F]">{product.categoryName || product.categoryId}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="text-sm font-extrabold tabular-nums text-white">{formatMoney(product.priceCents, currency, language)}</span>
                      <span className="text-xs tabular-nums text-[#A5ABB0]">Stock : {product.totalStock}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void togglePublish(product)}
                    aria-label={product.status === 'published' ? 'Dépublier le produit' : 'Publier le produit'}
                    className={`h-fit shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${product.status === 'published' ? 'bg-[#4BBF83]/10 text-[#4BBF83]' : product.status === 'draft' ? 'bg-[#E5B64A]/10 text-[#E5B64A]' : 'bg-white/10 text-[#A5ABB0]'}`}
                  >
                    {product.status === 'published' ? 'Publié' : product.status === 'draft' ? 'Brouillon' : 'Archivé'}
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button size="sm" onClick={() => void openManage(product)}>Variantes & médias</Button>
                  <Button size="sm" variant="secondary" onClick={() => openEdit(product)}>Modifier</Button>
                  <Button size="sm" variant="ghost" onClick={() => void handleDuplicate(product)}>Dupliquer</Button>
                  <Button size="sm" variant="danger" onClick={() => void handleDelete(product)}>Supprimer</Button>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-lg border border-[#343A40] bg-[#202429] md:block">
          <table className="w-full text-sm text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#343A40] text-xs text-[#A5ABB0]">
                <th className="py-3 px-4 font-medium">Produit</th>
                <th className="py-3 px-3 font-medium">Catégorie</th>
                <th className="py-3 px-3 font-medium">Statut</th>
                <th className="py-3 px-3 font-medium text-right">Prix</th>
                <th className="py-3 px-3 font-medium text-right">Stock</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[#343A40]/60 last:border-b-0 hover:bg-[#101214]/40">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded overflow-hidden bg-[#101214] shrink-0">
                        <ImageWithFallback src={p.primaryImageUrl} alt={p.name} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F5F5F5] truncate">{p.name}</div>
                        <div className="text-xs text-[#A5ABB0]">{p.proteinGramsPerServing}g prot.</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#A5ABB0]">{p.categoryName || p.categoryId}</td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      onClick={() => void togglePublish(p)}
                      className={`text-xs font-medium cursor-pointer hover:underline ${
                        p.status === 'published' ? 'text-[#38B879]' : 'text-[#A5ABB0]'
                      }`}
                    >
                      {p.status === 'published' ? 'Publié' : p.status === 'draft' ? 'Brouillon' : 'Archivé'}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums">
                    {formatMoney(p.priceCents, currency, language)}
                  </td>
                  <td className={`py-3 px-3 text-right tabular-nums ${p.totalStock === 0 ? 'text-[#E35D5B]' : 'text-[#F5F5F5]'}`}>
                    {p.totalStock}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="secondary" size="sm" onClick={() => void openManage(p)}>
                        Variantes & médias
                      </Button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label="Modifier"
                        className="w-9 h-9 inline-flex items-center justify-center text-[#A5ABB0] hover:text-[#F5F5F5] cursor-pointer"
                      >
                        <EditIcon size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(p)}
                        aria-label="Dupliquer"
                        className="text-xs px-2 text-[#A5ABB0] hover:text-[#C8FF3D] cursor-pointer"
                      >
                        Dup.
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p)}
                        aria-label="Supprimer"
                        className="w-9 h-9 inline-flex items-center justify-center text-[#A5ABB0] hover:text-[#E35D5B] cursor-pointer"
                      >
                        <DeleteIcon size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}

      {/* Create / Edit Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier ${editing.name}` : 'Créer un produit'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Famille de produits" value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value as Product['productType'] })}>
              <option value="nutrition">Nutrition sportive</option><option value="accessory">Accessoires sportifs</option><option value="clothing">Vêtements sportifs</option><option value="footwear">Chaussures sportives</option><option value="equipment">Matériel sportif</option>
            </Select>
            <Input
              label="Nom du produit"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })}
              required
            />
            <Input label="Prix (HTG)" type="number" min="0.01" step="0.01" placeholder="Ex. 2500" value={form.priceHtg} onChange={(e) => setForm({ ...form, priceHtg: e.target.value })} required />
            <Select label="Catégorie" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
              <option value="">Choisir une catégorie</option>
              {selectableCategories.map((c) => <option key={c.id} value={c.id}>{c.name}{!c.isActive ? ' · inactive' : ''}</option>)}
            </Select>
            <Select label="Marque" value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })} required>
              <option value="">Choisir une marque</option>
              {selectableBrands.map((b) => <option key={b.id} value={b.id}>{b.name}{!b.isActive ? ' · inactive' : ''}</option>)}
            </Select>
          </div>

          <section className="space-y-3 rounded-lg border border-[#343A40] bg-[#101214] p-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F5F5]">Photo du produit</h3>
              <p className="mt-1 text-xs text-[#A5ABB0]">Prends une photo ou choisis une image dans ta galerie. Aucune URL à saisir.</p>
            </div>
            {coverImageFile ? (
              <div className="flex items-center gap-3">
                <img src={coverPreviewUrl || undefined} alt="Aperçu de la photo choisie" className="h-20 w-20 rounded-md object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm text-white">{coverImageFile.name}</p><p className="text-xs text-[#A5ABB0]">{(coverImageFile.size / 1024 / 1024).toFixed(2)} Mo</p></div>
                <button type="button" onClick={() => setCoverImageFile(null)} className="text-sm text-[#E35D5B]">Retirer</button>
              </div>
            ) : form.primaryImageUrl ? (
              <div className="flex items-center gap-3"><ImageWithFallback src={form.primaryImageUrl} alt={form.name || 'Photo du produit'} className="h-20 w-20 rounded-md object-cover" /><span className="text-xs text-[#A5ABB0]">Photo actuelle</span></div>
            ) : <p className="text-xs text-[#818A91]">Aucune photo sélectionnée (facultatif).</p>}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-[#C8FF3D] px-4 text-sm font-semibold text-[#101214]">Choisir une photo<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(e) => { const selected=e.target.files?.[0]; if(selected) setCoverImageFile(selected); e.target.value=''; }} /></label>
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-[#343A40] px-4 text-sm font-semibold text-white">Prendre une photo<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { const selected=e.target.files?.[0]; if(selected) setCoverImageFile(selected); e.target.value=''; }} /></label>
            </div>
          </section>

          {(categories.filter((category) => category.isActive).length === 0 || brands.filter((brand) => brand.isActive).length === 0) && (
            <div className="rounded-xl border border-[#E5B64A]/25 bg-[#E5B64A]/[0.06] p-3 text-xs leading-5 text-[#D9DEE1]">
              Ajoutez au moins une catégorie et une marque avant de publier une fiche.
              <button type="button" onClick={() => { setModalOpen(false); navigate('/admin/parametres'); }} className="ml-2 font-bold text-[#C8FF3D] underline underline-offset-2">Gérer les catégories et marques</button>
            </div>
          )}

          <details className="rounded-lg border border-[#343A40] bg-[#101214]">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-[#F5F5F5]">Informations supplémentaires (facultatif)</summary>
            <div className="space-y-4 border-t border-[#343A40] p-4">
              <Input label="Ancien prix (HTG)" type="number" min="0" step="0.01" placeholder="Facultatif" value={form.compareAtHtg} onChange={(e) => setForm({ ...form, compareAtHtg: e.target.value })} />
              <Input label="Sous-titre" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Protéines (g)" type="number" min="0" step="0.1" placeholder="Facultatif" value={form.proteinGramsPerServing} onChange={(e) => setForm({ ...form, proteinGramsPerServing: e.target.value })} />
                <Input label="Taille de portion (g)" type="number" min="1" step="0.1" placeholder="Facultatif" value={form.servingSizeGrams} onChange={(e) => setForm({ ...form, servingSizeGrams: e.target.value })} />
                <Input label="Calories" type="number" min="0" placeholder="Facultatif" value={form.caloriesPerServing} onChange={(e) => setForm({ ...form, caloriesPerServing: e.target.value })} />
                <Input label="Glucides (g)" type="number" min="0" step="0.1" placeholder="Facultatif" value={form.carbsGramsPerServing} onChange={(e) => setForm({ ...form, carbsGramsPerServing: e.target.value })} />
                <Input label="Lipides (g)" type="number" min="0" step="0.1" placeholder="Facultatif" value={form.fatGramsPerServing} onChange={(e) => setForm({ ...form, fatGramsPerServing: e.target.value })} />
                <Input label="Sucres (g)" type="number" min="0" step="0.1" placeholder="Facultatif" value={form.sugarGramsPerServing} onChange={(e) => setForm({ ...form, sugarGramsPerServing: e.target.value })} />
                <Input label="BCAA (g)" type="number" min="0" step="0.1" placeholder="Facultatif" value={form.bcaaGramsPerServing} onChange={(e) => setForm({ ...form, bcaaGramsPerServing: e.target.value })} />
                <Input label="Portions par pot" type="number" min="0" placeholder="Facultatif" value={form.servingsCount} onChange={(e) => setForm({ ...form, servingsCount: e.target.value })} />
              </div>
              <Textarea label="Ingrédients" value={form.ingredients} onChange={(e) => setForm({ ...form, ingredients: e.target.value })} />
              <Input label="Allergènes" value={form.allergens} onChange={(e) => setForm({ ...form, allergens: e.target.value })} />
              <Textarea label="Conseils d'utilisation" value={form.usageDirections} onChange={(e) => setForm({ ...form, usageDirections: e.target.value })} />
              <Input label="Fabricant" value={form.manufacturerInfo} onChange={(e) => setForm({ ...form, manufacturerInfo: e.target.value })} />
              <Input label="Slug URL" value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} />
            </div>
          </details>

          <div className="space-y-3">
            <Select label="Statut" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}>
              <option value="draft">Brouillon</option>
              <option value="published">Publié</option>
              <option value="archived">Archivé</option>
            </Select>
            <div className="flex flex-wrap gap-5 text-sm">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-[#C8FF3D]" />Mis en avant</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isBestSeller} onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })} className="accent-[#C8FF3D]" />Sélection du vendeur</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} className="accent-[#C8FF3D]" />Nouveauté</label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-[#343A40]">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Annuler</Button>
            <Button type="submit" loading={saving}>Enregistrer le produit</Button>
          </div>
        </form>
      </Modal>

      {/* Variants & Native Mobile Media Upload Modal */}
      <Modal
        open={Boolean(manageProd)}
        onClose={() => setManageProd(null)}
        title={manageProd ? `Variantes & Médias — ${manageProd.name}` : ''}
        maxWidthClass="max-w-4xl"
      >
        {manageProd && (
          <div className="space-y-8">
            {/* Native Media Uploader (Android / iOS / Desktop) */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-[#F5F5F5]">Photos & Vidéos du produit</h3>
              <div className="flex flex-wrap gap-3">
                <label className="h-12 px-4 rounded-md bg-[#C8FF3D] text-[#101214] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:bg-[#d4ff63]">
                  <ImageUploadIcon size={18} />
                  <span>Ajouter une photo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                <label className="h-12 px-4 rounded-md border border-[#343A40] bg-[#101214] text-sm font-semibold text-[#F5F5F5] inline-flex items-center gap-2 cursor-pointer hover:border-[#C8FF3D]">
                  <ImageUploadIcon size={18} />
                  <span>Prendre une photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                <label className="h-12 px-4 rounded-md bg-[#101214] border border-[#343A40] text-[#F5F5F5] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:border-[#C8FF3D]">
                  <VideoUploadIcon size={18} />
                  <span>Ajouter une vidéo</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <p className="text-xs text-[#A5ABB0]">
                Sélection directe depuis la galerie ou l’appareil photo mobile (JPG, PNG, WebP, GIF, MP4, WebM, MOV — max 50 Mo).
              </p>

              {uploadPct !== null && (
                <div className="space-y-1.5">
                  <div className="text-xs text-[#C8FF3D] tabular-nums">Téléversement : {uploadPct}%</div>
                  <div className="w-full h-2 bg-[#101214] rounded overflow-hidden">
                    <div className="h-full bg-[#C8FF3D] transition-all" style={{ width: `${uploadPct}%` }} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {mediaList.map((m) => (
                  <div key={m.id} className="relative bg-[#101214] border border-[#343A40] rounded-md overflow-hidden aspect-square">
                    {m.kind === 'video' ? (
                      <video src={m.url} controls muted playsInline preload="metadata" className="h-full w-full bg-black object-contain" />
                    ) : (
                      <ImageWithFallback src={m.url} alt={m.alt || manageProd.name} />
                    )}
                    {m.kind === 'image' && (
                      <button
                        type="button"
                        aria-pressed={manageProd.primaryImageUrl === m.url}
                        disabled={manageProd.primaryImageUrl === m.url}
                        onClick={() => void handleSetPrimaryImage(m)}
                        className="absolute bottom-2 left-2 rounded-md border border-white/15 bg-black/80 px-2.5 py-2 text-[10px] font-bold text-white disabled:border-[#C8FF3D]/50 disabled:text-[#C8FF3D]"
                      >
                        {manageProd.primaryImageUrl === m.url ? 'Photo principale' : 'Définir principale'}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Supprimer ce média"
                      onClick={() => void handleDeleteMedia(m)}
                      className="absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-black/80 text-[#E35D5B] focus-visible:outline-2 focus-visible:outline-[#C8FF3D]"
                    >
                      <DeleteIcon size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Variants */}
            <section className="space-y-4 pt-6 border-t border-[#343A40]">
              <h3 className="text-sm font-bold text-[#F5F5F5]">Variantes enregistrées ({variants.length})</h3>
              <div className="space-y-2">
                {variants.map((v) => (
                  <div key={v.id} className="bg-[#101214] border border-[#343A40] rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <span className="font-semibold text-[#F5F5F5]">{v.formatLabel} · {v.flavorLabel}</span>
                      <span className="text-xs text-[#A5ABB0] ml-2 tabular-nums">{v.sku}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular-nums font-medium">{formatMoney(v.priceCents, currency, language)}</span>
                      <span className={`text-xs tabular-nums ${v.stockQuantity <= v.lowStockThreshold ? 'text-[#E35D5B]' : 'text-[#38B879]'}`}>
                        Stock : {v.stockQuantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Supprimer la variante"
                        onClick={async () => {
                          await deleteProductVariant(manageProd.id, v.id);
                          setVariants((prev) => prev.filter((x) => x.id !== v.id));
                          await Promise.all([load(), refreshCatalog()]);
                        }}
                        className="text-[#A5ABB0] hover:text-[#E35D5B] cursor-pointer"
                      >
                        <DeleteIcon size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddVariant} className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3">
                <Input label="SKU" value={varForm.sku} onChange={(e) => setVarForm({ ...varForm, sku: e.target.value })} placeholder="JUMO-ISO-1K-FRA" required />
                <Input label={manageProd?.productType === 'clothing' ? 'Taille' : manageProd?.productType === 'footwear' ? 'Pointure' : 'Format / modèle'} value={varForm.formatLabel} onChange={(e) => setVarForm({ ...varForm, formatLabel: e.target.value })} required />
                <Input label={manageProd?.productType === 'clothing' || manageProd?.productType === 'footwear' ? 'Couleur' : 'Saveur / caractéristique'} value={varForm.flavorLabel} onChange={(e) => setVarForm({ ...varForm, flavorLabel: e.target.value })} required />
                <Input label="Prix de la variante (HTG)" type="number" min="0.01" step="0.01" placeholder="Ex. 2500" value={varForm.priceHtg} onChange={(e) => setVarForm({ ...varForm, priceHtg: e.target.value })} required />
                <Input label="Stock initial" type="number" min="0" step="1" placeholder="0" value={varForm.stockQuantity} onChange={(e) => setVarForm({ ...varForm, stockQuantity: e.target.value })} required />
                <Input label="Seuil alerte" type="number" min="0" step="1" placeholder="0" value={varForm.lowStockThreshold} onChange={(e) => setVarForm({ ...varForm, lowStockThreshold: e.target.value })} required />
                <Input label="Numéro de lot" value={varForm.batchNumber} onChange={(e) => setVarForm({ ...varForm, batchNumber: e.target.value })} />
                <Input label="Expiration" type="date" value={varForm.expiryDate} onChange={(e) => setVarForm({ ...varForm, expiryDate: e.target.value })} />
                <div className="flex items-end">
                  <Button type="submit" className="w-full">Ajouter la variante</Button>
                </div>
              </form>
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
};
