import BrandModelFields from '../../components/common/BrandModelFields';
import RepairProductFields, { type RepairDetails } from '../../components/repair-calculator/RepairProductFields';
import { getCurrencyCode } from '@/utils/regionalRuntime';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useCallback, useEffect, useRef, type DragEvent } from 'react';
import { compressImageToWebP } from '../../utils/compressImage';
import { useNavigate } from 'react-router-dom';
import useOrgFeatures from '../../hooks/useOrgFeatures';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Image,
  Star,
  X,
  ChevronDown,
  ChevronUp,
  Package,
  DollarSign,
  Tag,
  Layers,
  BarChart2,
  Upload,
  Link,
  Wrench,
  ScanLine,
  Loader2,
  Smartphone,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useProduct } from '../../hooks/useProduct';
import { useInventory } from '../../hooks/useInventory';
import { useCanViewProductCost } from '../../hooks/useCanViewProductCost';
import useWarranty, { type WarrantyCoverageItem } from '../../hooks/useWarranty';
import WarrantyCoverageFields from '../../components/organizationadmin/products/WarrantyCoverageFields';
import VariantBatchBuilder, { type VariantDraft } from '../../components/organizationadmin/products/VariantBatchBuilder';
import { variantCombinationKey } from '../../utils/variantCombinations';
import useBarcode from '../../hooks/useBarcode';
import BarcodeScannerModal from '../../components/common/BarcodeScannerModal';
import { planAutofill, lookupSourceLabel } from '../../lib/productAutofill';
import AsyncSearchSelect from '../../components/common/AsyncSearchSelect';
import useAiVision from '../../hooks/useAiVision';
import { useProductCategory } from '../../hooks/useProductCategory';
import { toCategoryOptions } from '../../utils/productListFilters';
import { formatCurrency } from '../../utils/currency';
import { useProductVariantType } from '../../hooks/useProductVariantType';
import { useLocation } from '../../hooks/useLocation';
import type { ProductVariantType } from '../../hooks/useProductVariantType';
import {
  SELL_BY_DEFAULTS,
  SELL_BY_LABELS,
  UNITS_FOR_SELL_BY,
  type SellBy,
  type UnitOfMeasure,
} from '../../utils/qty';

// ─── Types ────────────────────────────────────────────────────────────────────

interface VariantRow {
  id: string;                    // local temp id
  attrValues: Record<string, string>;
  unitPrice: string;
  costPrice: string;
  wholesalePrice: string;
  sku: string;
  initQty: string;
  locationId: string;
  images: ImageEntry[];          // variant-specific images
  primaryImageId: string | null; // which image is primary
}

interface ImageEntry {
  id: string;
  url: string;
  preview: string;       // same as url for URL entries; objectURL while uploading
  isLocal: boolean;      // true = not yet persisted to backend
  isUploading?: boolean; // true = currently being compressed + uploaded
}

interface Location {
  id: string;
  name: string;
  code?: string;
  type?: string;
}

interface Category {
  id: string;
  name: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2, 9);

const SECTION_IDS = ['basic', 'pricing', 'warranty', 'images', 'inventory', 'variants'] as const;
type SectionId = (typeof SECTION_IDS)[number];

const SECTION_LABELS: Record<SectionId, { label: string; icon: React.ReactNode }> = {
  basic:     { label: 'Basic Info',   icon: <Package className="w-4 h-4" /> },
  pricing:   { label: 'Pricing',      icon: <DollarSign className="w-4 h-4" /> },
  warranty:  { label: 'Warranty',     icon: <Shield className="w-4 h-4" /> },
  images:    { label: 'Images',       icon: <Image className="w-4 h-4" /> },
  inventory: { label: 'Inventory',    icon: <BarChart2 className="w-4 h-4" /> },
  variants:  { label: 'Variants',     icon: <Layers className="w-4 h-4" /> },
};

// ─── Shared form sub-components (module-level to avoid focus loss on re-render) ─

export const inputCls =
  'w-full px-3 py-2 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent';

export const Field = ({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export const Section = ({
  id,
  collapsed,
  onToggle,
  children,
}: {
  id: SectionId;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) => {
  const { label, icon } = SECTION_LABELS[id];
  return (
    <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/30 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/30 transition-colors"
      >
        <div className="flex items-center gap-2.5 font-semibold text-gray-800">
          <span className="text-orange-500">{icon}</span>
          {label}
        </div>
        {collapsed ? (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        )}
      </button>
      {!collapsed && (
        <div className="px-5 pb-5 border-t border-white/20">{children}</div>
      )}
    </div>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

/** The signed-in branch's location id when on a branch page (not /superadmin). */
function currentBranchLocationId(): string | null {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/superadmin')) return null;
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null');
    return u?.locationId || u?.branchId || null;
  } catch {
    return null;
  }
}

export default function AddProductPage() {
  const { warrantyEnabled } = useOrgFeatures();
  const { createInventory } = useInventory();
  const navigate = useNavigate();
  const productHook = useProduct();
  const { uploadProductImages } = productHook;
  const categoryHook = useProductCategory();
  const variantTypeHook = useProductVariantType();
  const locationHook = useLocation();
  const canViewProductCost = useCanViewProductCost();
  const { lookupBarcodeForProduct, lookingUp: barcodeLookingUp } = useBarcode();
  const { analyzeProduct, loading: aiAnalyzing } = useAiVision();
  const aiAnalyzeInputRef = useRef<HTMLInputElement>(null);

  // ── Warranty coverage vocabulary ─────────────────────────────────────────────
  const warrantyHook = useWarranty();
  const warrantyHookRef = useRef(warrantyHook);
  warrantyHookRef.current = warrantyHook;

  useEffect(() => {
    if (!warrantyEnabled) return;
    let cancelled = false;
    (async () => {
      setLoadingCoverageItems(true);
      const res = await warrantyHookRef.current.getCoverageItems();
      if (!cancelled && Array.isArray(res?.data)) {
        setCoverageItems(res!.data as WarrantyCoverageItem[]);
      }
      setLoadingCoverageItems(false);
    })();
    return () => { cancelled = true; };
  }, [warrantyEnabled]);

  const handleCoverageToggle = useCallback((itemId: string, stance: 'INCLUDED' | 'EXCLUDED') => {
    setCoverageSelections(prev => {
      const next = { ...prev };
      if (next[itemId] === stance) delete next[itemId];
      else next[itemId] = stance;
      return next;
    });
  }, []);

  // ── Barcode scan ─────────────────────────────────────────────────────────────
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // ── Reference data ──────────────────────────────────────────────────────────
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [variantTypes, setVariantTypes] = useState<ProductVariantType[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);

  // ── Section collapse state ───────────────────────────────────────────────────
  const [collapsed, setCollapsed] = useState<Record<SectionId, boolean>>({
    basic: false, pricing: false, warranty: false, images: false, inventory: true, variants: false,
  });

  // ── Basic Info ───────────────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [author, setAuthor] = useState('');
  const [model, setModel] = useState('');
  const [repairDetails, setRepairDetails] = useState<RepairDetails>({ isPart: new URLSearchParams(window.location.search).get('repairPart') === '1' });
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  // ── Pricing ──────────────────────────────────────────────────────────────────
  const [unitPrice, setUnitPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  // Warranty. Shown only when the organization has the warranty feature on
  // these fields are what the warranty card is later built from, so offering
  // them to an organization that cannot issue cards is just clutter.
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [warrantyType, setWarrantyType] = useState('STANDARD');
  const [warrantyTerms, setWarrantyTerms] = useState('');
  const [warrantyCoverage, setWarrantyCoverage] = useState('');
  const [warrantyExclusions, setWarrantyExclusions] = useState('');
  // Provider / DOA / claim-limit / structured coverage   see WarrantyCoverageFields.
  const [warrantyProviderField, setWarrantyProviderField] = useState('');
  const [doaDays, setDoaDays] = useState('');
  const [doaAction, setDoaAction] = useState('');
  const [claimLimit, setClaimLimit] = useState('');
  const [coverageItems, setCoverageItems] = useState<WarrantyCoverageItem[]>([]);
  const [loadingCoverageItems, setLoadingCoverageItems] = useState(false);
  const [coverageSelections, setCoverageSelections] = useState<Record<string, 'INCLUDED' | 'EXCLUDED'>>({});
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');

  // ── Images ───────────────────────────────────────────────────────────────────
  const [images, setImages] = useState<ImageEntry[]>([]);
  const [primaryImageId, setPrimaryImageId] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Inventory ────────────────────────────────────────────────────────────────
  const [minStockLevel, setMinStockLevel] = useState('');
  const [maxStockLevel, setMaxStockLevel] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');
  const [reorderQuantity, setReorderQuantity] = useState('');
  // Initial stock for a simple (non-variant) product
  const [initialStockQty, setInitialStockQty] = useState('');
  const [initialStockLocationId, setInitialStockLocationId] = useState('');

  // ── Product type ──────────────────────────────────────────────────────────────
  const [isService, setIsService] = useState(false);
  const [requiresUsedProducts, setRequiresUsedProducts] = useState(false);
  const [isMadeToOrder, setIsMadeToOrder] = useState(false);
  // Laptops / phones: one serial per unit, checked at receiving and at the till
  const [trackSerials, setTrackSerials] = useState(false);
  /** Default on  hide from org website without removing from POS. */
  const [showOnWebsite, setShowOnWebsite] = useState(true);
  /** Default off  opt into public website Featured section. */
  const [featuredOnWebsite, setFeaturedOnWebsite] = useState(false);
  const [isReload, setIsReload] = useState(false);
  const [sellBy, setSellBy] = useState<SellBy>('UNIT');
  const [unitOfMeasure, setUnitOfMeasure] = useState<UnitOfMeasure>('PCS');
  const [qtyStep, setQtyStep] = useState('1');
  const [minSaleQty, setMinSaleQty] = useState('1');
  const [qtyDecimals, setQtyDecimals] = useState('0');

  const applySellBy = (next: SellBy) => {
    setSellBy(next);
    const d = SELL_BY_DEFAULTS[next];
    setUnitOfMeasure(d.unitOfMeasure);
    setQtyStep(String(d.qtyStep));
    setMinSaleQty(String(d.minSaleQty));
    setQtyDecimals(String(d.qtyDecimals));
  };

  // ── Variants ─────────────────────────────────────────────────────────────────
  const [hasVariants, setHasVariants] = useState(false);
  const [selectedTypeIds, setSelectedTypeIds] = useState<string[]>([]);
  const [variantRows, setVariantRows] = useState<VariantRow[]>([]);

  // ── Submission state ─────────────────────────────────────────────────────────
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── Load reference data ──────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const [vtRes, locRes] = await Promise.all([
        variantTypeHook.getAllVariantTypes({ isActive: true }),
        locationHook.getAllLocations(),
      ]);
      if (vtRes?.data)  setVariantTypes(Array.isArray(vtRes.data) ? (vtRes.data as ProductVariantType[]) : []);
      if (locRes?.data) {
        const raw = locRes.data as unknown;
        let locList: Location[] = [];
        if (Array.isArray(raw)) locList = raw as Location[];
        else if ((raw as any)?.locations && Array.isArray((raw as any).locations)) {
          locList = (raw as any).locations as Location[];
        }
        setLocations(locList);
        // Default initial-stock location: on a BRANCH page, that branch (so the
        // new product shows in this branch's list); otherwise a warehouse, else
        // the first location.
        const warehouse = locList.find(
          (l) => (((l as any).locationType || (l as any).type || '') as string).toUpperCase() === 'WAREHOUSE'
        );
        const activeBranchId = currentBranchLocationId();
        const activeBranch = activeBranchId ? locList.find((l) => (l as any).id === activeBranchId) : undefined;
        setInitialStockLocationId(activeBranch?.id || warehouse?.id || locList[0]?.id || '');
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Derived ──────────────────────────────────────────────────────────────────
  const selectedTypes = variantTypes.filter(vt => selectedTypeIds.includes(vt.id));

  const searchCategories = useCallback(async (search: string) => {
    const q = search.trim();
    if (!q) return [];
    const response = await categoryHook.getAllCategories({
      search: q,
      limit: 20,
      isActive: true,
      sortBy: 'name',
      sortOrder: 'asc',
    });
    return toCategoryOptions(response?.data);
  }, [categoryHook]);

  // ─── Section helpers ─────────────────────────────────────────────────────────
  const toggle = (id: SectionId) =>
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }));

  // ─── Tag helpers ─────────────────────────────────────────────────────────────
  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim().replace(/,$/, '');
      if (newTag && !tags.includes(newTag)) setTags(prev => [...prev, newTag]);
      setTagInput('');
    }
  };
  const removeTag = (t: string) => setTags(prev => prev.filter(x => x !== t));

  const addImageFromUrl = useCallback((url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    try {
      new URL(trimmed);
    } catch {
      return;
    }
    setImages(prev => {
      if (prev.length >= 5) return prev;
      if (prev.some(img => img.url === trimmed)) return prev;
      const entry: ImageEntry = { id: uid(), url: trimmed, preview: trimmed, isLocal: false };
      if (!primaryImageId) setPrimaryImageId(entry.id);
      return [...prev, entry];
    });
  }, [primaryImageId]);

  const applyBarcodeLookup = useCallback(
    async (rawValue: string) => {
      const value = rawValue.trim();
      if (!value) return;

      setBarcode(value);
      const result = await lookupBarcodeForProduct(value);
      if (!result) {
        toast.error('Could not look up barcode');
        return;
      }

      setBarcode(result.barcode);

      if (result.source === 'catalog' && result.catalogMatches.length > 0) {
        const match = result.catalogMatches[0];
        toast.error(
          `Barcode already used by "${match.name}" (${match.productCode}). Fields prefilled for reference   edit before saving or open the existing product.`,
          { duration: 6000 }
        );
        setName(match.name);
        if (match.brand) setBrand(match.brand);
        if (match.model) setModel(match.model);
        if (match.sku) setSku(match.sku);
        if (match.unitPrice > 0) setUnitPrice(String(match.unitPrice));
        setCollapsed(prev => ({ ...prev, basic: false, pricing: false }));
        return;
      }

      if (result.source === 'external' && result.suggestion) {
        const s = result.suggestion;

        // Precedence: user-entered value > existing product data > external API.
        // planAutofill only returns fields that are currently empty, so nothing
        // the user already typed is ever replaced.
        const plan = planAutofill(
          {
            name,
            brand,
            model,
            description,
            categoryId,
            hasImage: images.length > 0,
          },
          {
            name: s.name,
            brand: s.brand,
            // The pack size ("330 ml") is the closest thing a food database has
            // to a model, but only when the provider gave no model of its own.
            model: s.model ?? s.quantity,
            description: s.description,
            // Only ever an id the backend matched to an EXISTING category of
            // this organization   never a raw external category string.
            categoryId: s.categoryId,
            imageUrl: s.imageUrl,
          }
        );

        if (plan.apply.name !== undefined) setName(plan.apply.name);
        if (plan.apply.brand !== undefined) setBrand(plan.apply.brand);
        if (plan.apply.model !== undefined) setModel(plan.apply.model);
        if (plan.apply.description !== undefined) setDescription(plan.apply.description);
        if (plan.apply.categoryId !== undefined) setCategoryId(plan.apply.categoryId);
        if (plan.apply.imageUrl !== undefined) addImageFromUrl(plan.apply.imageUrl);

        setCollapsed(prev => ({
          ...prev,
          basic: false,
          images: plan.apply.imageUrl ? false : prev.images,
        }));

        const via = lookupSourceLabel(result.lookup?.source);
        if (plan.filled.length === 0) {
          toast.success(`Found in ${via}   your entered details were kept`);
        } else {
          toast.success(
            `Filled from ${via}: ${plan.filled.join(', ')}` +
              (plan.skipped.length > 0 ? ` (kept your ${plan.skipped.join(', ')})` : ''),
            { duration: 5000 }
          );
        }
        return;
      }

      toast.success('Product not found   you can enter product details manually');
    },
    [
      lookupBarcodeForProduct,
      addImageFromUrl,
      name,
      brand,
      model,
      description,
      categoryId,
      images,
    ]
  );

  const handleBarcodeScan = useCallback(
    async (value: string) => {
      setShowBarcodeScanner(false);
      await applyBarcodeLookup(value);
      barcodeInputRef.current?.focus();
    },
    [applyBarcodeLookup]
  );

  // ─── Image helpers ────────────────────────────────────────────────────────────
  const addImageUrl = () => {
    if (images.length >= 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }
    const url = imageUrlInput.trim();
    if (!url) return;
    try { new URL(url); } catch { toast.error('Please enter a valid URL'); return; }
    const entry: ImageEntry = { id: uid(), url, preview: url, isLocal: false };
    setImages(prev => {
      if (prev.length >= 5) return prev;
      const next = [...prev, entry];
      if (!primaryImageId) setPrimaryImageId(entry.id);
      return next;
    });
    setImageUrlInput('');
  };

  const applyAiProductResult = (result: {
    name: string;
    brand: string | null;
    model: string | null;
    description: string | null;
  }) => {
    if (result.name) setName(result.name);
    if (result.brand) setBrand(result.brand);
    if (result.model) setModel(result.model);
    if (result.description) setDescription(result.description);
    setCollapsed((prev) => ({ ...prev, basic: false }));
    toast.success('Product fields filled from AI  review before saving');
  };

  const runAiAnalyzeOnFile = async (file: File) => {
    try {
      const result = await analyzeProduct(file);
      applyAiProductResult(result);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'AI analyze failed');
    }
  };

  const handleAnalyzeWithAi = async () => {
    const img = images.find((i) => i.id === primaryImageId) || images[0];
    if (img?.preview || img?.url) {
      try {
        const src = img.url || img.preview;
        const res = await fetch(src);
        const blob = await res.blob();
        const file = new File([blob], 'product-photo.jpg', {
          type: blob.type || 'image/jpeg',
        });
        await runAiAnalyzeOnFile(file);
        return;
      } catch {
        /* fall through to file picker */
      }
    }
    aiAnalyzeInputRef.current?.click();
  };

  const handleFileDrop = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const available = 5 - images.length;
    if (available <= 0) {
      toast.error('Maximum 5 images allowed');
      return;
    }
    const incoming = Array.from(files)
      .filter(f => f.type.startsWith('image/'))
      .slice(0, available);
    if (incoming.length === 0) return;

    // Add placeholder entries immediately so the user sees previews while uploading
    const placeholders: ImageEntry[] = incoming.map(f => ({
      id: uid(),
      url: '',
      preview: URL.createObjectURL(f),
      isLocal: true,
      isUploading: true,
    }));
    setImages(prev => {
      const next = [...prev, ...placeholders];
      if (!primaryImageId) setPrimaryImageId(placeholders[0].id);
      return next;
    });

    try {
      // Compress client-side (Canvas → WebP, ≤2 MB) then upload to ImageKit via backend
      const compressed = await Promise.all(incoming.map(f => compressImageToWebP(f)));
      const urls = await uploadProductImages(compressed);

      // Replace placeholder entries with real CDN URLs
      setImages(prev =>
        prev.map(img => {
          const idx = placeholders.findIndex(p => p.id === img.id);
          if (idx === -1 || urls[idx] === undefined) return img;
          URL.revokeObjectURL(img.preview);
          return { ...img, url: urls[idx], preview: urls[idx], isLocal: false, isUploading: false };
        })
      );
    } catch {
      toast.error('Failed to upload image(s). Please try again.');
      setImages(prev => {
        const ids = new Set(placeholders.map(p => p.id));
        prev.filter(img => ids.has(img.id)).forEach(img => URL.revokeObjectURL(img.preview));
        return prev.filter(img => !ids.has(img.id));
      });
    }
  }, [images.length, primaryImageId, uploadProductImages]);

  const onDragOver = (e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = () => setIsDragOver(false);
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileDrop(e.dataTransfer.files);
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const next = prev.filter(img => img.id !== id);
      if (primaryImageId === id) setPrimaryImageId(next[0]?.id ?? null);
      return next;
    });
  };

  // ─── Variant type toggle ──────────────────────────────────────────────────────
  const toggleVariantType = (id: string) => {
    setSelectedTypeIds(prev => {
      if (prev.includes(id)) {
        // Remove this type's attr from all rows
        const removed = variantTypes.find(vt => vt.id === id);
        if (removed) {
          setVariantRows(rows =>
            rows.map(r => {
              const a = { ...r.attrValues };
              delete a[removed.name];
              return { ...r, attrValues: a };
            })
          );
        }
        return prev.filter(x => x !== id);
      }
      return [...prev, id];
    });
  };

  // ─── Variant row helpers ──────────────────────────────────────────────────────
  const makeVariantRow = (patch: Partial<VariantRow> = {}): VariantRow => ({
      id: uid(),
      attrValues: {},
      unitPrice: unitPrice || '',
      costPrice: costPrice || '',
      wholesalePrice: wholesalePrice || '',
      sku: '',
      initQty: '',
      locationId: initialStockLocationId || locations[0]?.id || '',
      images: [],
      primaryImageId: null,
      ...patch,
    });

  const addVariantRow = () => {
    setVariantRows(prev => [...prev, makeVariantRow()]);
  };

  const addVariantBatch = (drafts: VariantDraft[], locationId: string) => {
    setVariantRows(prev => {
      const keys = new Set(prev.map(row => variantCombinationKey(row.attrValues)));
      const rows = drafts.filter(draft => {
        const key = variantCombinationKey(draft.attrValues);
        if (keys.has(key)) return false;
        keys.add(key);
        return true;
      }).map(draft => makeVariantRow({ ...draft, locationId }));
      return [...prev, ...rows];
    });
    setErrors({});
  };

  const updateVariantRow = (id: string, patch: Partial<VariantRow>) => {
    setVariantRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
  };

  const updateVariantAttr = (rowId: string, attrName: string, value: string) => {
    setVariantRows(prev =>
      prev.map(r =>
        r.id === rowId
          ? { ...r, attrValues: { ...r.attrValues, [attrName]: value } }
          : r
      )
    );
  };

  const removeVariantRow = (id: string) => {
    setVariantRows(prev => prev.filter(r => r.id !== id));
  };

  const removeVariantImage = (rowId: string, imgId: string) => {
    setVariantRows(prev => prev.map(r => {
      if (r.id !== rowId) return r;
      const next = r.images.filter(img => img.id !== imgId);
      return { ...r, images: next, primaryImageId: r.primaryImageId === imgId ? (next[0]?.id ?? null) : r.primaryImageId };
    }));
  };

  const handleVariantFileDrop = useCallback(async (rowId: string, files: FileList | null) => {
    if (!files) return;
    const row = variantRows.find(r => r.id === rowId);
    if (!row) return;
    const available = 5 - row.images.length;
    if (available <= 0) { toast.error('Maximum 5 images per variant'); return; }
    const incoming = Array.from(files).filter(f => f.type.startsWith('image/')).slice(0, available);
    if (incoming.length === 0) return;

    const placeholders: ImageEntry[] = incoming.map(f => ({
      id: uid(), url: '', preview: URL.createObjectURL(f), isLocal: true, isUploading: true,
    }));
    setVariantRows(prev => prev.map(r => {
      if (r.id !== rowId) return r;
      const newImages = [...r.images, ...placeholders];
      return { ...r, images: newImages, primaryImageId: r.primaryImageId ?? (placeholders[0]?.id ?? null) };
    }));

    try {
      const compressed = await Promise.all(incoming.map(f => compressImageToWebP(f)));
      const urls = await uploadProductImages(compressed);
      setVariantRows(prev => prev.map(r => {
        if (r.id !== rowId) return r;
        const updatedImages = r.images.map(img => {
          const idx = placeholders.findIndex(p => p.id === img.id);
          if (idx === -1 || urls[idx] === undefined) return img;
          URL.revokeObjectURL(img.preview);
          return { ...img, url: urls[idx], preview: urls[idx], isLocal: false, isUploading: false };
        });
        return { ...r, images: updatedImages };
      }));
    } catch {
      toast.error('Failed to upload variant image(s). Please try again.');
      setVariantRows(prev => prev.map(r => {
        if (r.id !== rowId) return r;
        const ids = new Set(placeholders.map(p => p.id));
        r.images.filter(img => ids.has(img.id)).forEach(img => URL.revokeObjectURL(img.preview));
        return { ...r, images: r.images.filter(img => !ids.has(img.id)) };
      }));
    }
  }, [variantRows, uploadProductImages]);

  // ─── Validation ───────────────────────────────────────────────────────────────
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Product name is required';
    if (!hasVariants && (!Number.isFinite(Number(initialStockQty)) || Number(initialStockQty) < 0)) errs.initialStock = 'Enter a valid opening quantity';
    if (!hasVariants && Number(initialStockQty) > 0 && !initialStockLocationId) errs.initialStock = 'Select a location for opening stock';
    if (!categoryId.trim()) errs.categoryId = 'Category is required';
    if (!unitPrice || isNaN(Number(unitPrice)) || Number(unitPrice) < 0)
      errs.unitPrice = 'Valid unit price is required';
    if (hasVariants && variantRows.length === 0)
      errs.variants = 'Add at least one variant or disable the variants toggle';
    const combinations = new Set<string>();
    if (hasVariants) variantRows.forEach((row, i) => {
      if (!row.unitPrice || !Number.isFinite(Number(row.unitPrice)) || Number(row.unitPrice) < 0)
        errs[`variant_${i}_price`] = `Variant ${i + 1}: valid unit price required`;
      if (selectedTypes.some(type => !row.attrValues[type.name]?.trim()))
        errs[`variant_${i}_details`] = 'Choose a value for every selected variant type';
      const key = variantCombinationKey(row.attrValues);
      if (combinations.has(key))
        errs[`variant_${i}_details`] = 'This combination is already added. Keep one row per combination.';
      combinations.add(key);
      const qty = Number(row.initQty);
      if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty))
        errs[`variant_${i}_stock`] = 'Initial stock must be a whole number of 0 or more';
      else if (qty > 0 && !row.locationId)
        errs[`variant_${i}_stock`] = 'Choose a location for the initial stock';
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ─── Submit ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) {
       toast.error('Please fix validation errors before saving');
      return;
    }
    setSaving(true);
    try {
      // Guard: don't submit while images are still uploading
      if (images.some(i => i.isUploading) || variantRows.some(r => r.images.some(i => i.isUploading))) {
        toast.error('Please wait for images to finish uploading');
        setSaving(false);
        return;
      }
      // Build image lists (exclude any entries that failed to upload)
      const imageUrls = images.filter(i => !i.isLocal && i.url).map(i => i.url);
      const primaryEntry = images.find(i => i.id === primaryImageId);
      const primaryUrl = primaryEntry && !primaryEntry.isLocal ? primaryEntry.url : imageUrls[0];

      // 1. Create parent product
      const parentData: Record<string, unknown> = {
        name: name.trim(),
        unitPrice: Number(unitPrice),
        ...(!isService && !isMadeToOrder && !hasVariants && Number(initialStockQty) > 0 ? { initialStock: { locationId: initialStockLocationId, quantity: Number(initialStockQty) } } : {}),
        repairDetails: { ...repairDetails, isPart: repairDetails.isPart && !isService && !isReload },
        ...(description && { description }),
        ...(categoryId && { categoryId }),
        ...(brand && { brand }),
        ...(model && { model }),
        ...(sku && { sku }),
        ...(barcode && { barcode }),
        author: author.trim() || null,
        ...(costPrice && { costPrice: Number(costPrice) }),
        // Warranty travels with the product: when one sells, the card is built
        // from exactly these values. Only sent while the feature is on, so an
        // organization with warranty off never writes warranty data by accident.
        ...(warrantyEnabled && warrantyMonths !== '' && {
          warrantyMonths: Number(warrantyMonths) || 0,
        }),
        ...(warrantyEnabled && warrantyType && { warrantyType }),
        ...(warrantyEnabled && warrantyTerms && { terms: warrantyTerms }),
        ...(warrantyEnabled && warrantyCoverage && { coverage: warrantyCoverage }),
        ...(warrantyEnabled && warrantyExclusions && { exclusions: warrantyExclusions }),
        ...(warrantyEnabled && warrantyProviderField && { warrantyProvider: warrantyProviderField }),
        ...(warrantyEnabled && doaDays !== '' && { doaDays: Number(doaDays) || 0 }),
        ...(warrantyEnabled && doaAction && { doaAction }),
        ...(warrantyEnabled && claimLimit !== '' && { claimLimit: Number(claimLimit) || 0 }),
        ...(wholesalePrice && { wholesalePrice: Number(wholesalePrice) }),
        ...(minStockLevel && { minStockLevel: Number(minStockLevel) }),
        ...(maxStockLevel && { maxStockLevel: Number(maxStockLevel) }),
        ...(reorderLevel && { reorderLevel: Number(reorderLevel) }),
        ...(reorderQuantity && { reorderQuantity: Number(reorderQuantity) }),
        ...(tags.length > 0 && { tags }),
        ...(imageUrls.length > 0 && { images: imageUrls }),
        ...(primaryUrl && { primaryImage: primaryUrl }),
        hasVariants: hasVariants && variantRows.length > 0 && !isReload,
        sellBy,
        unitOfMeasure,
        qtyStep: Number(qtyStep) || 1,
        minSaleQty: Number(minSaleQty) || 1,
        qtyDecimals: Number(qtyDecimals) || 0,
        isActive: true,
        showOnWebsite,
        featuredOnWebsite: showOnWebsite ? featuredOnWebsite : false,
        isService,
        requiresUsedProducts: !isReload && !hasVariants && requiresUsedProducts,
        isMadeToOrder: !isReload && !hasVariants && requiresUsedProducts && isMadeToOrder,
        isReload,
        trackSerials: !isService && !isReload && !requiresUsedProducts ? trackSerials : false,
        ...(hasVariants && selectedTypeIds.length > 0 && {
          customAttributes: { variantTypeIds: selectedTypeIds },
        }),
      };

      const parentRes = await productHook.createProduct(parentData as unknown as Parameters<typeof productHook.createProduct>[0]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const parentId = (parentRes as any)?.data?.id;

      if (!parentId) {
        toast.error('Failed to create product');
        setSaving(false);
        return;
      }

      // Coverage template: what this product's warranty covers, per the
      // organization's own vocabulary. Only sent when the feature is on and
      // at least one item was ticked   an untouched list means "still just
      // the free text above", exactly as every product behaved before this.
      if (warrantyEnabled && Object.keys(coverageSelections).length > 0) {
        const items = Object.entries(coverageSelections).map(([coverageItemId, stance]) => ({
          coverageItemId, stance,
        }));
        await warrantyHookRef.current.setProductCoverage(parentId, items);
      }

      // 2. Create each variant as a child product
      if (hasVariants && variantRows.length > 0) {
        for (const row of variantRows) {
          const variantName = Object.values(row.attrValues).filter(Boolean).join(' / ') || 'Variant';
          const variantImageUrls = row.images.filter(i => !i.isLocal && i.url).map(i => i.url);
          const variantPrimaryEntry = row.images.find(i => i.id === row.primaryImageId);
          const variantPrimaryUrl = (variantPrimaryEntry && !variantPrimaryEntry.isLocal) ? variantPrimaryEntry.url : variantImageUrls[0];
          const variantData = {
            name: `${name.trim()} - ${variantName}`,
            unitPrice: Number(row.unitPrice),
            ...(Number(row.initQty) > 0 ? { initialStock: { locationId: row.locationId, quantity: Number(row.initQty) } } : {}),
            ...(row.costPrice && { costPrice: Number(row.costPrice) }),
            ...(row.wholesalePrice && { wholesalePrice: Number(row.wholesalePrice) }),
            ...(row.sku && { sku: row.sku }),
            parentProductId: parentId,
            variantAttributes: row.attrValues,
            hasVariants: false,
            ...(categoryId && { categoryId }),
            ...(brand && { brand }),
            ...(model && { model }),
            isActive: true,
            ...(variantImageUrls.length > 0 && { images: variantImageUrls }),
            ...(variantPrimaryUrl && { primaryImage: variantPrimaryUrl }),
          };
          const variantRes = await productHook.createProduct(variantData);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          if (!variantRes?.success) throw new Error('Variant and opening stock could not be saved');


        }
        toast.success('Product and variants created successfully!');
      } else {
        // Add initial stock for a simple (non-variant) product
        if (parentId && !isService && !isMadeToOrder && Number(initialStockQty) === 0 && currentBranchLocationId()) {
          // Created from a branch with no opening stock: give it a 0-qty row at
          // this branch. Without one the branch's Products list (stock-based)
          // never showed the product it had just created, so nobody could
          // restock it from there.
          try {
            await createInventory({ productId: parentId, locationId: currentBranchLocationId() as string, quantity: 0 });
          } catch (invErr) {
            console.error('Failed to add product to branch list:', invErr);
          }
        }
        toast.success('Product created successfully!');
      }

      // Go to the product list, not "back": opened from a bookmark, a new tab
      // or after other navigation, -1 landed on an unrelated page.
      const path = window.location.pathname;
      navigate(
        path.startsWith('/superadmin')
          ? '/superadmin/stock/management'
          : path.replace(/\/products\/add.*$/, '/products'),
      );
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ─── Attr input renderer (same logic as ManageVariantsModal) ─────────────────
  const renderAttrInput = (vt: ProductVariantType, row: VariantRow) => {
    const val = row.attrValues[vt.name] || '';
    if (vt.inputType === 'select' && vt.options?.length) {
      return (
        <select
          value={val}
          onChange={e => updateVariantAttr(row.id, vt.name, e.target.value)}
          className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
        >
          <option value="">{vt.displayName}</option>
          {vt.options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    }
    if (vt.inputType === 'color_picker') {
      return vt.options?.length ? (
        <select
          value={val}
          onChange={e => updateVariantAttr(row.id, vt.name, e.target.value)}
          className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
        >
          <option value="">Color</option>
          {vt.options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type="text"
          value={val}
          onChange={e => updateVariantAttr(row.id, vt.name, e.target.value)}
          placeholder={vt.displayName}
          className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
        />
      );
    }
    return (
      <input
        type="text"
        value={val}
        onChange={e => updateVariantAttr(row.id, vt.name, e.target.value)}
        placeholder={vt.displayName}
        className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
      />
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen">
      {/* ── Sticky top bar ── */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-gray-900">Add New Product</h1>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Package className="w-4 h-4" />
                Save Product
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
        {/* ── Left: form sections ── */}
        <div className="flex-1 space-y-4 min-w-0">

          {/* ── Basic Info ── */}
          <Section id="basic" collapsed={collapsed.basic} onToggle={() => toggle('basic')}>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Field label="Product Name" required error={errors.name}>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Samsung Galaxy S24"
                    className={inputCls + (errors.name ? ' border-red-400' : '')}
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Description">
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Optional product description…"
                    className={inputCls + ' resize-none'}
                  />
                </Field>
              </div>
              <Field label="Category" required error={errors.categoryId}>
                <AsyncSearchSelect<Category>
                  value={selectedCategory}
                  onSelect={(cat) => {
                    setSelectedCategory(cat);
                    setCategoryId(cat?.id ?? '');
                  }}
                  fetcher={searchCategories}
                  getOptionLabel={(c) => c.name}
                  getOptionKey={(c) => c.id}
                  placeholder="Type to search category..."
                  minChars={1}
                  minCharsMessage="Type a category name to search"
                  emptyMessage="No categories found"
                  inputClassName={errors.categoryId ? 'border-red-400' : ''}
                />
              </Field>
              <Field label="Author (optional)">
                <input
                  type="text"
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                  maxLength={255}
                  placeholder="e.g. Martin Wickramasinghe"
                  className={inputCls}
                />
              </Field>
              <BrandModelFields brand={brand} model={model} onChange={(b, m) => { setBrand(b); setModel(m); }} />
              <RepairProductFields value={repairDetails} onChange={setRepairDetails} disabled={isService || isReload} />
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Product Type</label>
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-white/40 bg-white/30 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setIsService(false);
                      setIsReload(false);
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      !isService && !isReload
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'bg-white/30 backdrop-blur-sm text-gray-600 border-white/40 hover:border-orange-300'
                    }`}
                  >
                    <Package className="w-4 h-4" />
                    Physical Product
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsService(true);
                      setIsReload(false);
                      setHasVariants(false);
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      isService
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white/30 backdrop-blur-sm text-gray-600 border-white/40 hover:border-indigo-300'
                    }`}
                  >
                    <Wrench className="w-4 h-4" />
                    Service
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsService(false);
                      setIsReload(true);
                      setHasVariants(false);
                      if (!unitPrice) setUnitPrice('1');
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      isReload
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white/30 backdrop-blur-sm text-gray-600 border-white/40 hover:border-emerald-300'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    Reload
                  </button>
                  {isService && (
                    <span className="text-xs text-indigo-600 font-medium">
                      No inventory tracking   always available in POS
                    </span>
                  )}
                  {isReload && (
                    <span className="text-xs text-emerald-700 font-medium">
                      Credit balance pool   inventory amount is {getCurrencyCode()} balance
                    </span>
                  )}
                  {!isService && !isReload && (
                    <label className="flex items-center gap-2 text-sm text-gray-700 ml-auto" title="Receiving must list one serial per unit, and the POS must name the serial sold">
                      <input type="checkbox" disabled={requiresUsedProducts} checked={trackSerials} onChange={(e) => setTrackSerials(e.target.checked)} />
                      Track serial / IMEI per unit
                    </label>
                  )}
                </div>
                {!isReload && !hasVariants && <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50/70 p-3 space-y-2">
                  <label className="flex items-center gap-2 text-sm text-gray-800">
                    <input type="checkbox" checked={requiresUsedProducts} onChange={e => { setRequiresUsedProducts(e.target.checked); if (e.target.checked) setTrackSerials(false); else setIsMadeToOrder(false); }} />
                    Require used products / ingredients in Quick POS
                  </label>
                  {requiresUsedProducts && <>
                    <label className="flex items-center gap-2 text-sm text-gray-800">
                      <input type="checkbox" checked={isMadeToOrder} onChange={e => setIsMadeToOrder(e.target.checked)} />
                      Prepared when sold (deduct ingredients only)
                    </label>
                    <p className="text-xs text-gray-600">Cost price is the base cost per sold unit, excluding selected ingredients. Ingredient costs are added automatically and hidden on customer bills.</p>
                    {isMadeToOrder && <p className="text-xs text-gray-600">Base costs accrue to Production Cost Clearing; settle the actual production costs against this account to avoid charging them twice.</p>}
                  </>}
                </div>}
                <label className="mt-3 flex items-center gap-2 text-sm text-gray-700" title="When off, the product stays in POS and inventory but is hidden from your public website shop">
                  <input
                    type="checkbox"
                    checked={showOnWebsite}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setShowOnWebsite(on);
                      if (!on) setFeaturedOnWebsite(false);
                    }}
                  />
                  Show on website
                </label>
                <label className="mt-2 flex items-center gap-2 text-sm text-gray-700" title="Show this style in the public website Featured section. Requires Show on website.">
                  <input
                    type="checkbox"
                    checked={featuredOnWebsite}
                    disabled={!showOnWebsite}
                    onChange={(e) => setFeaturedOnWebsite(e.target.checked)}
                  />
                  Featured on website
                </label>
              </div>

              {!isService && !isReload && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sold by
                  </label>
                  <div className="rounded-xl border border-white/40 bg-white/30 p-3 backdrop-blur-sm">
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(SELL_BY_LABELS) as SellBy[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => applySellBy(mode)}
                          className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                            sellBy === mode
                              ? 'border-orange-500 bg-orange-500 text-white'
                              : 'border-white/40 bg-white/30 text-gray-600 hover:border-orange-300'
                          }`}
                        >
                          {SELL_BY_LABELS[mode]}
                        </button>
                      ))}
                    </div>

                    {sellBy === 'UNIT' ? (
                      <p className="mt-3 text-xs text-gray-600">
                        Stock is counted in <strong>pcs</strong> (pieces). Quantity shown in
                        inventory will look like <strong>3 pcs</strong>.
                      </p>
                    ) : (
                      <>
                        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              Unit
                            </label>
                            <select
                              value={unitOfMeasure}
                              onChange={(e) => setUnitOfMeasure(e.target.value as UnitOfMeasure)}
                              className={inputCls}
                            >
                              {UNITS_FOR_SELL_BY[sellBy].map((u) => (
                                <option key={u} value={u}>{u.toLowerCase()}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              Step
                            </label>
                            <input
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={qtyStep}
                              onChange={(e) => setQtyStep(e.target.value)}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              Minimum
                            </label>
                            <input
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={minSaleQty}
                              onChange={(e) => setMinSaleQty(e.target.value)}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600">
                              Decimals
                            </label>
                            <select
                              value={qtyDecimals}
                              onChange={(e) => setQtyDecimals(e.target.value)}
                              className={inputCls}
                            >
                              {[0, 1, 2, 3].map((d) => (
                                <option key={d} value={d}>{d}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-orange-700">
                          Stock and sales are recorded in{' '}
                          <strong>{unitOfMeasure.toLowerCase()}</strong>, and the unit
                          price below is the price of one{' '}
                          <strong>{unitOfMeasure.toLowerCase()}</strong>. The unit cannot
                          be changed once the product has been sold.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              <Field label="Tags">
                <div className="flex flex-wrap gap-1.5 items-center min-h-9.5 px-3 py-1.5 border border-white/40 rounded-lg focus-within:ring-2 focus-within:ring-orange-400 bg-white/30 backdrop-blur-sm">
                  {tags.map(t => (
                    <span
                      key={t}
                      className="flex items-center gap-1 bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full"
                    >
                      {t}
                      <button type="button" onClick={() => removeTag(t)}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder={tags.length === 0 ? 'Type a tag, press Enter…' : ''}
                    className="flex-1 min-w-30 text-sm outline-none bg-transparent"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Press Enter or comma to add a tag</p>
              </Field>
            </div>
          </Section>

          {/* ── Pricing & Identifiers ── */}
          <Section id="pricing" collapsed={collapsed.pricing} onToggle={() => toggle('pricing')}>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <Field label={isReload ? `Price per ${getCurrencyCode()} (usually 1)` : sellBy === 'UNIT' ? 'Unit Price (Selling)' : `Price per ${unitOfMeasure.toLowerCase()} (Selling)`} required error={errors.unitPrice}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitPrice}
                    onChange={e => setUnitPrice(e.target.value)}
                    placeholder="0.00"
                    className={inputCls + ' pl-7' + (errors.unitPrice ? ' border-red-400' : '')}
                  />
                </div>
              </Field>
              {canViewProductCost && (
                <Field label="Cost Price">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={costPrice}
                      onChange={e => setCostPrice(e.target.value)}
                      placeholder="0.00"
                      className={inputCls + ' pl-7'}
                    />
                  </div>
                </Field>
              )}
              <Field label="Wholesale Price">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePrice}
                    onChange={e => setWholesalePrice(e.target.value)}
                    placeholder="0.00"
                    className={inputCls + ' pl-7'}
                  />
                </div>
              </Field>
              <Field label="SKU">
                <input
                  type="text"
                  value={sku}
                  onChange={e => setSku(e.target.value)}
                  placeholder="Stock Keeping Unit"
                  className={inputCls}
                />
              </Field>
              <Field label="Barcode">
                <div className="flex gap-2">
                  <input
                    ref={barcodeInputRef}
                    type="text"
                    value={barcode}
                    onChange={e => setBarcode(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void applyBarcodeLookup(barcode);
                      }
                    }}
                    placeholder="Scan or type barcode, then Enter"
                    className={inputCls + ' flex-1'}
                    disabled={barcodeLookingUp}
                  />
                  <button
                    type="button"
                    onClick={() => void applyBarcodeLookup(barcode)}
                    disabled={barcodeLookingUp || !barcode.trim()}
                    title="Look up barcode"
                    className="shrink-0 px-3 py-2 text-sm border border-white/40 bg-white/30 rounded-lg hover:bg-white/50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {barcodeLookingUp ? (
                      <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    ) : (
                      'Lookup'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBarcodeScanner(true)}
                    disabled={barcodeLookingUp}
                    title="Open scanner"
                    className="shrink-0 px-3 py-2 border border-orange-300 bg-orange-50/80 text-orange-700 rounded-lg hover:bg-orange-100 disabled:opacity-50"
                  >
                    <ScanLine className="w-4 h-4" />
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  USB/camera scan or type a code and press Enter. Known products fill details; new barcodes can still be saved manually.
                </p>
              </Field>
            </div>
          </Section>


          {/* ── Warranty ── */}
          {warrantyEnabled && (
            <Section id="warranty" collapsed={collapsed.warranty} onToggle={() => toggle('warranty')}>
              <div className="mt-4 space-y-4">
                <p className="text-xs text-gray-500">
                  When this product is sold, a warranty card is issued from exactly
                  these values and linked to that sale. Leave the months at 0 for a
                  product that carries no warranty   no card is ever created for it.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Warranty Months">
                    <input
                      type="number"
                      min="0"
                      value={warrantyMonths}
                      onChange={e => setWarrantyMonths(e.target.value)}
                      placeholder="0"
                      className={inputCls}
                    />
                    <p className="mt-1 text-xs text-gray-500">0 = no warranty</p>
                  </Field>
                  <Field label="Warranty Type">
                    <select
                      value={warrantyType}
                      onChange={e => setWarrantyType(e.target.value)}
                      className={inputCls}
                    >
                      <option value="STANDARD">Standard</option>
                      <option value="EXTENDED">Extended</option>
                      <option value="LIMITED">Limited</option>
                      <option value="LIFETIME">Lifetime</option>
                      <option value="SERVICE">Service Warranty</option>
                      <option value="NO_WARRANTY">No Warranty</option>
                    </select>
                  </Field>
                </div>
                <Field label="Terms">
                  <textarea
                    rows={3}
                    value={warrantyTerms}
                    onChange={e => setWarrantyTerms(e.target.value)}
                    placeholder="Leave empty to use the standard wording on the warranty card"
                    className={inputCls}
                  />
                </Field>
                <Field label="Coverage">
                  <textarea
                    rows={3}
                    value={warrantyCoverage}
                    onChange={e => setWarrantyCoverage(e.target.value)}
                    placeholder="What the warranty covers"
                    className={inputCls}
                  />
                </Field>
                <Field label="Exclusions">
                  <textarea
                    rows={3}
                    value={warrantyExclusions}
                    onChange={e => setWarrantyExclusions(e.target.value)}
                    placeholder="What the warranty does not cover"
                    className={inputCls}
                  />
                </Field>
                <WarrantyCoverageFields
                  items={coverageItems}
                  loadingItems={loadingCoverageItems}
                  selections={coverageSelections}
                  onToggle={handleCoverageToggle}
                  provider={warrantyProviderField}
                  onProviderChange={setWarrantyProviderField}
                  doaDays={doaDays}
                  onDoaDaysChange={setDoaDays}
                  doaAction={doaAction}
                  onDoaActionChange={setDoaAction}
                  claimLimit={claimLimit}
                  onClaimLimitChange={setClaimLimit}
                />
              </div>
            </Section>
          )}

          {/* ── Images ── */}
          <Section id="images" collapsed={collapsed.images} onToggle={() => toggle('images')}>
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-gray-500">
                  Tip: add a clear product photo, then use AI to prefill name / brand / model.
                </p>
                <button
                  type="button"
                  onClick={() => void handleAnalyzeWithAi()}
                  disabled={aiAnalyzing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-violet-300 text-violet-700 bg-violet-50 hover:bg-violet-100 disabled:opacity-50"
                >
                  {aiAnalyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {aiAnalyzing ? 'Analyzing…' : 'Analyze with AI'}
                </button>
                <input
                  ref={aiAnalyzeInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void runAiAnalyzeOnFile(f);
                  }}
                />
              </div>
              {/* Drag & Drop area */}
              <div
                onDragOver={images.length < 5 ? onDragOver : undefined}
                onDragLeave={images.length < 5 ? onDragLeave : undefined}
                onDrop={images.length < 5 ? onDrop : undefined}
                onClick={() => images.length < 5 && fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-8 transition-colors ${
                  images.length >= 5
                    ? 'border-white/20 bg-white/20 opacity-50 cursor-not-allowed'
                    : isDragOver
                    ? 'border-orange-400 bg-orange-50/60 cursor-pointer'
                    : 'border-white/40 bg-white/20 hover:border-orange-400 hover:bg-orange-50/30 cursor-pointer'
                }`}
              >
                <Upload className="w-8 h-8 text-gray-400" />
                <p className="text-sm text-gray-600 font-medium">
                  {images.length >= 5
                    ? 'Maximum 5 images reached'
                    : <>Drop images here or <span className="text-orange-500">click to browse</span></>}
                </p>
                <p className="text-xs text-gray-400">
                  {images.length < 5
                    ? `${images.length}/5 images · JPEG, PNG, WebP   compressed to WebP before upload`
                    : 'Remove an image to add more'}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={images.length >= 5}
                onChange={e => { handleFileDrop(e.target.files); e.target.value = ''; }}
              />

              {/* URL input */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={e => setImageUrlInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addImageUrl()}
                    placeholder="Paste image URL (https://…)"
                    disabled={images.length >= 5}
                    className={inputCls + ' pl-9'}
                  />
                </div>
                <button
                  type="button"
                  onClick={addImageUrl}
                  disabled={images.length >= 5}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add URL
                </button>
              </div>

              {/* Image previews */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {images.map(img => (
                    <div
                      key={img.id}
                      className={`relative group rounded-xl overflow-hidden border-2 transition-colors ${
                        primaryImageId === img.id
                          ? 'border-orange-400'
                          : 'border-white/30 hover:border-orange-200'
                      }`}
                    >
                      <img
                        src={img.preview}
                        alt=""
                        className="w-full aspect-square object-cover"
                        onError={e => {
                          (e.currentTarget as HTMLImageElement).src =
                            'https://placehold.co/100x100?text=No+Preview';
                        }}
                      />
                      {/* Uploading spinner overlay */}
                      {img.isUploading && (
                        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
                          <svg className="animate-spin w-6 h-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                          </svg>
                          <span className="text-[10px] text-white font-medium">Uploading…</span>
                        </div>
                      )}
                      {/* Primary badge */}
                      {primaryImageId === img.id && (
                        <span className="absolute top-1 left-1 bg-orange-500 text-white text-[10px] rounded px-1 py-0.5 font-medium">
                          Primary
                        </span>
                      )}
                      {/* Hover actions   hidden while uploading */}
                      {!img.isUploading && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                          <button
                            type="button"
                            onClick={() => setPrimaryImageId(img.id)}
                            title="Set as primary"
                            className="p-1.5 bg-white/90 rounded-full text-orange-600 hover:bg-white"
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(img.id)}
                            title="Remove"
                            className="p-1.5 bg-white/90 rounded-full text-red-500 hover:bg-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          {/* ── Inventory Settings ── */}
          <Section id="inventory" collapsed={collapsed.inventory} onToggle={() => toggle('inventory')}>
            {isService ? (
              <div className="mt-4 flex items-start gap-3 p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                <Wrench className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-indigo-800">Service Product   No Inventory Required</p>
                  <p className="text-xs text-indigo-600 mt-0.5">Service products are always considered available and do not consume physical stock.</p>
                </div>
              </div>
            ) : isReload ? (
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                  <Smartphone className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Reload Product   Credit Balance Pool</p>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      Inventory stores whole-{getCurrencyCode()} credit (e.g. Dialog Rs.50,000). POS reload sales deduct the sold amount from this balance.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Field label={`Min Balance (${getCurrencyCode()})`}>
                    <input
                      type="number"
                      min="0"
                      value={minStockLevel}
                      onChange={e => setMinStockLevel(e.target.value)}
                      placeholder="0"
                      className={inputCls}
                    />
                  </Field>
                  <Field label={`Reorder Level (${getCurrencyCode()})`}>
                    <input
                      type="number"
                      min="0"
                      value={reorderLevel}
                      onChange={e => setReorderLevel(e.target.value)}
                      placeholder="0"
                      className={inputCls}
                    />
                  </Field>
                </div>
              </div>
            ) : (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              <Field label="Min Stock Level">
                <input
                  type="number"
                  min="0"
                  value={minStockLevel}
                  onChange={e => setMinStockLevel(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
              <Field label="Max Stock Level">
                <input
                  type="number"
                  min="0"
                  value={maxStockLevel}
                  onChange={e => setMaxStockLevel(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
              <Field label="Reorder Level">
                <input
                  type="number"
                  min="0"
                  value={reorderLevel}
                  onChange={e => setReorderLevel(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
              <Field label="Reorder Qty">
                <input
                  type="number"
                  min="0"
                  value={reorderQuantity}
                  onChange={e => setReorderQuantity(e.target.value)}
                  placeholder="0"
                  className={inputCls}
                />
              </Field>
            </div>
            )}

            {/* ── Initial Stock (simple, non-variant products) ── */}
            {!isService && !hasVariants && (
              <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                <p className="text-sm font-semibold text-gray-800">
                  {isReload ? 'Initial Credit Amount (Optional)' : 'Initial Stock (Optional)'}
                </p>
                <p className="mt-0.5 text-xs text-gray-500">
                  {isReload
                    ? `Add opening reload credit (${getCurrencyCode()}) and choose which location holds the balance.`
                    : 'Add opening stock for this product and choose where to store it.'}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label={isReload ? `Credit Amount (${getCurrencyCode()})` : 'Quantity'}>
                    <input
                      type="number"
                      min="0"
                      value={initialStockQty}
                      onChange={e => setInitialStockQty(e.target.value)}
                      placeholder="0"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Store at (Warehouse / Branch)">
                    <select
                      value={initialStockLocationId}
                      onChange={e => setInitialStockLocationId(e.target.value)}
                      className={inputCls}
                    >
                      {(!Array.isArray(locations) || locations.length === 0) && <option value="">No locations</option>}
                      {Array.isArray(locations) && locations.map(l => {
                        const t = (((l as any).locationType || (l as any).type || '') as string).toUpperCase();
                        const label = t === 'WAREHOUSE' ? 'Warehouse' : t === 'BRANCH' ? 'Branch' : ((l as any).locationType || (l as any).type || 'Location');
                        return (
                          <option key={l.id} value={l.id}>
                            {l.name}{l.code ? ` (${l.code})` : ''}   {label}
                          </option>
                        );
                      })}
                    </select>
                  </Field>
                </div>
                <p className="mt-1.5 text-[11px] text-gray-500">
                  {isReload ? 'Defaults to your warehouse. Leave amount 0 to skip.' : 'Defaults to your warehouse. Leave quantity 0 to skip.'}
                </p>
              </div>
            )}
          </Section>

          {/* ── Variants ── */}
          {!isReload && (
          <Section id="variants" collapsed={collapsed.variants} onToggle={() => toggle('variants')}>
            <div className="mt-4 space-y-5">
              {/* Toggle */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={hasVariants}
                  aria-label="This product has variants"
                  onClick={() => {
                    setHasVariants(v => !v);
                    if (hasVariants) {
                      setVariantRows([]);
                      setSelectedTypeIds([]);
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    hasVariants ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      hasVariants ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-sm font-medium text-gray-700">
                  This product has variants (e.g. different colors or sizes)
                </span>
              </div>

              {hasVariants && (
                <>
                  {/* Variant type chips */}
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Select variant types:
                    </p>
                    {variantTypes.length === 0 ? (
                      <p className="text-sm text-gray-400">
                        No variant types configured. Go to{' '}
                        <span className="text-orange-500 font-medium">Variant Types</span>{' '}
                        to create them.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {variantTypes.map(vt => (
                          <button
                            key={vt.id}
                            type="button"
                            onClick={() => toggleVariantType(vt.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full border transition-colors ${
                              selectedTypeIds.includes(vt.id)
                                ? 'bg-orange-500 border-orange-500 text-white'
                                : 'bg-white/30 backdrop-blur-sm border-white/40 text-gray-600 hover:border-orange-400'
                            }`}
                          >
                            <Tag className="w-3 h-3" />
                            {vt.displayName}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {errors.variants && (
                    <p className="text-sm text-red-500">{errors.variants}</p>
                  )}

                  {/* Variant rows */}
                  {selectedTypeIds.length > 0 && (
                    <div className="space-y-3">
                      <VariantBatchBuilder
                        key={selectedTypes.map(type => type.id).join(',')}
                        types={selectedTypes}
                        existingAttributes={variantRows.map(row => row.attrValues)}
                        locations={locations}
                        defaultLocationId={initialStockLocationId || locations[0]?.id || ''}
                        onAdd={addVariantBatch}
                      />
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-700">
                          Variant rows ({variantRows.length})
                        </p>
                        <button
                          type="button"
                          onClick={addVariantRow}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg border border-orange-200 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Variant
                        </button>
                      </div>

                      {variantRows.length === 0 && (
                        <div className="text-center py-8 bg-white/20 backdrop-blur-sm rounded-xl border border-dashed border-white/40">
                          <Layers className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-sm text-gray-500">
                            Select values above to add variants together, or use <strong>Add Variant</strong> for a single row
                          </p>
                        </div>
                      )}

                      {variantRows.map((row, rowIdx) => (
                        <div
                          key={row.id}
                          role="group"
                          aria-label={`Variant ${rowIdx + 1}`}
                          className="bg-white/30 backdrop-blur-sm border border-white/30 rounded-xl p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Variant {rowIdx + 1}{Object.values(row.attrValues).filter(Boolean).length > 0 && ` · ${selectedTypes.map(type => row.attrValues[type.name]).filter(Boolean).join(' / ')}`}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove variant ${rowIdx + 1}`}
                              onClick={() => removeVariantRow(row.id)}
                              className="text-red-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          {errors[`variant_${rowIdx}_details`] && <p className="text-xs text-red-500">{errors[`variant_${rowIdx}_details`]}</p>}

                          {/* Attribute inputs */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                            {selectedTypes.map(vt => (
                              <div key={vt.id}>
                                <label className="block text-xs font-medium text-gray-500 mb-1">
                                  {vt.displayName}
                                </label>
                                {renderAttrInput(vt, row)}
                              </div>
                            ))}
                          </div>

                          {/* Price / SKU */}
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                Unit Price <span className="text-red-500">*</span>
                              </label>
                              <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={row.unitPrice}
                                  onChange={e => updateVariantRow(row.id, { unitPrice: e.target.value })}
                                  placeholder="0.00"
                                  className="w-full pl-5 pr-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                                />
                              </div>
                              {errors[`variant_${rowIdx}_price`] && (
                                <p className="text-xs text-red-500 mt-0.5">
                                  {errors[`variant_${rowIdx}_price`]}
                                </p>
                              )}
                            </div>
                            {canViewProductCost && (
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Cost Price</label>
                                <div className="relative">
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={row.costPrice}
                                    onChange={e => updateVariantRow(row.id, { costPrice: e.target.value })}
                                    placeholder="0.00"
                                    className="w-full pl-5 pr-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                                  />
                                </div>
                              </div>
                            )}
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Wholesale Price</label>
                              <div className="relative">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={row.wholesalePrice}
                                  onChange={e => updateVariantRow(row.id, { wholesalePrice: e.target.value })}
                                  placeholder="0.00"
                                  className="w-full pl-5 pr-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">SKU</label>
                              <input
                                type="text"
                                value={row.sku}
                                onChange={e => updateVariantRow(row.id, { sku: e.target.value })}
                                placeholder="Optional"
                                className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1">Initial Stock Qty</label>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`Initial stock for variant ${rowIdx + 1}`}
                                value={row.initQty}
                                onChange={e => updateVariantRow(row.id, { initQty: e.target.value })}
                                placeholder="0"
                                className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                              />
                            </div>
                          </div>
                          {errors[`variant_${rowIdx}_stock`] && <p className="text-xs text-red-500">{errors[`variant_${rowIdx}_stock`]}</p>}

                          {/* Location for initial stock */}
                          {Number(row.initQty) > 0 && (
                            <div className="max-w-xs">
                              <label className="block text-xs font-medium text-gray-500 mb-1">
                                Stock Location
                              </label>
                              <select
                                value={row.locationId}
                                onChange={e => updateVariantRow(row.id, { locationId: e.target.value })}
                                className="w-full px-2 py-1.5 text-sm border border-white/40 bg-white/30 backdrop-blur-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                              >
                                <option value="">Select location</option>
                                {Array.isArray(locations) ? locations.map(l => (
                                  <option key={l.id} value={l.id}>
                                    {l.name}{l.code ? ` (${l.code})` : ''}
                                  </option>
                                )) : null}
                              </select>
                            </div>
                          )}

                          {/* Variant Images */}
                          <div className="space-y-2 pt-1 border-t border-white/20">
                            <div className="flex items-center gap-1.5">
                              <Image className="w-3.5 h-3.5 text-gray-400" />
                              <label className="text-xs font-medium text-gray-500">
                                Variant Images ({row.images.length > 5 ? `${row.images.length} · remove to add` : `${row.images.length}/5`})
                              </label>
                            </div>

                            {row.images.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {row.images.map(img => (
                                  <div key={img.id} className="relative w-14 h-14 rounded-lg overflow-hidden border border-white/30 bg-white/20 shrink-0">
                                    <img src={img.preview} alt="" className="w-full h-full object-cover" />
                                    {img.isUploading ? (
                                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <svg className="animate-spin w-4 h-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                      </div>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => removeVariantImage(row.id, img.id)}
                                          className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                                        >
                                          <X className="w-2.5 h-2.5" />
                                        </button>
                                        {row.primaryImageId === img.id ? (
                                          <div className="absolute bottom-0 left-0 right-0 bg-orange-500/80 text-white text-[8px] text-center py-0.5 leading-tight">
                                            Primary
                                          </div>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => setVariantRows(prev => prev.map(r => r.id === row.id ? { ...r, primaryImageId: img.id } : r))}
                                            className="absolute bottom-0 left-0 right-0 bg-black/40 text-white text-[8px] text-center py-0.5 leading-tight opacity-0 hover:opacity-100 transition-opacity"
                                          >
                                            Set primary
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {row.images.length < 5 && (
                              <>
                                <div
                                  onClick={() => document.getElementById(`variant-file-${row.id}`)?.click()}
                                  className="flex items-center gap-2 px-3 py-2 border border-dashed border-white/40 rounded-lg text-xs text-gray-500 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50/30 cursor-pointer transition-colors"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  Click to upload images ({5 - row.images.length} remaining)
                                </div>
                                <input
                                  id={`variant-file-${row.id}`}
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  className="hidden"
                                  onChange={e => { handleVariantFileDrop(row.id, e.target.files); e.target.value = ''; }}
                                />
                              </>
                            )}
                          </div>
                        </div>
                      ))}

                      {variantRows.length > 0 && (
                        <button
                          type="button"
                          onClick={addVariantRow}
                          className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-orange-600 border border-dashed border-orange-300 rounded-xl hover:bg-orange-50 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          Add Another Variant
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </Section>
          )}
        </div>

        {/* ── Right: summary card ── */}
        <div className="w-full lg:w-72 xl:w-80 shrink-0">
          <div className="sticky top-20 bg-white/60 backdrop-blur-sm rounded-xl border border-white/30 shadow-sm p-5 space-y-4">
            <h3 className="font-semibold text-gray-800 text-sm">Product Summary</h3>

            {/* Preview image */}
            {images.length > 0 ? (
              <img
                src={images.find(i => i.id === primaryImageId)?.preview || images[0]?.preview}
                alt="Product preview"
                className="w-full aspect-square object-cover rounded-lg border border-white/30"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://placehold.co/300x300?text=No+Preview';
                }}
              />
            ) : (
              <div className="w-full aspect-square bg-white/20 rounded-lg border border-dashed border-white/40 flex items-center justify-center">
                <Image className="w-10 h-10 text-gray-300" />
              </div>
            )}

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Name</span>
                <span className="font-medium text-gray-800 text-right max-w-40 truncate">
                  {name || ' '}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Unit Price</span>
                <span className="font-medium text-gray-800">
                  {unitPrice ? formatCurrency(Number(unitPrice)) : ' '}
                </span>
              </div>
              {canViewProductCost && costPrice && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Cost Price</span>
                  <span className="font-medium text-gray-800">{formatCurrency(Number(costPrice))}</span>
                </div>
              )}
              {categoryId && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Category</span>
                  <span className="font-medium text-gray-800 text-right max-w-35 truncate">
                    {selectedCategory?.name || ' '}
                  </span>
                </div>
              )}
              {brand && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Brand</span>
                  <span className="font-medium text-gray-800">{brand}</span>
                </div>
              )}
              {hasVariants && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Variants</span>
                  <span className="font-medium text-orange-600">{variantRows.length} row(s)</span>
                </div>
              )}
              {images.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Images</span>
                  <span className="font-medium text-gray-800">{images.length}</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-white/20 space-y-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Save Product'
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="w-full py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>

      <BarcodeScannerModal
        open={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScan={value => void handleBarcodeScan(value)}
        title="Scan Product Barcode"
      />
    </div>
  );
}
