import { isComposingOrUnicodeKey } from "../../utils/barcodeKeyboard";
import { useNavigate, useLocation as useRouteLocation } from "react-router-dom";
import usePosTax from '@/hooks/usePosTax';
import { calculateDocumentTax } from '@/utils/taxPolicy';
import { getCurrencyCode } from '@/utils/regionalRuntime';
import { todayColombo } from '../../utils/dateUtils';
/* eslint-disable @typescript-eslint/no-explicit-any */
import UsedProductsModal, { type UsedProductInput } from "../../components/branch/pos/UsedProductsModal";
import { formatMoneyAmount } from '@/utils/currency';
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";
import { useInventory } from "../../hooks/useInventory";
import useSales from "../../hooks/useSales";
import useFreeOffer, { type FreeOfferItem } from "../../hooks/useFreeOffer";
import { computeFreeEntitlement } from "../../utils/freeOffer.util";
import SelectFreeItemsModal, { type FreePickRow } from "../../components/branch/pos/SelectFreeItemsModal";
import DenominationCounter, { sumDenominations } from "../../components/common/DenominationCounter";
import useCustomer from "../../hooks/useCustomer";
import SaleJobFields, { type SaleJobFormValue } from "../../components/sales/SaleJobFields";
import {
  deriveJobTypeFromCart,
  deriveJobTitleFromCart,
  defaultJobDueDate,
} from "../../components/sales/saleJobDerive";
import { SALE_JOB_TYPE_LABELS, type Priority, type SaleJobType } from "../../types/saleJob.types";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  User,
  CreditCard,
  Banknote,
  CheckCircle,
  Loader2,
  X,
  ChevronRight,
  Tag,
  Receipt,
  Printer,
  Download,
  RotateCcw,
  Phone,
  Zap,
  Wallet,
  Smartphone,
  Layers,
  ScanLine,
  MapPin,
  Clock,
  Truck,
  Briefcase,
  Monitor,
  Tv2,
  LayoutGrid,
  Columns2,
  Keyboard,
  Pause,
  Split,
  History,
  Lock,
  FileText,
  ArrowLeftRight,
  Pencil,
  ShieldCheck,
  Gift,
  Camera,
  Send,
  Ban,
  UserPlus,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Maximize2,
} from "lucide-react";
import AddCustomerModal from "../../components/superadmin/customers/AddCustomerModal";
import VariantFilterModal from "../../components/branch/pos/VariantFilterModal";
import {
  countVariantSelections,
  type VariantFilterSelection,
} from "../../components/branch/pos/variantFilterSelection";
import type { VariantFilterGroup } from "../../hooks/useInventory";
import toast from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import {
  computeSequentialPercentDiscount,
  formatDiscountPercentLabel,
} from "../../utils/posBillDiscount";
import useBarcode from "../../hooks/useBarcode";
import type { ScannedProduct } from "../../hooks/useBarcode";
import BarcodeScannerModal from "../../components/common/BarcodeScannerModal";
import BarcodeProductSelectModal from "../../components/common/BarcodeProductSelectModal";
import CancelSaleModal from "../../components/sales/CancelSaleModal";
import type { Sale } from "../../types/sales.types";
import { useLocation } from "../../hooks/useLocation";
import PrintOptionsModal from "../../components/branch/pos/PrintOptionsModal";
import ShareBillModal from "../../components/branch/pos/ShareBillModal";
import CashDrawerOpenOverlay from "../../components/branch/pos/CashDrawerOpenOverlay";
import CashDrawerBlocker from "../../components/branch/pos/CashDrawerBlocker";
import POSSettingsBlocker from "../../components/branch/pos/POSSettingsBlocker";
import { usePOSSettings } from "../../hooks/usePOSSettings";
import { getPrinterConfig, resolveThermalPaperFormat, createDefaultPrinterConfig } from "../../lib/printerConfig";
import { usesStarNativePrint } from "../../lib/starPrint";
import { openCashDrawer } from "../../lib/cashDrawerKick";
import { usePrinter } from "../../hooks/usePrinter";
import useCashDrawer, {
  type CashDrawerRecord,
  type DayBalanceSummary,
} from "../../hooks/useCashDrawer";
import usePosHeldCart, {
  type PosHeldCartRecord,
  type HeldCartSnapshot,
} from "../../hooks/usePosHeldCart";
import usePosQuotation, {
  type PosQuotationRecord,
} from "../../hooks/usePosQuotation";
import AiListScanModal from "../../components/common/AiListScanModal";
import { AI_POS_PREFILL_KEY } from "../../hooks/useAiVision";
import usePosExpense, {
  type PosDaySummary,
  type PosExpenseRecord,
} from "../../hooks/usePosExpense";
import { useAccountingMethods } from "../../hooks/useAccountingMethods";
import useCourier, { CourierMode } from "../../hooks/useCourier";
import useBusinessProfile from "../../hooks/useBusinessProfile";
import { useCanViewCashDrawerBalance } from "../../hooks/useCanViewCashDrawerBalance";
import {
  clearCustomerDisplay,
  createCustomerDisplaySessionId,
  publishCustomerDisplay,
  type CustomerDisplayStatus,
} from "../../lib/customerDisplaySync";
import { openCustomerDisplayWindow } from "../../lib/customerDisplayWindow";
import { renderPoleDisplay } from "../../lib/poleDisplay";
import { usePoleDisplay } from "../../hooks/usePoleDisplay";
import PoleDisplayModal from "../../components/branch/pos/PoleDisplayModal";
import PosReturnDrawer from "../../components/branch/pos/PosReturnDrawer";
import QuantityKeypadModal from "../../components/branch/pos/QuantityKeypadModal";
import {
  formatQty,
  formatUnitPrice,
  isWeighted,
  minQtyOf,
  roundQty,
  snapQty,
  stepOf,
  type SellBy,
  type UnitOfMeasure,
} from "../../utils/qty";
import PosExchangeDrawer from "../../components/branch/pos/PosExchangeDrawer";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  productId: string;
  name: string;
  price: number;
  /** Each unit has its own serial / IMEI   one serial per unit sold */
  trackSerials?: boolean;
  originalPrice?: number;
  costPrice?: number;
  wholesalePrice?: number;
  discountInfo?: {
    discountName: string;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: number;
    discountAmount: number;
    effectivePrice: number;
  } | null;
  stock: number;
  category: string;
  image?: string;
  brand?: string;
  model?: string;
  warrantyMonths?: number;
  productCode?: string;
  isService?: boolean;
  requiresUsedProducts?: boolean;
  isMadeToOrder?: boolean;
  isReload?: boolean;
  sellBy?: SellBy;
  unitOfMeasure?: UnitOfMeasure;
  qtyStep?: number;
  minSaleQty?: number;
  qtyDecimals?: number;
}

type LineDiscountType = "FIXED" | "PERCENTAGE";

interface CartItem {
  usedProducts?: UsedProductInput[];
  id: string;
  productId: string;
  name: string;
  price: number;
  /** Catalogue retail / wholesale prices, so the Retail ⇄ Wholesale switch can reprice the line. */
  retailPrice?: number;
  wholesalePrice?: number;
  trackSerials?: boolean;
  costPrice?: number;
  quantity: number;
  stock: number;
  category: string;
  image?: string;
  warrantyMonths?: number;
  isService?: boolean;
  requiresUsedProducts?: boolean;
  isMadeToOrder?: boolean;
  isReload?: boolean;
  reloadPhone?: string;
  sellBy?: SellBy;
  unitOfMeasure?: UnitOfMeasure;
  qtyStep?: number;
  minSaleQty?: number;
  qtyDecimals?: number;
  lineDiscountType?: LineDiscountType;
  lineDiscountValue?: number;
  serialNumber?: string;
  /**
   * Whether this line should actually produce a warranty card.
   *
   * Undefined means yes   a product that carries warranty issues a card, which
   * is the behaviour every existing line already had. Setting it false is the
   * cashier saying "not on this one": no card, no serial demanded, and the
   * line is sent with zero months so the backend issues nothing either.
   * Some customers do not want it, some stock is sold as-is, and the sale
   * should not be blocked over it.
   */
  issueWarranty?: boolean;
  /**
   * The product's own warranty months, remembered the first time the cashier
   * changes `warrantyMonths` on this line (for the "product 12m" hint).
   */
  defaultWarrantyMonths?: number;
  /** Buy-get-free giveaway line */
  isFreeItem?: boolean;
  freeOfferId?: string;
  freeOfferName?: string;
  freeOfferBuyQty?: number;
  freeOfferFreeQty?: number;
}

/**
 * Catalogued at selling 0 / cost 0 and charged 0 (e.g. the A4 sheet used by a
 * photocopy service): the sale deducts its stock, but the backend leaves the
 * line off every printed and shared bill.
 */
function isStockOnlyLine(item: CartItem): boolean {
  return (
    !item.isFreeItem &&
    !item.isReload &&
    Number(item.retailPrice ?? item.price) === 0 &&
    Number(item.costPrice ?? 0) === 0 &&
    Number(item.price) === 0
  );
}

/**
 * The warranty badge, for wherever a product or a cart line is shown.
 *
 * Drawn only for products that actually carry a warranty   a phone case shows
 * nothing at all, exactly as before. The point is that the cashier can see, at
 * the moment of selling, whether this line will produce a warranty card,
 * rather than finding out afterwards from the printed bill.
 */
function WarrantyBadge({
  months,
  compact = false,
}: {
  months?: number;
  compact?: boolean;
}) {
  const m = Number(months || 0);
  if (!(m > 0)) return null;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold ${
        compact ? "px-1 py-0 text-[9px]" : "px-1.5 py-0.5 text-[10px]"
      }`}
      title={`This item carries a ${m}-month warranty   a warranty card is issued when it sells`}
    >
      <ShieldCheck className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
      {m}m
    </span>
  );
}

/** Warranty lengths offered in the cart line picker (months). */
const WARRANTY_MONTH_CHOICES = [1, 3, 6, 9, 12, 18, 24, 36];

/**
 * Warranty months for ONE sale line. Starts at the product's warranty; the
 * cashier can give this customer a shorter (or longer) warranty without
 * touching the product. The sale line, the warranty card and the bill all use
 * the months chosen here.
 */
function WarrantyMonthsPicker({
  months,
  defaultMonths,
  onChange,
}: {
  months?: number;
  defaultMonths?: number;
  onChange: (months: number) => void;
}) {
  const m = Number(months || 0);
  if (!(m > 0)) return null;
  const choices = Array.from(
    new Set([...WARRANTY_MONTH_CHOICES, m, Number(defaultMonths || 0)].filter((x) => x > 0)),
  ).sort((a, b) => a - b);
  const changed = defaultMonths != null && Number(defaultMonths) > 0 && Number(defaultMonths) !== m;
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold px-1.5 py-0.5 text-[10px]"
      title="Warranty for this sale only   the product keeps its own warranty"
    >
      <ShieldCheck className="w-3 h-3" />
      <select
        aria-label="Warranty months for this item"
        value={m}
        onChange={(e) => onChange(Number(e.target.value))}
        className="bg-transparent outline-none cursor-pointer font-semibold text-[10px]"
      >
        {choices.map((c) => (
          <option key={c} value={c}>
            {c} {c === 1 ? "month" : "months"}
          </option>
        ))}
      </select>
      {changed && (
        <span className="font-normal text-emerald-600">(product {defaultMonths}m)</span>
      )}
    </span>
  );
}

/**
 * Number field for a cart line that keeps the typed text as a draft and only
 * commits on Enter / blur, so the cashier can clear it and type "15" without
 * the line being removed or a stock toast firing on every keystroke.
 */
function CartNumberInput({
  value,
  onCommit,
  min = 0,
  step = "any",
  className,
  ariaLabel,
  title,
}: {
  value: number;
  onCommit: (next: number) => void;
  min?: number;
  step?: string;
  className?: string;
  ariaLabel: string;
  title?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelRef = useRef(false);

  const commit = () => {
    const cancelled = cancelRef.current;
    cancelRef.current = false;
    setDraft(null);
    if (cancelled || draft === null) return;
    const next = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(next) || next < min) return;
    if (next !== value) onCommit(next);
  };

  return (
    <input
      type="number"
      inputMode="decimal"
      min={min}
      step={step}
      aria-label={ariaLabel}
      title={title}
      value={draft ?? String(value)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          cancelRef.current = true;
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

function lineDiscountLkr(item: {
  price: number;
  quantity: number;
  isReload?: boolean;
  lineDiscountType?: LineDiscountType;
  lineDiscountValue?: number;
}): number {
  if (item.isReload) return 0;
  const gross = Number(item.price) * Number(item.quantity);
  const value = Number(item.lineDiscountValue) || 0;
  if (value <= 0 || gross <= 0) return 0;
  if (item.lineDiscountType === "PERCENTAGE") {
    return Math.min((gross * value) / 100, gross);
  }
  return Math.min(value, gross);
}

function cartLineTotal(item: {
  price: number;
  quantity: number;
  isReload?: boolean;
  lineDiscountType?: LineDiscountType;
  lineDiscountValue?: number;
}): number {
  return Math.max(0, Number(item.price) * Number(item.quantity) - lineDiscountLkr(item));
}

function isWarrantyCartLine(item: {
  warrantyMonths?: number;
  isService?: boolean;
  requiresUsedProducts?: boolean;
  isMadeToOrder?: boolean;
  isReload?: boolean;
}): boolean {
  return (item.warrantyMonths || 0) > 0 && !item.isService && !item.isMadeToOrder && !item.isReload;
}

/**
 * A line that CAN carry a warranty and has not been opted out of.
 *
 * isWarrantyCartLine answers "could this have a warranty"; this answers "will
 * it". The serial number is demanded, and the card is issued, only for the
 * second   opting out must not leave the sale stuck behind a field nobody
 * needs to fill.
 */
/** How many serials the cashier typed ("SN1, SN2" or one per line). */
function serialCount(value?: string): number {
  return String(value || "")
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

function isWarrantyIssuingLine(item: {
  warrantyMonths?: number;
  isService?: boolean;
  requiresUsedProducts?: boolean;
  isMadeToOrder?: boolean;
  isReload?: boolean;
  issueWarranty?: boolean;
}): boolean {
  return isWarrantyCartLine(item) && item.issueWarranty !== false;
}

function normalizeCustomerResult(raw: CustomerResult): CustomerResult {
  const row = raw as CustomerResult & {
    loyalty_points?: number;
    advance_limit?: number | null;
    effective_limit?: number | null;
    outstanding_advance?: number;
    remaining_advance?: number | null;
  };
  const numOrNull = (v: unknown): number | null => {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    ...raw,
    loyaltyPoints: Number(row.loyaltyPoints ?? row.loyalty_points ?? 0),
    advanceLimit: numOrNull(row.advanceLimit ?? row.advance_limit),
    effectiveLimit: numOrNull(row.effectiveLimit ?? row.effective_limit),
    outstandingAdvance: Number(
      row.outstandingAdvance ?? row.outstanding_advance ?? 0,
    ),
    remainingAdvance: numOrNull(row.remainingAdvance ?? row.remaining_advance),
  };
}

interface InventoryItem {
  id: string;
  productId: string;
  product?: {
    name: string;
    unitPrice: number;
    costPrice?: number;
    wholesalePrice?: number;
    category?: { name: string };
    primaryImage?: string;
    model?: string;
    brand?: string;
    isActive: boolean;
    warrantyMonths?: number;
    productCode?: string;
    isService?: boolean;
    requiresUsedProducts?: boolean;
    isMadeToOrder?: boolean;
    isReload?: boolean;
    trackSerials?: boolean;
    discountInfo?: {
      discountName: string;
      discountType: "PERCENTAGE" | "FIXED";
      discountValue: number;
      discountAmount: number;
      effectivePrice: number;
    } | null;
  };
  quantity: number;
  availableQuantity: number;
}

interface CustomerResult {
  id: string;
  name: string;
  phone: string;
  contactNumber?: string;
  email?: string;
  address?: string;
  city?: string;
  loyaltyPoints?: number;
  advanceLimit?: number | null;
  effectiveLimit?: number | null;
  outstandingAdvance?: number;
  remainingAdvance?: number | null;
}

interface LocationDetails {
  id: string;
  name: string;
  address?: string;
  city?: string;
  phone?: string;
  postalCode?: string;
}

type CheckoutStep = "cart" | "customer" | "payment" | "success";
type QuickPosLayout = "classic" | "checkout";

const QUICK_POS_LAYOUT_KEY = "gadgetchain_quick_pos_layout";
const QUICK_POS_HIDE_RECENT_SALES_KEY = "gadgetchain_quick_pos_hide_recent_sales";

function parseQuickPosLayout(value: string | null | undefined): QuickPosLayout | null {
  return value === "checkout" || value === "classic" ? value : null;
}

function readHideRecentSales(): boolean {
  try {
    return localStorage.getItem(QUICK_POS_HIDE_RECENT_SALES_KEY) === "1";
  } catch {
    return false;
  }
}

function persistHideRecentSales(hidden: boolean) {
  try {
    localStorage.setItem(QUICK_POS_HIDE_RECENT_SALES_KEY, hidden ? "1" : "0");
  } catch {
    // ignore private mode
  }
}

function readQuickPosLayout(): QuickPosLayout {
  try {
    const fromLs = parseQuickPosLayout(localStorage.getItem(QUICK_POS_LAYOUT_KEY));
    if (fromLs) return fromLs;
  } catch {
    // ignore private mode
  }
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${QUICK_POS_LAYOUT_KEY}=([^;]*)`),
    );
    const fromCookie = parseQuickPosLayout(
      match ? decodeURIComponent(match[1]) : null,
    );
    if (fromCookie) return fromCookie;
  } catch {
    // ignore cookie parse failures
  }
  return "classic";
}

function persistQuickPosLayout(next: QuickPosLayout) {
  try {
    localStorage.setItem(QUICK_POS_LAYOUT_KEY, next);
  } catch {
    // ignore private mode
  }
  try {
    document.cookie = `${QUICK_POS_LAYOUT_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore cookie write failures
  }
}
type PaymentMethod =
  | "CASH"
  | "CARD"
  | "BANK_TRANSFER"
  | "COD"
  | "KOKO"
  | "MINTPAY"
  | "PAZY";

type SplitPayMethod = "CASH" | "CARD" | "BANK_TRANSFER";

interface SplitTenderRow {
  id: string;
  method: SplitPayMethod;
  amount: string;
  accountingMethod?: string;
}

interface RecentPosSale {
  id: string;
  saleNumber: string;
  totalAmount: number;
  paymentMethod: string;
  customerName?: string;
  createdAt: string;
}

const SPLIT_PAY_OPTIONS: { val: SplitPayMethod; label: string }[] = [
  { val: "CASH", label: "Cash" },
  { val: "CARD", label: "Card" },
  { val: "BANK_TRANSFER", label: "Bank" },
];

interface SaleResult {
  saleId: string;
  saleNumber: string;
  shipmentNumber?: string;
  paymentStatus?: "COMPLETED" | "PENDING" | "PARTIAL";
  remainingBalance?: number;
  nonCashChange?: number;
  isCourier?: boolean;
}

const SCANNER_HID_THRESHOLD_MS = 45;
const SCANNER_RESET_AFTER_MS = 400;
const SCANNER_MIN_LENGTH = 4;
// Scanners configured WITHOUT an Enter suffix: once a burst of scanner-speed
// keys stops for this long, treat it as a finished scan (no Enter needed).
const SCANNER_IDLE_COMMIT_MS = 120;
// Max gap between keys for a burst to count as a scanner (auto-commit only).
const SCANNER_AUTO_MAX_GAP_MS = 60;
const COURIER_TRACKING_MIN_LENGTH = 4;
const POS_OPEN_CART_BACKUP_KEY = "gadgetchain_pos_open_cart";

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

/** Full Quick POS hotkey map  keep help modal and keydown handler in sync. */
const QUICK_POS_SHORTCUT_SECTIONS: {
  title: string;
  rows: { action: string; keys: string }[];
}[] = [
  {
    title: "Focus & lines",
    rows: [
      { action: "This help", keys: "F1 / ?" },
      { action: "Product search", keys: "F4" },
      { action: "Newest line qty +", keys: "F2" },
      { action: "Newest line qty −", keys: "F3" },
      { action: "Customer search", keys: "F6" },
      { action: "Camera barcode scan", keys: "F5 / Shift+S" },
    ],
  },
  {
    title: "Checkout flow",
    rows: [
      { action: "Open checkout / next step", keys: "F9" },
      { action: "Back", keys: "Esc" },
      { action: "Complete sale (payment step)", keys: "F10 / Shift+Enter" },
      { action: "Express cash (walk-in)", keys: "Shift+E" },
      { action: "Express card (walk-in)", keys: "Shift+D" },
    ],
  },
  {
    title: "Cart & quotes",
    rows: [
      { action: "Clear cart", keys: "Shift+C" },
      { action: "Hold / park cart", keys: "Shift+H" },
      { action: "Open parked carts", keys: "Shift+P" },
      { action: "Save quote", keys: "Shift+Q" },
      { action: "Open quotes", keys: "Shift+O" },
      { action: "AI product list scan", keys: "Shift+A" },
    ],
  },
  {
    title: "Modes & tools",
    rows: [
      { action: "POS return", keys: "Shift+R" },
      { action: "Exchange", keys: "Shift+X" },
      { action: "Retail / wholesale", keys: "Shift+W" },
      { action: "Recent sales", keys: "Shift+T" },
      { action: "Cash register", keys: "Shift+G" },
      { action: "Classic / checkout layout", keys: "Shift+L" },
      { action: "Customer display", keys: "Shift+M" },
      { action: "Advance / job sale", keys: "Shift+J" },
      { action: "Split tender", keys: "Shift+B" },
    ],
  },
  {
    title: "Payment method (payment step)",
    rows: [
      { action: "Cash", keys: "1" },
      { action: "Card", keys: "2" },
      { action: "Bank transfer", keys: "3" },
      { action: "KoKo", keys: "4" },
      { action: "MintPay", keys: "5" },
      { action: "Pazy", keys: "6" },
    ],
  },
  {
    title: "Catalog filter",
    rows: [
      { action: "All items", keys: "Alt+1" },
      { action: "Products only", keys: "Alt+2" },
      { action: "Services only", keys: "Alt+3" },
      { action: "Reload products", keys: "Alt+4" },
    ],
  },
  {
    title: "Notes",
    rows: [
      { action: "Plain Enter = barcode scanner only", keys: "—" },
      { action: "Express pay = walk-in cart only", keys: "—" },
      { action: "Type in a field → Shift keys paused", keys: "—" },
    ],
  },
];

const normalizeCourierTrackingScan = (raw: string): string => {
  return raw.replace(/[\r\n\t]/g, "").trim().toUpperCase();
};

const mapScannedToProduct = (scanned: ScannedProduct): Product => ({
  id: scanned.id,
  productId: scanned.productId,
  name: scanned.name,
  price: scanned.unitPrice,
  costPrice: 0,
  stock: scanned.isService ? 9999 : scanned.stock,
  category: scanned.category ?? "other",
  brand: scanned.brand,
  model: scanned.model,
  warrantyMonths: scanned.warrantyMonths ?? 0,
  productCode: scanned.productCode,
  isService: scanned.isService ?? false,
  isMadeToOrder: scanned.isMadeToOrder ?? false,
  requiresUsedProducts: scanned.requiresUsedProducts ?? false,
});

// ─── Step indicator ───────────────────────────────────────────────────────────

const steps: { key: CheckoutStep; label: string }[] = [
  { key: "cart", label: "Cart" },
  { key: "customer", label: "Customer" },
  { key: "payment", label: "Payment" },
  { key: "success", label: "Done" },
];

const stepIndex = (s: CheckoutStep) => steps.findIndex((x) => x.key === s);

const StepBar: React.FC<{ current: CheckoutStep }> = ({ current }) => {
  const ci = stepIndex(current);
  return (
    <div className="flex items-center gap-1 mb-4">
      {steps.map((s, i) => (
        <React.Fragment key={s.key}>
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              i < ci
                ? "bg-green-100 text-green-700"
                : i === ci
                  ? "bg-brand-orange text-primary-foreground"
                  : "bg-gray-100 text-gray-400"
            }`}
          >
            {i < ci ? (
              <CheckCircle className="w-3.5 h-3.5" />
            ) : (
              <span>{i + 1}</span>
            )}
            {s.label}
          </div>
          {i < steps.length - 1 && (
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 ${i < ci ? "text-green-400" : "text-gray-300"}`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

type QuickPOSPageProps = {
  /** Out-of-stock pre-order till: catalog shows OOS products only; sales are AWAITING_STOCK. */
  preOrderMode?: boolean;
};

const QuickPOSPage: React.FC<QuickPOSPageProps> = ({ preOrderMode = false }) => {
  const { user } = useAuth();
  const { hasCourierAccess, canViewProductCost } = usePermissions();
  const canViewCashBalance = useCanViewCashDrawerBalance();
  const canUseCourier = hasCourierAccess();
  const { getAllInventory, getVariantFilterOptions } = useInventory();
  const {
    createSale,
    updateSale,
    downloadInvoice,
    getSaleById,
    getPosSaleById,
    getPosStaffOptions,
    printAcknowledgement,
    silentPrintInvoice,
    getSales,
    getESCPOSData,
    cancelSale,
  } = useSales();
  const { tryPrintESCPOS } = usePrinter();
  const { searchCustomers, createCustomer } = useCustomer();
  const { getBranches, getLocationById } = useLocation();
  const {
    courierServices,
    courierSettings,
    createCourierShipment,
    fetchCourierServices,
    fetchCourierSettings,
  } = useCourier();
  const {
    getSettings: getPOSSettings,
    isConfigured: posSettingsConfigured,
    loadingSettings: posSettingsLoading,
  } = usePOSSettings();
  const posSettings = getPOSSettings();
  const { businessData, loadBusinessProfile } = useBusinessProfile();
  const { getActiveDrawer, getDayBalance, closeDrawer } = useCashDrawer();
  const { listHeldCarts, createHeldCart, getHeldCart, discardHeldCart } =
    usePosHeldCart();
  const {
    listQuotations,
    createQuotation,
    getQuotation,
    convertQuotation,
    voidQuotation,
  } = usePosQuotation();
  const { listExpenses, createExpense, voidExpense, getDaySummary } =
    usePosExpense();

  const isOrgAdmin = !user?.locationId && !user?.branchId;
  const navigate = useNavigate();
  const routeLocation = useRouteLocation();
  const openAllOrders = () => navigate(routeLocation.pathname.startsWith('/superadmin') ? '/superadmin/orders/monitor' : `/${routeLocation.pathname.split('/')[1]}/orders`);

  // ── Products
  const configuredTax = usePosTax();
  const [editingTax, setEditingTax] = useState<{ mode?: 'NONE' | 'INCLUSIVE' | 'EXCLUSIVE'; rate: number } | null>(null);
  const posTax = editingTax || configuredTax;
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [hasLoadedProducts, setHasLoadedProducts] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedItemType, setSelectedItemType] = useState<
    "all" | "products" | "services" | "reload"
  >(preOrderMode ? "products" : "all");
  const [variantFilters, setVariantFilters] = useState<VariantFilterSelection>({});
  const [variantGroups, setVariantGroups] = useState<VariantFilterGroup[]>([]);
  const [loadingVariantGroups, setLoadingVariantGroups] = useState(false);
  const [showVariantFilter, setShowVariantFilter] = useState(false);
  // Services and reload items have no variants, so the filter only applies to goods.
  const variantFilterApplies =
    selectedItemType === "all" || selectedItemType === "products";
  const variantFilterCount = variantFilterApplies
    ? countVariantSelections(variantFilters)
    : 0;
  const variantFiltersParam =
    variantFilterCount > 0 ? JSON.stringify(variantFilters) : "";
  const [productPage, setProductPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalProducts, setTotalProducts] = useState(0);
  const [jumpPageInput, setJumpPageInput] = useState("1");
  const [reloadProviderId, setReloadProviderId] = useState<string | null>(null);
  const [reloadPhone, setReloadPhone] = useState("");
  const [reloadAmount, setReloadAmount] = useState("");

  // ── Location selector (org admin only)
  const [locations, setLocations] = useState<LocationDetails[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");
  const posLocationId = user?.locationId || user?.branchId || selectedLocationId;
  const [selectedLocationDetails, setSelectedLocationDetails] =
    useState<LocationDetails | null>(null);

  const resolvePrinterConf = useCallback(() => {
    const locId =
      user?.locationId || user?.branchId || selectedLocationId || "";
    if (!locId) return null;
    const saved = getPrinterConfig(locId);
    if (saved) return saved;
    if (usesStarNativePrint()) {
      return createDefaultPrinterConfig();
    }
    return null;
  }, [user?.locationId, user?.branchId, selectedLocationId]);

  const resolveThermalFormat = useCallback(
    () =>
      resolveThermalPaperFormat(resolvePrinterConf(), posSettings.defaultFormat),
    [resolvePrinterConf, posSettings.defaultFormat],
  );

  // Only for the drawer overlay  memoised so the POS screen's frequent
  // re-renders do not re-parse localStorage each time.
  const drawerPrinterConf = useMemo(
    () => resolvePrinterConf(),
    [resolvePrinterConf],
  );

  // ── Scanner
  const [showScanner, setShowScanner] = useState(false);
  const [barcodeMatches, setBarcodeMatches] = useState<ScannedProduct[]>([]);
  const [showBarcodeSelect, setShowBarcodeSelect] = useState(false);
  const [lastScannedValue, setLastScannedValue] = useState<string>("");
  const { scanProduct, scanning } = useBarcode();
  const scannerBufferRef = useRef("");
  const scannerLastTimeRef = useRef(0);
  const productSearchInputRef = useRef<HTMLInputElement>(null);
  const customerSearchInputRef = useRef<HTMLInputElement>(null);
  const scannerMaxGapRef = useRef(0);
  const scannerTargetRef = useRef<EventTarget | null>(null);
  const scannerIdleTimerRef = useRef<number | null>(null);
  const scannerAutoCommitAtRef = useRef(0);
  // Cart list scroll container   newest line is shown at the top.
  const cartListRef = useRef<HTMLDivElement>(null);
  // "Sale by": staff member the sale is credited to (Sale.soldById).
  // "" = the logged-in user. Reset after every sale (clearCart).
  const [saleAssigneeId, setSaleAssigneeId] = useState("");
  const [saleStaffOptions, setSaleStaffOptions] = useState<
    Array<{ id: string; name: string; role?: string | null }>
  >([]);
  const [showShortcutHelp, setShowShortcutHelp] = useState(false);
  const [showHeldCarts, setShowHeldCarts] = useState(false);
  const [showCartExpanded, setShowCartExpanded] = useState(false);
  const [heldCarts, setHeldCarts] = useState<PosHeldCartRecord[]>([]);
  const [holdingCart, setHoldingCart] = useState(false);
  const [showHoldNoteModal, setShowHoldNoteModal] = useState(false);
  const [holdNoteDraft, setHoldNoteDraft] = useState("");
  const cartBackupRestoredRef = useRef(false);

  // ── Cart
  const [cart, setCart] = useState<CartItem[]>([]);
  const [usedProductsLineId, setUsedProductsLineId] = useState<string | null>(null);
  const usedProductsLine = cart.find(item => item.id === usedProductsLineId);
  const { getActiveFreeOffers, getFreeOfferStock } = useFreeOffer();
  const [activeFreeOffers, setActiveFreeOffers] = useState<FreeOfferItem[]>([]);
  const [freePickerOffer, setFreePickerOffer] = useState<FreeOfferItem | null>(null);
  const [freePickerEntitlement, setFreePickerEntitlement] = useState(0);
  const [freePickerStock, setFreePickerStock] = useState<
    Record<string, number> | "error" | null
  >(null);
  const [originalEditStock, setOriginalEditStock] = useState(() => new Map<string, number>());
  const [skippedFreeOfferIds, setSkippedFreeOfferIds] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getActiveFreeOffers();
        const list = res?.data || res || [];
        if (!cancelled) setActiveFreeOffers(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) setActiveFreeOffers([]);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Mount once  avoid fetchData identity loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openFreePickerForOffer = useCallback(
    (offer: FreeOfferItem, entitlement: number) => {
      setSkippedFreeOfferIds((prev) => {
        if (!prev.has(offer.id)) return prev;
        const next = new Set(prev);
        next.delete(offer.id);
        return next;
      });
      setFreePickerStock(null);
      setFreePickerOffer(offer);
      setFreePickerEntitlement(entitlement);
    },
    [],
  );

  useEffect(() => {
    if (!freePickerOffer) return;
    let cancelled = false;
    setFreePickerStock(null);
    getFreeOfferStock(freePickerOffer.id, posLocationId || undefined)
      .then((stock) => {
        if (!cancelled) setFreePickerStock(stock ?? "error");
      })
      .catch(() => {
        if (!cancelled) setFreePickerStock("error");
      });
    return () => {
      cancelled = true;
    };
  }, [freePickerOffer, getFreeOfferStock, posLocationId]);

  const freePickerRows = useMemo<FreePickRow[]>(() => {
    if (!freePickerOffer || !freePickerStock || freePickerStock === "error") return [];

    const cartUsage = new Map<string, number>();
    const currentSelection = new Map<string, number>();
    for (const line of cart) {
      const quantities = line.isFreeItem && line.freeOfferId === freePickerOffer.id
        ? currentSelection
        : cartUsage;
      quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
    }

    let remainingEntitlement = freePickerEntitlement;
    return (freePickerOffer.eligibleItems ?? []).map(({ productId, product }) => {
      const stock = Math.max(0, roundQty(
        (freePickerStock[productId] ?? 0) +
        (originalEditStock.get(productId) ?? 0) -
        (cartUsage.get(productId) ?? 0),
      ));
      const quantity = Math.min(
        currentSelection.get(productId) ?? 0,
        Math.floor(stock),
        remainingEntitlement,
      );
      remainingEntitlement -= quantity;
      return { productId, name: product?.name || productId, stock, quantity };
    });
  }, [cart, freePickerEntitlement, freePickerOffer, freePickerStock, originalEditStock]);

  const skipFreeOffer = useCallback((offerId: string) => {
    setSkippedFreeOfferIds((prev) => {
      const next = new Set(prev);
      next.add(offerId);
      return next;
    });
    setCart((prev) =>
      prev.filter((l) => !(l.isFreeItem && l.freeOfferId === offerId)),
    );
    setFreePickerOffer((cur) => (cur?.id === offerId ? null : cur));
    toast.success("Free offer skipped");
  }, []);

  const applyFreePicker = useCallback(
    (rows: FreePickRow[]) => {
      if (!freePickerOffer) return;
      const offerId = freePickerOffer.id;
      setSkippedFreeOfferIds((prev) => {
        if (!prev.has(offerId)) return prev;
        const next = new Set(prev);
        next.delete(offerId);
        return next;
      });
      setCart((prev) => {
        const without = prev.filter(
          (l) => !(l.isFreeItem && l.freeOfferId === offerId),
        );
        const freeLines: CartItem[] = rows
          .filter((r) => r.quantity > 0)
          .map((r) => ({
            id: `free:${offerId}:${r.productId}`,
            productId: r.productId,
            name: r.name,
            price: 0,
            costPrice: 0,
            quantity: r.quantity,
            stock: r.stock,
            category: "FREE",
            warrantyMonths: 0,
            isService: false,
            isReload: false,
            lineDiscountType: "FIXED" as const,
            lineDiscountValue: 0,
            isFreeItem: true,
            freeOfferId: offerId,
            freeOfferName: freePickerOffer.name,
            freeOfferBuyQty: Number(freePickerOffer.buyQuantity),
            freeOfferFreeQty: Number(freePickerOffer.freeQuantity),
            issueWarranty: false,
          }));
        return [...without, ...freeLines];
      });
      toast.success("Free items applied");
    },
    [freePickerOffer],
  );
  const [keypadProduct, setKeypadProduct] = useState<Product | null>(null);
  const customerDisplaySessionRef = useRef<string | null>(null);
  const customerDisplayWindowRef = useRef<Window | null>(null);
  const lastDisplayItemIdRef = useRef<string | null>(null);
  const [customerDisplayActive, setCustomerDisplayActive] = useState(false);

  // ── Checkout wizard
  const [step, setStep] = useState<CheckoutStep>("cart");
  const [posLayout, setPosLayout] = useState<QuickPosLayout>(readQuickPosLayout);
  const isCheckoutLayout = posLayout === "checkout";
  const cartFreeOffers = activeFreeOffers.flatMap((offer) => {
    const paid = cart
      .filter((line) => !line.isFreeItem && line.productId === offer.triggerProductId)
      .reduce((sum, line) => sum + Number(line.quantity), 0);
    const ent = computeFreeEntitlement(paid, Number(offer.buyQuantity), Number(offer.freeQuantity));
    if (ent <= 0) return [];

    const freeSel = cart
      .filter((line) => line.isFreeItem && line.freeOfferId === offer.id)
      .reduce((sum, line) => sum + Number(line.quantity), 0);
    return [{ offer, ent, freeSel }];
  });

  const changePosLayout = useCallback((next: QuickPosLayout) => {
    setPosLayout(next);
    persistQuickPosLayout(next);
  }, []);

  useEffect(() => {
    persistQuickPosLayout(posLayout);
  }, [posLayout]);

  // ── Customer step
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerResult | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const customerSearchTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // ── Optional courier delivery
  const [courierEnabled, setCourierEnabled] = useState(false);
  const [selectedCourierId, setSelectedCourierId] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [recipientCity, setRecipientCity] = useState("");
  const [recipientPostalCode, setRecipientPostalCode] = useState("");
  const [courierWeight, setCourierWeight] = useState(1);
  const [courierTrackingNumber, setCourierTrackingNumber] = useState("");
  const [showCourierTrackingScanner, setShowCourierTrackingScanner] =
    useState(false);
  const courierTrackingInputRef = useRef<HTMLInputElement>(null);
  const [shippingCharge, setShippingCharge] = useState(0);
  const [insuranceCharge, setInsuranceCharge] = useState(0);
  const [additionalCharges, setAdditionalCharges] = useState(0);

  // ── Payment step
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [saleDate, setSaleDate] = useState('');
  const [accountingMethod, setAccountingMethod] = useState("");
  const configuredMethods = useAccountingMethods();
  const customBankMethods = configuredMethods.filter((method) => !method.builtin && method.settlementMode === 'DIRECT');
  const paymentMethodRef = useRef<PaymentMethod>("CASH");
  paymentMethodRef.current = paymentMethod;
  const [splitRows, setSplitRows] = useState<SplitTenderRow[]>([]);
  const splitRowIdRef = useRef(2);
  const [cashReceived, setCashReceived] = useState("");
  const [partialAmountInput, setPartialAmountInput] = useState("");
  const [isAdvancePayment, setIsAdvancePayment] = useState(false);
  const [advanceDueDate, setAdvanceDueDate] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [discountType, setDiscountType] = useState<"FIXED" | "PERCENTAGE">(
    "FIXED",
  );
  /** Second sequential % when org multiple-discounts is enabled. */
  const [discountPercent2, setDiscountPercent2] = useState("");
  const [notes, setNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  // Optional Sale Job (POS work order). Auto-created after the sale regardless of
  // payment type (full / advance / partial).
  const [saleJob, setSaleJob] = useState<SaleJobFormValue>({
    isJob: false,
    jobType: "PHOTO_FRAME",
    title: "",
  });

  // ── Cash drawer gate
  const [drawerChecked, setDrawerChecked] = useState(false);
  const [drawerIsOpen, setDrawerIsOpen] = useState(false);
  const [activeDrawerRecord, setActiveDrawerRecord] =
    useState<CashDrawerRecord | null>(null);
  const [dayBalance, setDayBalance] = useState<DayBalanceSummary | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [showCloseRegister, setShowCloseRegister] = useState(false);
  const [closingCash, setClosingCash] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [useClosingDenominations, setUseClosingDenominations] = useState(false);
  const [closingDenominations, setClosingDenominations] = useState<Record<string, number>>({});
  const [registerBusy, setRegisterBusy] = useState(false);
  const [recentSales, setRecentSales] = useState<RecentPosSale[]>([]);
  const [hideRecentSales, setHideRecentSales] = useState(readHideRecentSales);
  const [showRecentSales, setShowRecentSales] = useState(false);
  const [reprintingSaleId, setReprintingSaleId] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [saleToCancel, setSaleToCancel] = useState<RecentPosSale | null>(null);
  const [cancellingSaleId, setCancellingSaleId] = useState<string | null>(null);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [editingSaleNumber, setEditingSaleNumber] = useState<string | null>(
    null,
  );
  const [loadingEditSaleId, setLoadingEditSaleId] = useState<string | null>(
    null,
  );
  const [showPosReturn, setShowPosReturn] = useState(false);
  const [showPosExchange, setShowPosExchange] = useState(false);
  const [quotations, setQuotations] = useState<PosQuotationRecord[]>([]);
  const [showQuotations, setShowQuotations] = useState(false);
  const [showAiListScan, setShowAiListScan] = useState(false);
  const [savingQuote, setSavingQuote] = useState(false);
  const [openQuoteId, setOpenQuoteId] = useState<string | null>(null);
  const [loyaltyRedeemInput, setLoyaltyRedeemInput] = useState("");
  const [daySummary, setDaySummary] = useState<PosDaySummary | null>(null);
  const [posExpenses, setPosExpenses] = useState<PosExpenseRecord[]>([]);
  const [pettyAmount, setPettyAmount] = useState("");
  const [pettyCategory, setPettyCategory] = useState("OTHER");
  const [pettyNote, setPettyNote] = useState("");
  const [pettyMethod, setPettyMethod] = useState("CASH");
  const [savingPetty, setSavingPetty] = useState(false);
  const [useWholesalePrices, setUseWholesalePrices] = useState(false);

  // ── Success step
  const [saleResult, setSaleResult] = useState<SaleResult | null>(null);
  const [isPrintOptionsOpen, setIsPrintOptionsOpen] = useState(false);
  const [isShareBillOpen, setIsShareBillOpen] = useState(false);
  const [showCashDrawer, setShowCashDrawer] = useState(false);

  const playScanSuccessBeep = useCallback(() => {
    try {
      const audioCtx = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1046.5, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.06, audioCtx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioCtx.currentTime + 0.11,
      );
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
      osc.onended = () => {
        void audioCtx.close();
      };
    } catch {
      // Ignore audio errors (browser policy / unsupported device).
    }
  }, []);

  // ─── Cash drawer check on mount ──────────────────────────────────────────────

  useEffect(() => {
    if (isOrgAdmin) {
      // Org admin not tied to a specific location   skip the gate
      setDrawerChecked(true);
      setDrawerIsOpen(true);
      return;
    }
    const locationId = user?.locationId || user?.branchId;
    if (!locationId) return;
    getActiveDrawer(locationId)
      .then((res: any) => {
        const drawer = (res?.data as CashDrawerRecord | null) ?? null;
        setActiveDrawerRecord(drawer);
        setDrawerIsOpen(!!drawer);
      })
      .catch(() => {
        // On error, allow POS (don't block on network issues)
        setDrawerIsOpen(true);
      })
      .finally(() => setDrawerChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.locationId, user?.branchId, isOrgAdmin]);

  // ─── Load products ──────────────────────────────────────────────────────────

  // ── Load branches for org admin
  useEffect(() => {
    if (!isOrgAdmin) return;
    getBranches()
      .then((res: any) => {
        const data = res?.data;
        const list: LocationDetails[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.locations)
            ? data.locations
            : Array.isArray(data?.branches)
              ? data.branches
              : [];
        setLocations(list);
        if (list.length === 1) setSelectedLocationId(list[0].id);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOrgAdmin]);

  useEffect(() => {
    const locationId = user?.locationId || user?.branchId || selectedLocationId;
    if (!locationId) {
      setSelectedLocationDetails(null);
      return;
    }

    const localMatch = locations.find((location) => location.id === locationId);
    if (localMatch) {
      setSelectedLocationDetails(localMatch);
    }

    let cancelled = false;
    getLocationById(locationId)
      .then((res: any) => {
        if (cancelled) return;
        const data = res?.data?.location || res?.data;
        if (data) setSelectedLocationDetails(data as LocationDetails);
      })
      .catch(() => {
        if (!cancelled && !localMatch) setSelectedLocationDetails(null);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.locationId, user?.branchId, selectedLocationId, locations]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedProductSearch(productSearch.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [productSearch]);

  useEffect(() => {
    setProductPage(1);
  }, [
    debouncedProductSearch,
    selectedCategory,
    selectedItemType,
    variantFiltersParam,
    pageSize,
    user?.locationId,
    user?.branchId,
    selectedLocationId,
  ]);

  useEffect(() => {
    setSelectedCategory("all");
  }, [selectedItemType]);

  useEffect(() => {
    setJumpPageInput(String(productPage));
  }, [productPage]);

  const staffDiscountHidden = businessData?.posStaffDiscountHidden ?? false;
  const staffCanViewCost = canViewProductCost(
    businessData?.posStaffCostHidden ?? false,
  );
  const multipleDiscountsEnabled =
    businessData?.posEnableMultipleDiscounts ?? false;
  const allowBackdatedSales =
    businessData?.posAllowBackdatedSales ?? posSettings.allowBackdatedSales;
  const customerDisplayEnabled =
    businessData?.posCustomerDisplayEnabled ?? false;
  const poleDisplay = usePoleDisplay();
  const orgDefaultDiscountType =
    businessData?.posDefaultDiscountType ?? ("FIXED" as const);
  const orgDefaultDiscountValue = Number(businessData?.posDefaultDiscountValue ?? 0);

  useEffect(() => {
    if (!staffDiscountHidden) return;
    if (orgDefaultDiscountValue > 0) {
      setDiscountAmount(String(orgDefaultDiscountValue));
      setDiscountType(orgDefaultDiscountType);
      setDiscountPercent2("");
    } else {
      setDiscountAmount("");
      setDiscountPercent2("");
    }
  }, [staffDiscountHidden, orgDefaultDiscountType, orgDefaultDiscountValue]);

  // When multiple discounts turn on, bill discounts are percentage-only.
  useEffect(() => {
    if (!multipleDiscountsEnabled) return;
    setDiscountType("PERCENTAGE");
  }, [multipleDiscountsEnabled]);

  const mapInventoryItemToProduct = useCallback((i: InventoryItem): Product => {
    const unitPrice = Number(i.product?.unitPrice) || 0;
    const discountInfo = i.product?.discountInfo ?? null;
    const uom = i.product as
      | {
          sellBy?: string;
          unitOfMeasure?: string;
          qtyStep?: number;
          minSaleQty?: number;
          qtyDecimals?: number;
        }
      | undefined;
    const effectivePrice = discountInfo
      ? discountInfo.effectivePrice
      : unitPrice;
    return {
      id: i.id,
      productId: i.productId,
      name: i.product?.name ?? "Unknown",
      price: effectivePrice,
      originalPrice: discountInfo ? unitPrice : undefined,
      costPrice: Number(i.product?.costPrice) || 0,
      wholesalePrice: Number(i.product?.wholesalePrice) || 0,
      discountInfo,
      stock: i.availableQuantity || 0,
      category: i.product?.category?.name?.toLowerCase() ?? "other",
      image: i.product?.primaryImage,
      brand: i.product?.brand,
      model: i.product?.model,
      warrantyMonths: i.product?.warrantyMonths || 0,
      productCode: i.product?.productCode,
      isService: i.product?.isService ?? false,
      requiresUsedProducts: i.product?.requiresUsedProducts ?? false,
      isMadeToOrder: i.product?.isMadeToOrder ?? false,
      isReload: i.product?.isReload ?? false,
      trackSerials: i.product?.trackSerials ?? false,
      sellBy: (uom?.sellBy ?? "UNIT") as SellBy,
      unitOfMeasure: (uom?.unitOfMeasure ?? "PCS") as UnitOfMeasure,
      qtyStep: Number(uom?.qtyStep ?? 1),
      minSaleQty: Number(uom?.minSaleQty ?? 1),
      qtyDecimals: Number(uom?.qtyDecimals ?? 0),
    };
  }, []);

  const loadProducts = useCallback(async () => {
    const locationId = user?.locationId || user?.branchId || selectedLocationId;
    // For org admin, load all inventory for the business (no location filter needed);
    // the inventory hook auto-scopes by businessId
    try {
      setLoadingProducts(true);
      const itemType = preOrderMode ? "products" : selectedItemType;
      const filters: Record<string, unknown> = {
        sortBy: "name",
        sortOrder: "asc",
        includeDiscount: true,
        // Pre-order till needs zero-qty rows; normal Quick POS stays in-stock only.
        availableOnly: !preOrderMode,
        includeServices:
          !preOrderMode &&
          selectedItemType !== "reload",
        itemType,
        page: productPage,
        limit: pageSize,
      };
      if (locationId) filters.locationId = locationId;
      if (debouncedProductSearch) filters.search = debouncedProductSearch;
      if (selectedCategory !== "all") filters.category = selectedCategory;
      if (variantFiltersParam) filters.variantFilters = variantFiltersParam;
      if (preOrderMode) filters.status = "out_of_stock";
      const response = await getAllInventory(filters as any);
      if (response?.data) {
        const payload = response.data as any;
        const pagination = payload?.pagination;
        const items: InventoryItem[] = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.inventory)
            ? payload.inventory
            : Array.isArray(payload?.items)
              ? payload.items
              : [];

        setTotalProducts(Number(pagination?.total ?? items.length ?? 0));

        const totalPages = Number(pagination?.totalPages ?? 1);
        if (totalPages > 0 && productPage > totalPages) {
          setProductPage(totalPages);
          return;
        }

        setProducts(
          items
            .filter((i) => {
              if (!i.product?.isActive) return false;
              if (preOrderMode) {
                return (
                  !i.product?.isService &&
                  !i.product?.isReload &&
                  Number(i.quantity) <= 0
                );
              }
              return i.quantity > 0 || i.product?.isService || i.product?.isMadeToOrder;
            })
            .map((i) => mapInventoryItemToProduct(i)),
        );
      }
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoadingProducts(false);
      setHasLoadedProducts(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.locationId,
    user?.branchId,
    selectedLocationId,
    isOrgAdmin,
    productPage,
    pageSize,
    debouncedProductSearch,
    selectedCategory,
    selectedItemType,
    variantFiltersParam,
    mapInventoryItemToProduct,
    preOrderMode,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // The org's variant options decide whether the Variants button is shown at all.
  useEffect(() => {
    if (!user?.businessId) return;
    let cancelled = false;
    setLoadingVariantGroups(true);
    getVariantFilterOptions()
      .then((res) => {
        if (cancelled) return;
        const data = (res as any)?.data;
        setVariantGroups(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setVariantGroups([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVariantGroups(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.businessId]);

  // ─── Derived values ─────────────────────────────────────────────────────────

  const typeFilteredProducts = products.filter((p) => {
    if (selectedItemType === "products") return !p.isService && !p.isReload;
    if (selectedItemType === "services") return !!p.isService;
    if (selectedItemType === "reload") return !!p.isReload;
    return true;
  });
  // Pre-order till: only physical products that are out of stock (services/reload stay hidden).
  const stockFilteredProducts = preOrderMode
    ? typeFilteredProducts.filter(
        (p) => !p.isService && !p.isMadeToOrder && !p.isReload && Number(p.stock) <= 0,
      )
    : typeFilteredProducts;
  const categories = [
    "all",
    ...Array.from(new Set(stockFilteredProducts.map((p) => p.category))).sort(),
  ];
  const displayedProducts =
    selectedCategory === "all"
      ? stockFilteredProducts
      : stockFilteredProducts.filter((p) => p.category === selectedCategory);
  const totalPages = Math.max(1, Math.ceil((totalProducts || 0) / pageSize));

  const grossSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const lineDiscountTotal = cart.reduce((s, i) => s + lineDiscountLkr(i), 0);
  const subtotal = Math.max(0, grossSubtotal - lineDiscountTotal);
  const multiDiscountMath =
    multipleDiscountsEnabled && !staffDiscountHidden
      ? computeSequentialPercentDiscount(
          subtotal,
          discountAmount,
          discountPercent2,
        )
      : null;
  const billDiscount = (() => {
    if (multiDiscountMath) {
      return Math.min(multiDiscountMath.discountLkr, subtotal);
    }
    const d = parseFloat(discountAmount) || 0;
    if (d <= 0) return 0;
    if (discountType === "PERCENTAGE")
      return Math.min((subtotal * d) / 100, subtotal);
    return Math.min(d, subtotal);
  })();
  const displayDiscountPercentSum = multiDiscountMath?.displayPercentSum ?? 0;
  const loyaltyAvailable = Number(selectedCustomer?.loyaltyPoints) || 0;
  const loyaltyRedeem = Math.min(
    loyaltyAvailable,
    Math.max(0, Math.floor(parseFloat(loyaltyRedeemInput) || 0)),
  );
  const discountVal = Math.min(subtotal, billDiscount + loyaltyRedeem);
  const taxQuote = posTax.mode ? calculateDocumentTax(subtotal, discountVal, posTax.mode, posTax.rate) : null;
  const productTotal = taxQuote?.total ?? subtotal - discountVal;
  const courierPieces = cart.reduce((sum, item) => sum + item.quantity, 0);
  const courierChargesTotal =
    (Number(shippingCharge) || 0) +
    (Number(insuranceCharge) || 0) +
    (Number(additionalCharges) || 0);
  const total = courierEnabled
    ? productTotal + courierChargesTotal
    : productTotal;
  // Staff list for the "Sale by" picker (this branch + org-level users).
  useEffect(() => {
    let cancelled = false;
    getPosStaffOptions(posLocationId || undefined)
      .then((res: any) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setSaleStaffOptions(list);
        setSaleAssigneeId((cur) =>
          cur && !list.some((u: { id: string }) => u.id === cur) ? "" : cur,
        );
      })
      .catch(() => {
        if (!cancelled) setSaleStaffOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [posLocationId, getPosStaffOptions]);
  const change =
    paymentMethod === "CASH" && !isAdvancePayment
      ? Math.max(0, (parseFloat(cashReceived) || 0) - total)
      : 0;

  const mapStepToDisplayStatus = useCallback(
    (currentStep: CheckoutStep): CustomerDisplayStatus => {
      if (currentStep === "success") return "success";
      if (currentStep === "payment") return "payment";
      if (cart.length === 0) return "idle";
      return "cart";
    },
    [cart.length],
  );

  const syncCustomerDisplay = useCallback(() => {
    const displayItems = cart.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      lineTotal: cartLineTotal(item),
    }));

    const lastItem = (() => {
      const lastId = lastDisplayItemIdRef.current;
      const match = lastId
        ? cart.find((item) => item.id === lastId)
        : undefined;
      const item = match ?? cart[cart.length - 1];
      if (!item) return null;
      return {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        lineTotal: cartLineTotal(item),
      };
    })();

    // Counter-top serial pole display runs independently of the second-screen
    // window   it only needs the cable connected.
    renderPoleDisplay({
      items: displayItems,
      lastItem,
      total,
      status: mapStepToDisplayStatus(step),
      businessName: businessData?.name,
      change: change > 0 ? change : undefined,
    });

    const sessionId = customerDisplaySessionRef.current;
    if (!sessionId || !customerDisplayEnabled) return;

    const win = customerDisplayWindowRef.current;
    if (win && win.closed) {
      customerDisplaySessionRef.current = null;
      customerDisplayWindowRef.current = null;
      setCustomerDisplayActive(false);
      return;
    }

    publishCustomerDisplay({
      sessionId,
      businessName: businessData?.name,
      items: displayItems,
      lastItem,
      itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      discount: discountVal,
      total,
      status: mapStepToDisplayStatus(step),
      updatedAt: Date.now(),
    });
  }, [
    businessData?.name,
    cart,
    change,
    customerDisplayEnabled,
    discountVal,
    mapStepToDisplayStatus,
    step,
    subtotal,
    total,
  ]);

  useEffect(() => {
    syncCustomerDisplay();
    // poleDisplay.connected re-pushes the current cart the moment the
    // pole display cable comes online, instead of waiting for the next scan.
  }, [syncCustomerDisplay, poleDisplay.connected]);

  const openCustomerDisplay = useCallback(() => {
    if (!customerDisplayEnabled) return;

    const existing = customerDisplayWindowRef.current;
    if (existing && !existing.closed && customerDisplaySessionRef.current) {
      existing.focus();
      syncCustomerDisplay();
      return;
    }

    const sessionId = createCustomerDisplaySessionId();
    customerDisplaySessionRef.current = sessionId;
    void syncCustomerDisplay();
    void (async () => {
      const popup = await openCustomerDisplayWindow(sessionId);
      if (!popup) {
        customerDisplaySessionRef.current = null;
        toast.error("Pop-up blocked. Allow pop-ups to open the customer display.");
        return;
      }
      customerDisplayWindowRef.current = popup;
      setCustomerDisplayActive(true);
      syncCustomerDisplay();
      // Re-broadcast after the new window has time to subscribe.
      window.setTimeout(() => {
        syncCustomerDisplay();
      }, 300);
    })();
  }, [customerDisplayEnabled, syncCustomerDisplay]);

  useEffect(() => {
    return () => {
      const sessionId = customerDisplaySessionRef.current;
      if (sessionId) clearCustomerDisplay(sessionId);
    };
  }, []);

  // Partial payment derived values. Quick POS keeps walk-in full payment fast,
  // but supports cash advances and non-cash partial payments when requested.
  const parsedPartialAmount = parseFloat(partialAmountInput) || 0;
  const isDeferredBNPL =
    ["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) && !partialAmountInput;
  const isCourierCOD = courierEnabled && paymentMethod === "COD";
  const paidAmount =
    isCourierCOD
      ? 0
      :
    paymentMethod === "CASH" && isAdvancePayment
      ? parsedPartialAmount
      : paymentMethod !== "CASH"
      ? partialAmountInput
        ? parsedPartialAmount
        : total
      : total;
  const remainingBalance = Math.max(0, total - paidAmount);
  const isPartialPayment =
    !isCourierCOD &&
    !isDeferredBNPL &&
    ((paymentMethod === "CASH" && isAdvancePayment) ||
      paymentMethod !== "CASH") &&
    remainingBalance > 0.001;
  const nonCashChange =
    paymentMethod !== "CASH" && partialAmountInput
      ? Math.max(0, paidAmount - total)
      : 0;
  const canSplitPay =
    !courierEnabled &&
    !isAdvancePayment &&
    !["KOKO", "MINTPAY", "PAZY", "COD"].includes(paymentMethod);
  const isSplitTender = canSplitPay && splitRows.length >= 2;
  const splitAllocated = splitRows.reduce(
    (sum, row) => sum + (parseFloat(row.amount) || 0),
    0,
  );
  const splitRemainder = Math.round((total - splitAllocated) * 100) / 100;
  const splitOk =
    isSplitTender &&
    splitRows.filter((row) => (parseFloat(row.amount) || 0) > 0.001).length >=
      2 &&
    Math.abs(splitRemainder) < 0.05;

  const loadRecentSales = useCallback(async () => {
    if (!posLocationId) {
      setRecentSales([]);
      return;
    }
    try {
      const response = await getSales({
        locationId: posLocationId,
        status: "COMPLETED",
        page: 1,
        limit: 10,
      });
      const payload = (response as any)?.data;
      const rows = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];
      setRecentSales(
        rows.map((sale: any) => ({
          id: sale.id,
          saleNumber: sale.saleNumber || sale.sale_number || sale.id,
          totalAmount: Number(sale.totalAmount ?? sale.total_amount ?? 0),
          paymentMethod: String(sale.paymentMethod || sale.payment_method || ""),
          customerName: sale.customerName || sale.customer_name || undefined,
          createdAt: sale.createdAt || sale.created_at || "",
        })),
      );
    } catch {
      setRecentSales([]);
    }
  }, [getSales, posLocationId]);

  const openRegister = useCallback(async () => {
    const locationId = posLocationId;
    if (!locationId) {
      toast.error("Select a branch/location to view the register");
      return;
    }
    setShowRegister(true);
    setRegisterBusy(true);
    try {
      const [drawerRes, balanceRes, profitRes, expenseRes] = await Promise.all([
        getActiveDrawer(locationId),
        getDayBalance(locationId),
        getDaySummary(locationId),
        listExpenses(locationId),
      ]);
      const drawer = ((drawerRes as any)?.data as CashDrawerRecord | null) ?? null;
      setActiveDrawerRecord(drawer);
      if (!isOrgAdmin) setDrawerIsOpen(!!drawer);
      setDayBalance(((balanceRes as any)?.data as DayBalanceSummary | null) ?? null);
      setDaySummary(((profitRes as any)?.data as PosDaySummary | null) ?? null);
      const expenseRows = (expenseRes as any)?.data;
      setPosExpenses(Array.isArray(expenseRows) ? expenseRows : []);
    } catch {
      toast.error("Could not load register");
    } finally {
      setRegisterBusy(false);
    }
  }, [getActiveDrawer, getDayBalance, getDaySummary, listExpenses, isOrgAdmin, posLocationId]);

  const submitPettyExpense = async () => {
    if (!posLocationId) {
      toast.error("Select a branch/location first");
      return;
    }
    const amount = Number(pettyAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a petty cash amount");
      return;
    }
    setSavingPetty(true);
    try {
      const res = await createExpense({
        locationId: posLocationId,
        amount,
        category: pettyCategory,
        accountingMethod: pettyMethod,
        note: pettyNote.trim() || undefined,
      });
      if (!res?.success && !res?.data) {
        throw new Error(res?.message || "Failed to record expense");
      }
      toast.success("Petty cash recorded");
      setPettyAmount("");
      setPettyNote("");
      await openRegister();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not record expense");
    } finally {
      setSavingPetty(false);
    }
  };

  const submitCloseRegister = useCallback(async () => {
    if (!activeDrawerRecord?.id) {
      toast.error("No open register for this location");
      return;
    }
    const counted = parseFloat(closingCash);
    if (Number.isNaN(counted) || counted < 0) {
      toast.error("Enter counted cash");
      return;
    }
    setRegisterBusy(true);
    try {
      await closeDrawer(
        activeDrawerRecord.id,
        counted,
        closingNotes.trim() || undefined,
        {
          closingDenominations: useClosingDenominations
            ? closingDenominations
            : undefined,
        },
      );
      toast.success("Register closed");
      setShowCloseRegister(false);
      setShowRegister(false);
      setClosingCash("");
      setClosingNotes("");
      setUseClosingDenominations(false);
      setClosingDenominations({});
      setActiveDrawerRecord(null);
      if (!isOrgAdmin) setDrawerIsOpen(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not close register";
      toast.error(message);
    } finally {
      setRegisterBusy(false);
    }
  }, [
    activeDrawerRecord,
    closeDrawer,
    closingCash,
    closingNotes,
    isOrgAdmin,
    useClosingDenominations,
    closingDenominations,
  ]);

  const reprintRecentSale = useCallback(
    async (sale: RecentPosSale) => {
      setReprintingSaleId(sale.id);
      try {
        await silentPrintInvoice(sale.id, {
          format: resolveThermalFormat(),
          printerConf: resolvePrinterConf(),
        });
        toast.success(`Reprinted ${sale.saleNumber}`);
      } catch {
        toast.error("Failed to reprint. Check printer connection.");
      } finally {
        setReprintingSaleId(null);
      }
    },
    [resolvePrinterConf, resolveThermalFormat, silentPrintInvoice],
  );

  const openCancelRecentSale = useCallback((sale: RecentPosSale) => {
    setSaleToCancel(sale);
    setCancelModalOpen(true);
  }, []);

  const startEditRecentSale = useCallback(
    async (sale: RecentPosSale) => {
      if (cart.length > 0 && !editingSaleId) {
        const ok = window.confirm(
          "Current cart will be replaced with this sale. Continue?",
        );
        if (!ok) return;
      }
      setLoadingEditSaleId(sale.id);
      try {
        const res = await getPosSaleById(sale.id);
        const data = (res as any)?.data?.data ?? (res as any)?.data ?? res;
        if (!data?.id) throw new Error("Sale not found");
        if (data.importReference) throw new Error("Imported historical sales are read-only");

        if (data.shipment?.id || data.courierShipmentId) {
          throw new Error(
            "Courier sales cannot be edited from Recent. Update the shipment instead.",
          );
        }
        const refunds = data.saleRefunds || data.refunds || [];
        if (Array.isArray(refunds) && refunds.length > 0) {
          throw new Error("This sale has refunds and cannot be edited.");
        }
        const status = String(data.status || "").toUpperCase();
        if (
          status === "CANCELLED" ||
          status === "REFUNDED" ||
          status === "PARTIAL_REFUND"
        ) {
          throw new Error(`Cannot edit a ${status.toLowerCase()} sale.`);
        }

        const lines: CartItem[] = (
          data.saleItems ||
          data.items ||
          []
        ).map((item: any, idx: number) => {
          const product = item.product || {};
          const productId = item.productId || product.id;
          const catalog = products.find((p) => p.productId === productId);
          const qty = Number(item.quantity) || 1;
          const unitPrice = Number(item.unitPrice ?? item.unit_price ?? 0);
          const lineDiscount = Number(
            item.discountAmount ?? item.discount_amount ?? item.discount ?? 0,
          );
          const isReload =
            catalog?.isReload === true ||
            product.isReload === true ||
            Boolean(item.reloadPhone);
          const isService =
            catalog?.isService === true || product.isService === true;
          const liveStock = Number(catalog?.stock ?? 0);
          // Stock on shelf already excludes this sale's qty   add it back for edit.
          const editableStock = liveStock + qty;
          const serialized =
            Number(item.warrantyMonths || catalog?.warrantyMonths || 0) > 0 &&
            !isService &&
            !isReload;
          return {
            id: serialized || item.usedProducts?.length || product.requiresUsedProducts
              ? `edit-${item.id || idx}-${Date.now()}`
              : catalog?.id || productId,
            productId,
            usedProducts: item.usedProducts || [],
            requiresUsedProducts: product.requiresUsedProducts ?? catalog?.requiresUsedProducts ?? false,
            isMadeToOrder: item.deductOwnStock === false && !isService || product.isMadeToOrder || catalog?.isMadeToOrder || false,
            name: item.productName || product.name || catalog?.name || "Item",
            price: unitPrice,
            costPrice: Number(
              item.costPrice ?? product.costPrice ?? catalog?.costPrice ?? 0,
            ),
            quantity: qty,
            stock: editableStock,
            category:
              product.category?.name || catalog?.category || "General",
            warrantyMonths: Number(
              item.warrantyMonths || catalog?.warrantyMonths || 0,
            ),
            isService,
            isReload,
            reloadPhone: item.reloadPhone || undefined,
            serialNumber: item.serialNumber || undefined,
            ...(lineDiscount > 0
              ? {
                  lineDiscountType: "FIXED" as const,
                  lineDiscountValue: lineDiscount,
                }
              : {}),
          };
        });

        if (lines.length === 0) {
          throw new Error("Sale has no line items to edit.");
        }

        clearCart();
        const previouslySold = new Map<string, number>();
        for (const line of lines) {
          if (line.isService || line.isReload) continue;
          const previous = previouslySold.get(line.productId) ?? 0;
          previouslySold.set(line.productId, previous + line.quantity);
        }
        setOriginalEditStock(previouslySold);
        setCart(lines);
        lastDisplayItemIdRef.current = lines[lines.length - 1]?.id ?? null;

        const cust = data.customer;
        if (cust?.id) {
          setSelectedCustomer({
            id: cust.id,
            name: cust.name || data.customerName || "",
            phone: cust.phone || data.customerPhone || "",
            email: cust.email || data.customerEmail || "",
          } as any);
          setCustomerSearch(cust.name || data.customerName || "");
        } else {
          setSelectedCustomer(null);
          setCustomerSearch("");
        }
        setCustomerName(data.customerName || cust?.name || "");
        setCustomerPhone(data.customerPhone || cust?.phone || "");
        setCustomerEmail(data.customerEmail || cust?.email || "");

        const p1 = data.discountPercent1 ?? data.discount_percent_1;
        const p2 = data.discountPercent2 ?? data.discount_percent_2;
        if (
          multipleDiscountsEnabled &&
          (p1 != null || p2 != null) &&
          (Number(p1) > 0 || Number(p2) > 0)
        ) {
          setDiscountAmount(String(Number(p1) || 0));
          setDiscountPercent2(String(Number(p2) || 0));
          setDiscountType("PERCENTAGE");
        } else {
          const headerDiscount = Number(
            data.discountAmount ?? data.discount ?? 0,
          );
          if (headerDiscount > 0) {
            setDiscountAmount(String(headerDiscount));
            setDiscountType("FIXED");
          }
          setDiscountPercent2("");
        }

        const payments = data.salePayments || data.payments || [];
        if (Array.isArray(payments) && payments.length >= 2) {
          setSplitRows(
            payments.map((p: any, i: number) => ({
              id: `edit-pay-${i}`,
              method: (String(p.paymentMethod || p.method || "CASH").toUpperCase() ===
              "BANK_TRANSFER"
                ? "BANK_TRANSFER"
                : String(p.paymentMethod || p.method || "CASH").toUpperCase() ===
                    "CARD"
                  ? "CARD"
                  : "CASH") as SplitPayMethod,
              amount: String(Number(p.amount) || 0),
            })),
          );
        } else if (Array.isArray(payments) && payments.length === 1) {
          const pm = String(
            payments[0].paymentMethod || payments[0].method || data.paymentMethod || "CASH",
          ).toUpperCase();
          const method = (
            ["CARD", "BANK_TRANSFER", "KOKO", "MINTPAY", "PAYZY", "PAZY", "COD"].includes(pm)
              ? pm === "PAYZY"
                ? "PAZY"
                : pm
              : "CASH"
          ) as PaymentMethod;
          setPaymentMethod(method);
          paymentMethodRef.current = method;
          if (method === "CASH") {
            setCashReceived(String(Number(payments[0].amount) || 0));
          }
        } else if (data.paymentMethod) {
          const pm = String(data.paymentMethod).toUpperCase();
          const method = (
            ["CARD", "BANK_TRANSFER", "KOKO", "MINTPAY", "PAYZY", "PAZY"].includes(pm)
              ? pm === "PAYZY"
                ? "PAZY"
                : pm
              : "CASH"
          ) as PaymentMethod;
          setPaymentMethod(method);
          paymentMethodRef.current = method;
        }

        setEditingTax({ mode: data.taxMode || undefined, rate: Number(data.taxRate) || 0 });
        setEditingSaleId(data.id);
        setEditingSaleNumber(
          data.saleNumber || data.sale_number || sale.saleNumber,
        );
        setCourierEnabled(false);
        setShowRecentSales(false);
        setStep("cart");
        toast.success(
          `Editing ${data.saleNumber || sale.saleNumber}   update cart then save`,
        );
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : "Could not load sale for edit",
        );
      } finally {
        setLoadingEditSaleId(null);
      }
    },
    // clearCart is stable enough in this component; include deps used above
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart.length, editingSaleId, getPosSaleById, products],
  );

  const enableSplitTender = () => {
    const first: SplitPayMethod =
      paymentMethod === "CARD" || paymentMethod === "BANK_TRANSFER"
        ? paymentMethod
        : "CASH";
    const second: SplitPayMethod = first === "CASH" ? "CARD" : "CASH";
    splitRowIdRef.current = 2;
    setSplitRows([
      { id: "1", method: first, amount: total > 0 ? total.toFixed(2) : "" },
      { id: "2", method: second, amount: "" },
    ]);
    setPartialAmountInput("");
  };

  const updateSplitRow = (
    id: string,
    patch: Partial<Pick<SplitTenderRow, "method" | "amount" | "accountingMethod">>,
  ) => {
    setSplitRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const addSplitRow = () => {
    splitRowIdRef.current += 1;
    const used = new Set(splitRows.map((row) => row.method));
    const nextMethod =
      SPLIT_PAY_OPTIONS.find((opt) => !used.has(opt.val))?.val || "CASH";
    setSplitRows((prev) => [
      ...prev,
      {
        id: String(splitRowIdRef.current),
        method: nextMethod,
        amount: splitRemainder > 0 ? splitRemainder.toFixed(2) : "",
      },
    ]);
  };

  const removeSplitRow = (id: string) => {
    setSplitRows((prev) => {
      const next = prev.filter((row) => row.id !== id);
      return next.length < 2 ? [] : next;
    });
  };

  // ─── Barcode scan handler ───────────────────────────────────────────────────

  const resolveProductFromScan = (scanned: ScannedProduct): Product =>
    products.find(
      (p) => p.productId === scanned.productId || p.id === scanned.id,
    ) ?? mapScannedToProduct(scanned);

  const addScannedProductToCart = (scanned: ScannedProduct) => {
    const product = resolveProductFromScan(scanned);
    const inCart = cart.find((i) => i.id === product.id);
    const canAdd =
      preOrderMode ||
      product.isService ||
      (product.stock > 0 &&
        (inCart ? inCart.quantity < product.stock : true));
    if (!canAdd) {
      toast.error(`${product.name} is out of stock`);
      return;
    }
    addToCart(product);
    playScanSuccessBeep();
    setProductSearch("");
    setShowScanner(false);
  };

  const handleBarcodeScan = async (
    value: string,
    opts?: { fromSearchInput?: boolean },
  ) => {
    // The first scanned character is not swallowed (it cannot be told apart
    // from normal typing yet), so it lands in the search box   clear it.
    if (opts?.fromSearchInput) setProductSearch("");
    // Admins on a chosen branch look up that branch's stock.
    const matches = await scanProduct(value, true, posLocationId || undefined);
    if (!matches || matches.length === 0) {
      // Leave the text in the search box so a typed code/name still searches.
      if (opts?.fromSearchInput) setProductSearch(value);
      toast.error(`No product found for: ${value}`);
      return;
    }

    const availableMatches = preOrderMode
      ? matches.filter((m) => !m.isService && !m.isMadeToOrder && Number(m.stock) <= 0)
      : matches.filter((m) => m.isService || m.stock > 0);
    if (availableMatches.length === 0) {
      toast.error(
        preOrderMode
          ? `No out-of-stock product found for: ${value}`
          : `Products are out of stock for: ${value}`,
      );
      return;
    }

    if (availableMatches.length > 1) {
      setLastScannedValue(value);
      setBarcodeMatches(availableMatches);
      setShowBarcodeSelect(true);
      setShowScanner(false);
      return;
    }

    addScannedProductToCart(availableMatches[0]);
  };

  const handleBarcodeProductSelect = (scanned: ScannedProduct) => {
    const product = resolveProductFromScan(scanned);
    const inCart = cart.find((i) => i.id === product.id);
    const canAdd =
      product.isService ||
      (product.stock > 0 && (inCart ? inCart.quantity < product.stock : true));
    if (!canAdd) {
      toast.error(`${product.name} is out of stock`);
    } else {
      addToCart(product);
      playScanSuccessBeep();
      setProductSearch("");
    }
    setShowBarcodeSelect(false);
    setBarcodeMatches([]);
  };

  const handleBarcodeScanRef = useRef(handleBarcodeScan);
  useEffect(() => {
    handleBarcodeScanRef.current = handleBarcodeScan;
  });

  const applyCourierTrackingScan = useCallback(
    (raw: string, options?: { silent?: boolean }) => {
      const normalized = normalizeCourierTrackingScan(raw);
      if (normalized.length < COURIER_TRACKING_MIN_LENGTH) {
        if (!options?.silent) {
          toast.error("Invalid tracking barcode");
        }
        return false;
      }
      setCourierTrackingNumber(normalized);
      playScanSuccessBeep();
      if (!options?.silent) {
        toast.success(`Tracking number: ${normalized}`, { duration: 2000 });
      }
      return true;
    },
    [playScanSuccessBeep],
  );

  const applyCourierTrackingScanRef = useRef(applyCourierTrackingScan);
  useEffect(() => {
    applyCourierTrackingScanRef.current = applyCourierTrackingScan;
  });

  const courierEnabledRef = useRef(courierEnabled);
  const isCourierStockAdjustmentOnlyRef = useRef(false);
  const stepRef = useRef(step);
  useEffect(() => {
    courierEnabledRef.current = courierEnabled;
  }, [courierEnabled]);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  const shouldCaptureCourierTrackingScan = () =>
    courierEnabledRef.current &&
    isCourierStockAdjustmentOnlyRef.current &&
    (stepRef.current === "customer" || stepRef.current === "payment");

  useEffect(() => {
    const clearIdleTimer = () => {
      if (scannerIdleTimerRef.current !== null) {
        window.clearTimeout(scannerIdleTimerRef.current);
        scannerIdleTimerRef.current = null;
      }
    };
    const resetBuffer = () => {
      scannerBufferRef.current = "";
      scannerLastTimeRef.current = 0;
      scannerMaxGapRef.current = 0;
    };
    const commitScan = (value: string) => {
      const target = scannerTargetRef.current;
      scannerTargetRef.current = null;
      if (shouldCaptureCourierTrackingScan()) {
        applyCourierTrackingScanRef.current(value);
      } else {
        handleBarcodeScanRef.current(value, {
          fromSearchInput:
            !!target && target === productSearchInputRef.current,
        });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (showScanner || showBarcodeSelect || showCourierTrackingScanner || showPosReturn)
        return;
      if (isComposingOrUnicodeKey(e)) {
        scannerBufferRef.current = "";
        scannerLastTimeRef.current = 0;
        clearIdleTimer();
        scannerMaxGapRef.current = 0;
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const now = Date.now();

      if (e.key === "Enter") {
        clearIdleTimer();
        const value = scannerBufferRef.current;
        resetBuffer();
        if (value.length >= SCANNER_MIN_LENGTH) {
          e.preventDefault();
          commitScan(value);
        } else if (now - scannerAutoCommitAtRef.current < 400) {
          // Late Enter suffix after an idle auto-commit   swallow it so it
          // cannot click a focused button.
          e.preventDefault();
        }
      } else if (e.key === "Escape") {
        clearIdleTimer();
        resetBuffer();
      } else if (e.key.length === 1) {
        clearIdleTimer();
        if (
          scannerLastTimeRef.current &&
          now - scannerLastTimeRef.current > SCANNER_RESET_AFTER_MS
        ) {
          resetBuffer();
        }
        if (!scannerBufferRef.current) scannerTargetRef.current = e.target;

        const interKeyDelay = scannerLastTimeRef.current
          ? now - scannerLastTimeRef.current
          : 0;
        scannerBufferRef.current += e.key;
        scannerLastTimeRef.current = now;
        if (interKeyDelay > scannerMaxGapRef.current) {
          scannerMaxGapRef.current = interKeyDelay;
        }

        if (interKeyDelay > 0 && interKeyDelay <= SCANNER_HID_THRESHOLD_MS) {
          // Scanner input should not leak into active text fields.
          e.preventDefault();
        }

        // Scanner with no Enter suffix: auto-add once the burst stops.
        // Only when the burst was scanner-fast, and only from the product
        // search box or a non-text element, so typing elsewhere is untouched.
        const target = scannerTargetRef.current;
        const autoTargetOk =
          target === productSearchInputRef.current ||
          !isEditableKeyboardTarget(target);
        if (
          autoTargetOk &&
          scannerBufferRef.current.length >= SCANNER_MIN_LENGTH &&
          scannerMaxGapRef.current <= SCANNER_AUTO_MAX_GAP_MS
        ) {
          scannerIdleTimerRef.current = window.setTimeout(() => {
            scannerIdleTimerRef.current = null;
            const value = scannerBufferRef.current;
            resetBuffer();
            if (value.length < SCANNER_MIN_LENGTH) return;
            scannerAutoCommitAtRef.current = Date.now();
            commitScan(value);
          }, SCANNER_IDLE_COMMIT_MS);
        }
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      clearIdleTimer();
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [showScanner, showBarcodeSelect, showCourierTrackingScanner, showPosReturn]);

  // ─── Cart actions ───────────────────────────────────────────────────────────

  const hasWholesalePrice = (p: { wholesalePrice?: number }) =>
    Number(p.wholesalePrice) > 0;

  const wholesaleUnitPrice = (
    product: { price: number; wholesalePrice?: number },
    wholesale: boolean,
  ) =>
    wholesale && hasWholesalePrice(product)
      ? Number(product.wholesalePrice)
      : product.price;

  const applyWholesaleMode = (next: boolean) => {
    setUseWholesalePrices(next);
    const catalogPrices = (item: CartItem) => {
      const product = products.find((p) => p.productId === item.productId);
      return {
        retailPrice: item.retailPrice ?? product?.price,
        wholesalePrice: item.wholesalePrice ?? product?.wholesalePrice,
      };
    };
    const missing = next
      ? cart.filter(
          (item) =>
            !item.isReload &&
            !item.isFreeItem &&
            !(Number(catalogPrices(item).wholesalePrice) > 0),
        ).length
      : 0;
    setCart((prev) =>
      prev.map((item) => {
        if (item.isReload || item.isFreeItem) return item;
        const { retailPrice, wholesalePrice } = catalogPrices(item);
        if (retailPrice == null) return item;
        return {
          ...item,
          retailPrice,
          wholesalePrice,
          price: wholesaleUnitPrice({ price: retailPrice, wholesalePrice }, next),
        };
      }),
    );
    toast.success(next ? "Wholesale prices on" : "Retail prices on");
    if (missing > 0) {
      toast(
        `${missing} item${missing === 1 ? "" : "s"} ha${missing === 1 ? "s" : "ve"} no wholesale price   kept at retail`,
        { icon: "ℹ️" },
      );
    }
  };

  const updateLinePrice = (id: string, value: number) => {
    if (!Number.isFinite(value) || value < 0) return;
    const line = cart.find((i) => i.id === id);
    if (!line || line.isReload || line.isFreeItem) return;
    if (
      staffCanViewCost &&
      Number(line.costPrice) > 0 &&
      value < Number(line.costPrice)
    ) {
      toast(`Below cost price (${formatCurrency(Number(line.costPrice))})`, {
        icon: "⚠️",
      });
    }
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) => (i.id === id ? { ...i, price: value } : i)),
    );
  };

  const scrollCartToTop = () => {
    window.requestAnimationFrame(() => {
      cartListRef.current?.scrollTo({ top: 0 });
    });
  };

  const addToCart = (product: Product) => {
    if (product.isReload) {
      setSelectedItemType("reload");
      setReloadProviderId(product.id);
      return;
    }
    if (!preOrderMode && !product.isService && !product.isMadeToOrder && product.stock <= 0) {
      toast.error(`${product.name} is out of stock`);
      return;
    }
    if (isWeighted(product)) {
      setKeypadProduct(product);
      return;
    }
    const preparedLineId = product.requiresUsedProducts ? `${product.id}:used:${Date.now()}-${Math.random().toString(36).slice(2)}` : product.id;
    if (product.requiresUsedProducts) setUsedProductsLineId(preparedLineId);
    lastDisplayItemIdRef.current = preparedLineId;
    const sellPrice = wholesaleUnitPrice(product, useWholesalePrices);
    scrollCartToTop();
    setCart((prev) => {
      const serialized = isWarrantyCartLine(product);
      if (serialized) {
        const sameQty = prev
          .filter((i) => i.productId === product.productId)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (!preOrderMode && !product.isService && !product.isMadeToOrder && sameQty >= product.stock) {
          toast.error(`Only ${product.stock} units available`);
          return prev;
        }
      }
      const existing = serialized || product.requiresUsedProducts
        ? undefined
        : prev.find((i) => i.id === product.id);
      if (existing) {
        if (!product.isService && !product.isMadeToOrder && existing.quantity >= product.stock) {
          toast.error(`Only ${product.stock} units available`);
          return prev;
        }
        // Move the re-added line to the end   the cart list shows the
        // newest line at the top.
        return [
          ...prev.filter((i) => i.id !== product.id),
          { ...existing, quantity: existing.quantity + 1 },
        ];
      }
      toast.success(`${product.name} added`, { duration: 1500 });
      const lineId = serialized && !product.requiresUsedProducts ? `${product.id}:${Date.now()}` : preparedLineId;
      return [
        ...prev,
        {
          id: lineId,
          productId: product.productId,
          name: product.name,
          price: sellPrice,
          retailPrice: product.price,
          wholesalePrice: product.wholesalePrice,
          costPrice: product.costPrice || 0,
          quantity: 1,
          stock: product.stock,
          category: product.category,
          image: product.image,
          warrantyMonths: product.warrantyMonths || 0,
          isService: product.isService ?? false,
          requiresUsedProducts: product.requiresUsedProducts ?? false,
          isMadeToOrder: product.isMadeToOrder ?? false,
          isReload: false,
          trackSerials: product.trackSerials ?? false,
          sellBy: product.sellBy,
          unitOfMeasure: product.unitOfMeasure,
          qtyStep: product.qtyStep,
          minSaleQty: product.minSaleQty,
          qtyDecimals: product.qtyDecimals,
          lineDiscountType: "FIXED",
          lineDiscountValue: 0,
          serialNumber: "",
        },
      ];
    });
  };

  const addWeighedToCart = (product: Product, quantity: number) => {
    const qty = snapQty(quantity, product);
    if (qty <= 0) return;

    const preparedLineId = product.requiresUsedProducts ? `${product.id}:used:${Date.now()}-${Math.random().toString(36).slice(2)}` : product.id;
    if (product.requiresUsedProducts) setUsedProductsLineId(preparedLineId);
    lastDisplayItemIdRef.current = preparedLineId;
    const sellPrice = wholesaleUnitPrice(product, useWholesalePrices);
    scrollCartToTop();

    setCart((prev) => {
      const existing = product.requiresUsedProducts ? undefined : prev.find((i) => i.id === product.id);
      const alreadyInCart = existing ? Number(existing.quantity) : 0;
      const total = roundQty(alreadyInCart + qty);

      if (
        !preOrderMode &&
        !product.isService && !product.isMadeToOrder &&
        total > Number(product.stock || 0)
      ) {
        toast.error(
          `Only ${formatQty(Number(product.stock || 0), product)} available`,
        );
        return prev;
      }

      if (existing) {
        return [
          ...prev.filter((i) => i.id !== product.id),
          { ...existing, quantity: total },
        ];
      }

      toast.success(`${formatQty(qty, product)} ${product.name} added`, {
        duration: 1500,
      });
      return [
        ...prev,
        {
          id: preparedLineId,
          productId: product.productId,
          name: product.name,
          price: sellPrice,
          retailPrice: product.price,
          wholesalePrice: product.wholesalePrice,
          costPrice: product.costPrice || 0,
          quantity: qty,
          stock: product.stock,
          category: product.category,
          image: product.image,
          warrantyMonths: product.warrantyMonths || 0,
          isService: product.isService ?? false,
          requiresUsedProducts: product.requiresUsedProducts ?? false,
          isMadeToOrder: product.isMadeToOrder ?? false,
          isReload: false,
          trackSerials: product.trackSerials ?? false,
          sellBy: product.sellBy,
          unitOfMeasure: product.unitOfMeasure,
          qtyStep: product.qtyStep,
          minSaleQty: product.minSaleQty,
          qtyDecimals: product.qtyDecimals,
          lineDiscountType: "FIXED",
          lineDiscountValue: 0,
          serialNumber: "",
        },
      ];
    });
    setKeypadProduct(null);
  };

  const addReloadToCart = () => {
    const product = products.find((p) => p.id === reloadProviderId);
    if (!product || !product.isReload) {
      toast.error("Select a reload provider");
      return;
    }
    const phone = reloadPhone.trim();
    const amount = Math.floor(Number(reloadAmount));
    if (!Number.isFinite(amount) || amount < 1) {
      toast.error(`Enter a valid reload amount (whole ${getCurrencyCode()})`);
      return;
    }
    const cartId = `${product.id}:${phone || "_"}`;
    const otherAmt = cart
      .filter(
        (i) =>
          i.isReload &&
          i.productId === product.productId &&
          i.id !== cartId,
      )
      .reduce((sum, i) => sum + i.quantity, 0);
    if (otherAmt + amount > product.stock) {
      toast.error(
        `Insufficient balance for ${product.name}. Available: ${getCurrencyCode()} ${formatMoneyAmount(Math.max(0, product.stock - otherAmt))}`,
      );
      return;
    }
    const unitPrice =
      Number(product.price) > 0 ? Number(product.price) : 1;
    lastDisplayItemIdRef.current = cartId;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === cartId);
      if (existing) {
        return prev.map((i) =>
          i.id === cartId
            ? {
                ...i,
                quantity: amount,
                stock: product.stock,
                price: unitPrice,
              }
            : i,
        );
      }
      return [
        ...prev,
        {
          id: cartId,
          productId: product.productId,
          name: product.name,
          price: unitPrice,
          costPrice: product.costPrice || 0,
          quantity: amount,
          stock: product.stock,
          category: product.category,
          image: product.image,
          warrantyMonths: 0,
          isService: false,
          isReload: true,
          lineDiscountType: "FIXED",
          lineDiscountValue: 0,
          ...(phone ? { reloadPhone: phone } : {}),
        },
      ];
    });
    toast.success(
      phone
        ? `${product.name} · ${phone} · ${getCurrencyCode()} ${formatMoneyAmount(amount)} added`
        : `${product.name} · ${getCurrencyCode()} ${formatMoneyAmount(amount)} added`,
      { duration: 1500 },
    );
    setReloadAmount("");
  };

  /**
   * Turn this line's warranty on or off.
   *
   * Clearing the serial when warranty is switched off keeps the two honest:
   * a serial captured for a card that will not exist is just a stale value
   * waiting to be sent somewhere it does not belong.
   */
  /** Change the warranty months for one cart line only (e.g. product 12 → 6 for this customer). */
  const setLineWarrantyMonths = (id: string, months: number) => {
    const m = Math.max(1, Math.min(120, Math.round(Number(months) || 0)));
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              defaultWarrantyMonths: i.defaultWarrantyMonths ?? i.warrantyMonths,
              warrantyMonths: m,
            }
          : i,
      ),
    );
  };

  const setLineWarranty = (id: string, issue: boolean) => {
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              issueWarranty: issue,
              ...(issue ? {} : { serialNumber: "" }),
            }
          : i,
      ),
    );
  };

  const updateSerialNumber = (id: string, value: string) => {
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) =>
        // several units on a tracked line: "SN1, SN2"
        i.id === id ? { ...i, serialNumber: value.slice(0, i.trackSerials ? 2000 : 64) } : i,
      ),
    );
  };

  const updateQty = (id: string, qty: number) => {
    const line = cart.find((i) => i.id === id);

    if (line && isWeighted(line)) {
      const snapped = roundQty(qty);
      if (snapped < minQtyOf(line)) {
        setCart((prev) => prev.filter((i) => i.id !== id));
        return;
      }
      const product = products.find((pr) => pr.id === id);
      const maxStock = editingSaleId
        ? Number(line.stock ?? product?.stock ?? 0)
        : Number(product?.stock ?? line.stock ?? 0);
      if (!line.isService && !line.isMadeToOrder && maxStock > 0 && snapped > maxStock) {
        toast.error(`Only ${formatQty(maxStock, line)} available`);
        return;
      }
      lastDisplayItemIdRef.current = id;
      setCart((prev) =>
        prev.map((i) => (i.id === id ? { ...i, quantity: snapped } : i)),
      );
      return;
    }

    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id));
      return;
    }
    const cartItem = cart.find((i) => i.id === id);
    if (cartItem && isWarrantyCartLine(cartItem)) {
      return;
    }
    if (cartItem?.isReload) {
      const product = products.find((p) => p.productId === cartItem.productId && p.isReload);
      const balance = product?.stock ?? cartItem.stock;
      const otherAmt = cart
        .filter(
          (i) =>
            i.isReload &&
            i.productId === cartItem.productId &&
            i.id !== id,
        )
        .reduce((sum, i) => sum + i.quantity, 0);
      if (otherAmt + qty > balance) {
        toast.error(
          `Insufficient balance. Available: ${getCurrencyCode()} ${formatMoneyAmount(Math.max(0, balance - otherAmt))}`,
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
      );
      return;
    }
    const product = products.find((p) => p.id === id);
    const maxStock = editingSaleId
      ? Number(cartItem?.stock ?? product?.stock ?? 0)
      : Number(product?.stock ?? cartItem?.stock ?? 0);
    if (
      (product || cartItem || editingSaleId) &&
      !cartItem?.isService && !cartItem?.isMadeToOrder &&
      maxStock > 0 &&
      qty > maxStock
    ) {
      toast.error(`Only ${maxStock} units available`);
      return;
    }
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
    );
  };

  const updateServicePrice = (id: string, value: number) => {
    if (!Number.isFinite(value) || value < 0) return;
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) =>
        i.id === id && i.isService ? { ...i, price: value } : i,
      ),
    );
  };

  const updateLineDiscount = (
    id: string,
    type: LineDiscountType,
    rawValue: string,
  ) => {
    const parsed = rawValue === "" ? 0 : parseFloat(rawValue);
    const value = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    lastDisplayItemIdRef.current = id;
    setCart((prev) =>
      prev.map((i) =>
        i.id === id && !i.isReload
          ? { ...i, lineDiscountType: type, lineDiscountValue: value }
          : i,
      ),
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (lastDisplayItemIdRef.current === id) {
        lastDisplayItemIdRef.current = next[next.length - 1]?.id ?? null;
      }
      return next;
    });
  };

  /**
   * Organization admin switching the working branch.
   *
   * Stock, and therefore what can legally be sold, is per location. A cart built
   * against one branch's stock must not be checked out against another's, so a
   * switch with items in the cart asks first and then starts clean.
   */
  const handleBranchChange = (nextLocationId: string) => {
    if (nextLocationId === selectedLocationId) return;
    if (cart.length > 0) {
      const ok = window.confirm(
        "Switching branch clears the current cart, because stock is counted per branch. Continue?",
      );
      if (!ok) return;
      clearCart();
    }
    setSelectedLocationId(nextLocationId);
  };

  const clearCart = () => {
    lastDisplayItemIdRef.current = null;
    setOriginalEditStock(new Map());
    setCart([]);
    setSaleDate('');
    setSaleAssigneeId("");
    setSkippedFreeOfferIds(new Set());
    setFreePickerOffer(null);
    setStep("cart");
    setSelectedCustomer(null);
    setCustomerSearch("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setCourierEnabled(false);
    setSelectedCourierId("");
    setRecipientAddress("");
    setRecipientCity("");
    setRecipientPostalCode("");
    setCourierWeight(1);
    setCourierTrackingNumber("");
    setShippingCharge(0);
    setInsuranceCharge(0);
    setAdditionalCharges(0);
    setDiscountAmount("");
    setDiscountPercent2("");
    setPaymentMethod("CASH");
    setAccountingMethod("");
    paymentMethodRef.current = "CASH";
    setCashReceived("");
    setPartialAmountInput("");
    setIsAdvancePayment(false);
    setAdvanceDueDate("");
    setNotes("");
    setSaleJob({ isJob: false, jobType: "PHOTO_FRAME", title: "" });
    setSaleResult(null);
    setSplitRows([]);
    setLoyaltyRedeemInput("");
    setOpenQuoteId(null);
    setEditingSaleId(null);
    setEditingTax(null);
    setEditingSaleNumber(null);
  };

  const handleCancelSaleConfirm = useCallback(
    async (saleId: string, reason: string) => {
      setCancellingSaleId(saleId);
      try {
        const response = await cancelSale(saleId, reason);
        if (response?.success) {
          const pendingApproval = Boolean(
            (response as any)?.data?.pendingApproval,
          );
          if (pendingApproval) {
            toast.success("Cancel request submitted — awaiting admin approval");
          } else {
            const refunded = Number(
              (response as any)?.data?.refundedAmount || 0,
            );
            toast.success(
              refunded > 0
                ? `Sale cancelled  stock returned, ${formatCurrency(refunded)} refunded`
                : "Sale cancelled  stock returned",
            );
            if (editingSaleId === saleId || saleResult?.saleId === saleId) {
              clearCart();
            }
          }
          setCancelModalOpen(false);
          setSaleToCancel(null);
          await loadRecentSales();
        }
      } finally {
        setCancellingSaleId(null);
      }
    },
    // clearCart is stable enough for this page; include values that gate the reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cancelSale, editingSaleId, loadRecentSales, saleResult?.saleId],
  );

  // ─── Customer search ────────────────────────────────────────────────────────

  useEffect(() => {
    if (customerSearchTimer.current) clearTimeout(customerSearchTimer.current);
    if (customerSearch.length < 3) {
      setCustomerResults([]);
      setShowCustomerDropdown(false);
      return;
    }
    customerSearchTimer.current = setTimeout(async () => {
      setIsSearchingCustomer(true);
      setShowCustomerDropdown(true);
      try {
        const res = await searchCustomers(customerSearch, 10);
        const data = (res as any)?.data;
        let list: CustomerResult[] = [];
        if (Array.isArray(data)) list = data;
        else if (Array.isArray(data?.customers)) list = data.customers;
        else if (Array.isArray(data?.data)) list = data.data;
        setCustomerResults(list.map(normalizeCustomerResult));
      } catch {
        setCustomerResults([]);
      } finally {
        setIsSearchingCustomer(false);
      }
    }, 300);
    return () => {
      if (customerSearchTimer.current)
        clearTimeout(customerSearchTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerSearch]);

  const selectCustomer = useCallback((c: CustomerResult) => {
    setSelectedCustomer(c);
    setCustomerSearch(c.phone || c.contactNumber || "");
    setCustomerName(c.name || "");
    setCustomerPhone(c.phone || c.contactNumber || "");
    setCustomerEmail(c.email || "");
    setRecipientAddress(c.address || "");
    setRecipientCity(c.city || "");
    setShowCustomerDropdown(false);
  }, []);

  const handleAddCustomerSubmit = useCallback(
    async (data: Parameters<typeof createCustomer>[0]) => {
      const locationId = data.branchId || posLocationId || null;
      const response = await createCustomer({
        ...data,
        locationId,
        branchId: locationId,
      });
      const created = (response?.data as any)?.customer ?? response?.data;
      // Failed save: the hook already showed the error, so keep the form open.
      if (response?.success === false || !created?.id) return;

      setShowAddCustomerModal(false);
      selectCustomer(normalizeCustomerResult(created as CustomerResult));
    },
    [createCustomer, posLocationId, selectCustomer],
  );

  useEffect(() => {
    if (!user?.businessId) return;
    loadBusinessProfile();
    if (canUseCourier) {
      fetchCourierServices({ isActive: true });
      fetchCourierSettings(user.businessId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.businessId, canUseCourier]);

  useEffect(() => {
    if (!courierEnabled || selectedCourierId || courierServices.length === 0)
      return;
    const firstActive = courierServices.find((service) => service.isActive);
    if (firstActive) setSelectedCourierId(firstActive.id);
  }, [courierEnabled, selectedCourierId, courierServices]);

  useEffect(() => {
    if (courierEnabled) {
      if (paymentMethod === "CASH") {
        setPaymentMethod("COD");
        setCashReceived("");
        setIsAdvancePayment(false);
        setAdvanceDueDate("");
        setPartialAmountInput("");
      }
      return;
    }
    if (paymentMethod === "COD") {
      setPaymentMethod("CASH");
    }
  }, [courierEnabled, paymentMethod]);

  const selectedCourierService = courierServices.find(
    (service) => service.id === selectedCourierId,
  );
  const isSystemOnlyCourierFlow =
    courierSettings?.courierMode === CourierMode.SYSTEM_ONLY ||
    selectedCourierService?.apiEnabled === false;
  const isCourierStockAdjustmentOnly =
    courierEnabled &&
    (businessData?.courierStockAdjustmentOnly ||
      posSettings.courierStockAdjustmentOnly) &&
    isSystemOnlyCourierFlow;

  useEffect(() => {
    isCourierStockAdjustmentOnlyRef.current = isCourierStockAdjustmentOnly;
  }, [isCourierStockAdjustmentOnly]);

  useEffect(() => {
    if (
      !isCourierStockAdjustmentOnly ||
      !courierEnabled ||
      step !== "customer"
    ) {
      return;
    }
    const timer = window.setTimeout(
      () => courierTrackingInputRef.current?.focus(),
      120,
    );
    return () => window.clearTimeout(timer);
  }, [isCourierStockAdjustmentOnly, courierEnabled, step]);

  const getInternalCourierRecipient = (locationId: string) => {
    const locationName =
      selectedLocationDetails?.name ||
      user?.location?.name ||
      user?.branch?.name ||
      user?.business?.name ||
      "Walk-in Customer";
    const address =
      selectedLocationDetails?.address ||
      user?.business?.name ||
      locationName;

    return {
      customerId: undefined,
      recipientName: locationName,
      recipientPhone: selectedLocationDetails?.phone || "0000000000",
      recipientEmail: undefined,
      recipientAddress: address,
      recipientCity: selectedLocationDetails?.city || "Colombo",
      recipientPostalCode: selectedLocationDetails?.postalCode || undefined,
      notesSuffix: `Stock adjustment only | Location: ${locationId}`,
    };
  };

  // Auto-calculate shipping from courier service (same idea as CourierShipmentModal)
  useEffect(() => {
    if (!courierEnabled || !selectedCourierId || cart.length === 0) return;
    const svc = courierServices.find((s) => s.id === selectedCourierId);
    const baseCharge = svc?.baseCharge ?? 350;
    const perKg = svc?.perKgCharge ?? 50;
    const minimum = svc?.minimumCharge ?? 0;
    let charge = baseCharge + (courierWeight || 1) * perKg;
    if (minimum > 0 && charge < minimum) charge = minimum;
    setShippingCharge(parseFloat(charge.toFixed(2)));
  }, [
    courierEnabled,
    selectedCourierId,
    courierWeight,
    cart.length,
    courierServices,
  ]);

  useEffect(() => {
    if (!selectedCustomer) return;
    setCustomerName(selectedCustomer.name || "");
    setCustomerPhone(selectedCustomer.phone || selectedCustomer.contactNumber || "");
    setCustomerEmail(selectedCustomer.email || "");
    setRecipientAddress(selectedCustomer.address || "");
    setRecipientCity(selectedCustomer.city || "");
  }, [selectedCustomer]);

  const validateCourierDetails = () => {
    if (!courierEnabled) return true;
    if (!selectedCourierId) {
      toast.error("Please select a courier service");
      return false;
    }
    if (isCourierStockAdjustmentOnly) return true;
    if (!customerName.trim()) {
      toast.error("Customer name is required for courier delivery");
      return false;
    }
    if (!customerPhone.trim()) {
      toast.error("Customer phone is required for courier delivery");
      return false;
    }
    if (!recipientAddress.trim()) {
      toast.error("Delivery address is required for courier delivery");
      return false;
    }
    if (!recipientCity.trim()) {
      toast.error("Delivery city is required for courier delivery");
      return false;
    }
    return true;
  };

  const mapPaymentToShipmentMethod = (
    method: PaymentMethod,
  ): "cash" | "bank" | "cod" | "koko" | "mintpay" | "payzy" => {
    if (method === "COD") return "cod";
    if (method === "CASH") return "cash";
    if (method === "CARD" || method === "BANK_TRANSFER") return "bank";
    if (method === "KOKO") return "koko";
    if (method === "MINTPAY") return "mintpay";
    return "payzy";
  };

  const getShipmentPaymentFlags = (
    shipmentPm: ReturnType<typeof mapPaymentToShipmentMethod>,
    grandTotal: number,
  ) => {
    if (shipmentPm === "cod") {
      return { paymentConfirmed: false, paymentConfirmedAmount: undefined };
    }
    if (["koko", "mintpay", "payzy"].includes(shipmentPm) && !partialAmountInput) {
      return { paymentConfirmed: false, paymentConfirmedAmount: undefined };
    }
    if (shipmentPm === "cash") {
      if (isAdvancePayment) {
        return {
          paymentConfirmed: parsedPartialAmount > 0,
          paymentConfirmedAmount: parsedPartialAmount,
        };
      }
      return {
        paymentConfirmed: true,
        paymentConfirmedAmount: parseFloat(cashReceived) || grandTotal,
      };
    }
    if (paidAmount > 0) {
      return {
        paymentConfirmed: true,
        paymentConfirmedAmount: paidAmount,
      };
    }
    return {
      paymentConfirmed: true,
      paymentConfirmedAmount: grandTotal,
    };
  };

  // ─── Process sale ───────────────────────────────────────────────────────────

  const handleProcessSale = async () => {
    if (!editingSaleId && !courierEnabled && allowBackdatedSales && saleDate > todayColombo()) {
      toast.error('Sale date cannot be in the future');
      return;
    }
    // Read from ref so express Cash/Card can set the method synchronously
    // before this runs, without waiting for a React state flush.
    const paymentMethod = paymentMethodRef.current;
    const locationId = user?.locationId || user?.branchId || selectedLocationId;
    if (!locationId || !user?.id) {
      if (isOrgAdmin && !selectedLocationId) {
        toast.error(
          "Please select a branch/location before processing the sale",
        );
      } else {
        toast.error("User/location info missing");
      }
      return;
    }
    if (cart.length === 0) {
      toast.error("Cart is empty");
      return;
    }
    const missingUsed = cart.find(item => item.requiresUsedProducts && !item.usedProducts?.length);
    if (missingUsed) {
      toast.error(`Select used products for ${missingUsed.name}`);
      setUsedProductsLineId(missingUsed.id);
      return;
    }
    const missingImei = cart.find(
      (item) => isWarrantyIssuingLine(item) && !String(item.serialNumber || "").trim(),
    );
    if (missingImei) {
      toast.error(`Enter IMEI / serial for ${missingImei.name}`);
      return;
    }
    const serialShort = cart.find((item) => item.trackSerials && serialCount(item.serialNumber) !== Number(item.quantity));
    if (serialShort) {
      toast.error(`${serialShort.name}: enter ${serialShort.quantity} serial number(s), separated by commas`);
      return;
    }
    if (!validateCourierDetails()) return;

    if (editingSaleId && courierEnabled) {
      toast.error("Disable courier delivery while editing a sale");
      return;
    }

    if (paymentMethod === "COD" && !courierEnabled) {
      toast.error("COD is only available for courier delivery");
      return;
    }

    const useSplit = splitRows.length >= 2 && canSplitPay;
    if (useSplit) {
      const splitPayments = splitRows
        .map((row) => ({
          method: row.method,
          amount: parseFloat(row.amount) || 0,
        }))
        .filter((row) => row.amount > 0.001);
      if (splitPayments.length < 2) {
        toast.error("Add at least two payment amounts to split");
        return;
      }
      const splitSum = splitPayments.reduce((sum, row) => sum + row.amount, 0);
      if (Math.abs(splitSum - total) > 0.05) {
        toast.error("Split amounts must equal the total");
        return;
      }
      const cashAlloc =
        splitPayments.find((row) => row.method === "CASH")?.amount || 0;
      if (cashAlloc > 0 && cashReceived.trim() !== "") {
        const received = parseFloat(cashReceived) || 0;
        if (received < cashAlloc) {
          toast.error("Cash received is less than the cash portion");
          return;
        }
      }
    } else if (paymentMethod === "CASH" && !isAdvancePayment) {
      const received = cashReceived.trim() === "" ? total : parseFloat(cashReceived) || 0;
      if (received < total) {
        toast.error("Cash received is less than total amount");
        return;
      }
    }

    if (paymentMethod === "CASH" && isAdvancePayment) {
      // Advance amount may be anything from 0 (fully deferred) up to the full
      // total (paid in full but still a job). Only reject over/under-payment.
      if (parsedPartialAmount < 0) {
        toast.error("Advance amount cannot be negative");
        return;
      }
      if (parsedPartialAmount > total) {
        toast.error("Advance amount cannot exceed the total");
        return;
      }
      if (!advanceDueDate) {
        toast.error("Job due date is required");
        return;
      }
    }

    if (paymentMethod !== "CASH" && partialAmountInput !== "") {
      const partialAmount = parseFloat(partialAmountInput);
      if (isNaN(partialAmount) || partialAmount < 0) {
        toast.error("Amount cannot be negative");
        return;
      }
    }

    // Client-side advance/credit limit guard (backend still enforces).
    if (
      remainingBalance > 0.009 &&
      selectedCustomer?.id &&
      selectedCustomer.remainingAdvance != null
    ) {
      if (remainingBalance > selectedCustomer.remainingAdvance + 0.009) {
        toast.error(
          `Customer advance limit exceeded. Remaining capacity ${getCurrencyCode()} ${formatMoneyAmount(Number(
            selectedCustomer.remainingAdvance,
          ))} (this sale due ${getCurrencyCode()} ${formatMoneyAmount(remainingBalance)}).`,
        );
        return;
      }
    }

    // Pre-compute before going async so these are available for print decisions.
    const isDeferredMethod =
      ["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) &&
      !partialAmountInput;
    setIsProcessing(true);
    try {
      const internalCourierRecipient = isCourierStockAdjustmentOnly
        ? getInternalCourierRecipient(locationId)
        : null;

      // Resolve customer
      let customerId: string | undefined;
      if (selectedCustomer?.id) {
        customerId = selectedCustomer.id;
      } else if (customerPhone.trim() || customerSearch.trim()) {
        // Try to find by phone
        try {
          const phoneToSearch = customerPhone.trim() || customerSearch.trim();
          const res = await searchCustomers(phoneToSearch, 1);
          const data = (res as any)?.data;
          const list: CustomerResult[] = Array.isArray(data)
            ? data
            : Array.isArray(data?.customers)
              ? data.customers
              : [];
          if (list.length > 0) customerId = list[0].id;
        } catch {
          // no customer found – proceed as walk-in
        }
      }

      // Auto-save the customer for courier orders AND advance-payment jobs
      // (advance requires a named customer so the balance can be tracked).
      if (
        !customerId &&
        ((courierEnabled && !isCourierStockAdjustmentOnly) || isAdvancePayment)
      ) {
        const created = await createCustomer(
          {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            email: customerEmail.trim() || null,
            address: recipientAddress.trim() || null,
            city: recipientCity.trim() || null,
            locationId,
            customerType: "WALK_IN",
          },
          true,
        );
        const createdCustomer = (created?.data as any) || {};
        customerId = createdCustomer.id || createdCustomer.customer?.id;
      }

      const saleItems = cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.isFreeItem ? 0 : Number(item.price),
        costPrice: item.costPrice || 0,
        usedProducts: (item.usedProducts || []).map(({ productId, quantityPerUnit }) => ({ productId, quantityPerUnit })),
        discount: item.isFreeItem ? 0 : lineDiscountLkr(item),
        discountType: "FIXED" as const,
        tax: 0,
        warrantyMonths: item.isFreeItem
          ? 0
          : isWarrantyIssuingLine(item)
            ? item.warrantyMonths || 0
            : 0,
        ...(item.isReload && item.reloadPhone
          ? { reloadPhone: item.reloadPhone }
          : {}),
        ...(item.serialNumber?.trim()
          ? { serialNumber: item.serialNumber.trim() }
          : {}),
        ...(item.isFreeItem
          ? { isFreeItem: true, freeOfferId: item.freeOfferId }
          : {}),
      }));

      // Paid + free of same SKU must fit available stock (no silent clamp),
      // unless this is Pre-order POS or the cashier confirms a pending order.
      let awaitingStock = preOrderMode;
      if (!preOrderMode) {
        const neededByProduct = new Map<string, { name: string; qty: number; stock: number }>();
        for (const item of cart) {
          if (item.isService || item.isMadeToOrder || item.isReload) continue;
          const cur = neededByProduct.get(item.productId) || {
            name: item.name,
            qty: 0,
            stock: Number(item.stock) || 0,
          };
          cur.qty += Number(item.quantity) || 0;
          cur.stock = Math.max(cur.stock, Number(item.stock) || 0);
          neededByProduct.set(item.productId, cur);
        }
        const shortages: string[] = [];
        for (const [, row] of neededByProduct) {
          if (row.qty > row.stock + 1e-9) {
            shortages.push(
              `${row.name} (need ${row.qty}, available ${row.stock})`,
            );
          }
        }
        if (shortages.length > 0) {
          if (editingSaleId) {
            throw new Error(
              `Insufficient stock: ${shortages.join("; ")}`,
            );
          }
          const ok = window.confirm(
            `Insufficient stock:\n${shortages.join("\n")}\n\nCreate as a pending order? Stock will be deducted when you fulfill it later (after inventory arrives).`,
          );
          if (!ok) {
            throw new Error(
              `Insufficient stock: ${shortages.join("; ")}`,
            );
          }
          awaitingStock = true;
        }
      }

      if ((courierEnabled || awaitingStock) && cart.some(item => item.usedProducts?.length || item.requiresUsedProducts)) {
        throw new Error("Products using ingredients require a direct POS sale with available stock. Disable courier/pre-order for this sale.");
      }
      const shipmentSaleItems = saleItems.map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        costPrice: item.costPrice,
        discount: item.discount,
        discountType: item.discountType,
      }));

      if (courierEnabled) {
        if (editingSaleId) {
          throw new Error("Cannot convert an edited sale into a courier shipment");
        }
        const shipmentPm = mapPaymentToShipmentMethod(paymentMethod);
        const isCodShipment = shipmentPm === "cod";
        const paymentFlags = getShipmentPaymentFlags(shipmentPm, total);
        const itemDescription = cart
          .map((item) =>
            item.isReload
              ? `${item.name}${item.reloadPhone ? ` · ${item.reloadPhone}` : ""} · ${getCurrencyCode()} ${formatMoneyAmount(item.quantity)}`
              : `${item.name} ${isWeighted(item) ? formatQty(item.quantity, item) : `x${item.quantity}`}`,
          )
          .join(", ");
        const shipmentResponse = await createCourierShipment({
          courierServiceId: selectedCourierId,
          customerId: internalCourierRecipient?.customerId ?? customerId,
          pickupLocationId: locationId,
          deliveryMethod: "STANDARD" as any,
          recipientName:
            internalCourierRecipient?.recipientName ?? customerName.trim(),
          recipientPhone:
            internalCourierRecipient?.recipientPhone ?? customerPhone.trim(),
          recipientEmail:
            internalCourierRecipient?.recipientEmail ??
            (customerEmail.trim() || undefined),
          recipientAddress:
            internalCourierRecipient?.recipientAddress ??
            recipientAddress.trim(),
          recipientCity:
            internalCourierRecipient?.recipientCity ?? recipientCity.trim(),
          recipientPostalCode:
            internalCourierRecipient?.recipientPostalCode ??
            (recipientPostalCode.trim() || undefined),
          weight: courierWeight || 1,
          numberOfPieces: courierPieces || 1,
          declaredValue: subtotal,
          shippingCharge: Number(shippingCharge) || 0,
          insuranceCharge: Number(insuranceCharge) || 0,
          additionalCharges: Number(additionalCharges) || 0,
          totalCharge: courierChargesTotal,
          codEnabled: isCodShipment,
          codAmount: isCodShipment ? total : 0,
          paymentMethod: shipmentPm as any,
          paymentConfirmed: paymentFlags.paymentConfirmed,
          paymentConfirmedAmount: paymentFlags.paymentConfirmedAmount,
          discountType: "FIXED" as const,
          discountValue: discountVal,
          description:
            itemDescription.length > 100
              ? itemDescription.slice(0, 97) + "..."
              : itemDescription,
          notes:
            notes ||
            `Quick POS Courier – ${paymentMethod}${isAdvancePayment && advanceDueDate ? ` | Due: ${advanceDueDate}` : ""}${
              internalCourierRecipient
                ? ` | ${internalCourierRecipient.notesSuffix}`
                : ""
            }`,
          paymentDescription: `QPOS-${paymentMethod}-${Date.now()}`,
          skipCustomerNotification: !!internalCourierRecipient,
          ...(isCourierStockAdjustmentOnly && courierTrackingNumber.trim()
            ? {
                trackingNumber: courierTrackingNumber.trim(),
                shipmentNumber: courierTrackingNumber.trim(),
              }
            : {}),
          saleItems: shipmentSaleItems,
          ...(saleAssigneeId && saleAssigneeId !== user.id
            ? { soldById: saleAssigneeId }
            : {}),
        } as any);

        if (!shipmentResponse?.success || !shipmentResponse.data) {
          throw new Error(
            shipmentResponse?.message || "Failed to create courier shipment",
          );
        }

        const shipmentData = shipmentResponse.data as any;
        const saleId = shipmentData.saleId || shipmentData.sale_id;
        if (!saleId) {
          throw new Error("Courier shipment was created, but sale ID was missing");
        }

        const saleLookup = await getSaleById(saleId);
        const saleData = (saleLookup?.data as any)?.sale || saleLookup?.data;
        const saleNumber =
          saleData?.saleNumber ||
          saleData?.sale_number ||
          shipmentData.saleNumber ||
          shipmentData.shipment_number ||
          shipmentData.shipmentNumber;
        const salePaymentStatus = (
          saleData?.paymentStatus ||
          saleData?.payment_status ||
          (isCodShipment || isDeferredMethod ? "PENDING" : "COMPLETED")
        ).toUpperCase();
        const saleRemaining = Math.abs(
          Number(
            saleData?.balanceAmount ??
              saleData?.balance_amount ??
              (salePaymentStatus === "PARTIAL" ? remainingBalance : 0),
          ),
        );

        setSaleResult({
          saleId,
          saleNumber: saleNumber || saleId,
          shipmentNumber:
            shipmentData.shipment_number || shipmentData.shipmentNumber,
          paymentStatus:
            salePaymentStatus === "PARTIAL"
              ? "PARTIAL"
              : salePaymentStatus === "PENDING"
                ? "PENDING"
                : "COMPLETED",
          remainingBalance:
            salePaymentStatus === "PARTIAL" || salePaymentStatus === "PENDING"
              ? saleRemaining || (isCodShipment ? total : remainingBalance)
              : 0,
          nonCashChange: nonCashChange > 0 ? nonCashChange : 0,
          isCourier: true,
        });
        setStep("success");
        if (
          paymentMethod === "CASH" &&
          !isDeferredMethod &&
          posSettings.autoCashDrawer
        ) {
          setShowCashDrawer(true);
        }
        toast.success(
          isCodShipment
            ? `Courier COD shipment created! ${shipmentData.shipment_number || shipmentData.shipmentNumber || ""}`
            : `Courier shipment created! ${saleNumber || ""}`,
          { duration: 4000 },
        );
        if (!isDeferredMethod && (posSettings.autoPrintOnSale || isPartialPayment)) {
          if (isPartialPayment || (paymentMethod === "CASH" && isAdvancePayment)) {
            await printAcknowledgement(saleId, resolveThermalFormat());
          } else {
            const cashAmt =
              paymentMethod === "CASH" && !isAdvancePayment
                ? parseFloat(cashReceived) || 0
                : 0;
            await silentPrintInvoice(saleId, {
              format: resolveThermalFormat(),
              cashReceived: cashAmt > 0 ? cashAmt : undefined,
              printerConf: resolvePrinterConf(),
              openDrawer: paymentMethod === "CASH",
            });
          }
        }
        await loadProducts();
        void loadRecentSales();
        return;
      }

      // BNPL methods with no entered amount stay fully deferred (amount=0)
      const splitPayments = useSplit
        ? splitRows
            .map((row) => ({
              method: row.method as
                | "CASH"
                | "CARD"
                | "BANK_TRANSFER"
                | "CHEQUE"
                | "COD"
                | "KOKO"
                | "MINTPAY"
                | "PAYZY",
              amount: parseFloat(row.amount) || 0,
              accountingMethod: row.method === 'BANK_TRANSFER' ? row.accountingMethod : undefined,
              reference: `QPOS-SPLIT-${row.method}-${Date.now()}`,
              receivedById: user.id,
            }))
            .filter((row) => row.amount > 0.001)
        : [];
      if (useSplit && splitPayments[0]) {
        paymentMethodRef.current = splitPayments[0].method as PaymentMethod;
      }
      const payments = useSplit
        ? splitPayments
        : [
            {
              method: (paymentMethod === "PAZY" ? "PAYZY" : paymentMethod) as
                | "CASH"
                | "CARD"
                | "BANK_TRANSFER"
                | "CHEQUE"
                | "COD"
                | "KOKO"
                | "MINTPAY"
                | "PAYZY",
              amount: isDeferredMethod ? 0 : paidAmount,
              accountingMethod: paymentMethod === 'BANK_TRANSFER' ? accountingMethod || undefined : undefined,
              reference: `QPOS-${paymentMethod}-${Date.now()}`,
              receivedById: user.id,
            },
          ];

      const salePayload = {
        locationId,
        ...(!editingSaleId && allowBackdatedSales && saleDate && saleDate !== todayColombo()
          ? { saleDate }
          : {}),
        // "Sale by" picker; an edit keeps sending the editor (backend treats
        // it as the editor id, not a re-assignment).
        soldById: editingSaleId ? user.id : saleAssigneeId || user.id,
        customerId,
        ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
        ...(customerPhone.trim() ? { customerPhone: customerPhone.trim() } : {}),
        ...(customerEmail.trim() ? { customerEmail: customerEmail.trim() } : {}),
        items: saleItems,
        taxMode: posTax.mode, taxRate: posTax.rate, expectedTotal: total,
        payments,
        type: "DIRECT_SALE" as const,
        saleType: useWholesalePrices ? ("WHOLESALE" as const) : ("POS" as const),
        saleChannel: useWholesalePrices ? "WHOLESALE" : "POS",
        discount: discountVal,
        discountType:
          loyaltyRedeem > 0
            ? ("FIXED" as const)
            : multipleDiscountsEnabled && displayDiscountPercentSum > 0
              ? ("PERCENTAGE" as const)
              : discountType,
        ...(multipleDiscountsEnabled &&
        (parseFloat(discountAmount) > 0 || parseFloat(discountPercent2) > 0)
          ? {
              discountPercent1: parseFloat(discountAmount) || 0,
              discountPercent2: parseFloat(discountPercent2) || 0,
            }
          : {}),
        notes:
          notes ||
          [
            editingSaleId
              ? "Quick POS Sale (edited)"
              : preOrderMode
                ? "Pre-order (awaiting stock)"
                : "Quick POS Sale",
            useWholesalePrices ? "WHOLESALE" : null,
            useSplit ? "SPLIT" : null,
          ]
            .filter(Boolean)
            .join(" | "),
        ...(!editingSaleId && loyaltyRedeem > 0
          ? { loyaltyRedeemPoints: loyaltyRedeem }
          : {}),
        ...(isAdvancePayment ? { isAdvancePayment: true } : {}),
        ...(isPartialPayment && advanceDueDate ? { advanceDueDate } : {}),
        // Do not create a new job when editing an existing sale
        ...(!editingSaleId && saleJob.isJob && saleJob.title.trim()
          ? { job: { ...saleJob, title: saleJob.title.trim() } }
          : {}),
        ...(user.businessId ? { businessId: user.businessId } : {}),
        ...(awaitingStock ? { awaitingStock: true } : {}),
      };

      const saleRes = editingSaleId
        ? await updateSale(editingSaleId, salePayload as any)
        : await createSale(salePayload as any);

      const saleData = saleRes?.data as any;
      const saleId = saleData?.sale?.id || saleData?.id || editingSaleId;
      const saleNumber =
        saleData?.sale?.saleNumber ||
        saleData?.saleNumber ||
        editingSaleNumber;

      if (!saleId || !saleNumber)
        throw new Error("Invalid response from server");

      if (openQuoteId && !editingSaleId) {
        await convertQuotation(openQuoteId, saleId).catch(() => undefined);
        setOpenQuoteId(null);
      }

      const editedSaleId = editingSaleId;
      setOriginalEditStock(new Map());
      setEditingSaleId(null);
    setEditingTax(null);
      setEditingSaleNumber(null);

      setSaleResult({
        saleId,
        saleNumber,
        paymentStatus: isDeferredMethod
          ? "PENDING"
          : isPartialPayment
            ? "PARTIAL"
            : "COMPLETED",
        remainingBalance: isPartialPayment ? remainingBalance : 0,
        nonCashChange: nonCashChange > 0 ? nonCashChange : 0,
        isCourier: false,
      });
      setStep("success");
      // Show cash drawer overlay for cash payments
      const usedCash =
        paymentMethod === "CASH" ||
        (useSplit && splitPayments.some((row) => row.method === "CASH"));
      if (usedCash && !isDeferredMethod && posSettings.autoCashDrawer) {
        setShowCashDrawer(true);
      }
      toast.success(
        editedSaleId
          ? `Sale ${saleNumber} updated!`
          : isDeferredMethod
            ? `Order ${saleNumber} created – payment pending!`
            : `Sale ${saleNumber} completed!`,
        { duration: 4000 },
      );
      // Quick POS receipt routing:
      // advance/partial -> /acknowledgement?format=80mm
      // normal sale      -> /invoice/html?format=80mm
      const printerConf = resolvePrinterConf();
      if (
        !isDeferredMethod &&
        (posSettings.autoPrintOnSale ||
          printerConf?.autoPrintOnSale ||
          isPartialPayment)
      ) {
        const cashAmt =
          paymentMethod === "CASH" && !isAdvancePayment
            ? parseFloat(cashReceived) || 0
            : 0;
        if (isPartialPayment) {
          await printAcknowledgement(saleId, resolveThermalFormat());
        } else {
          // Opt-in raw ESC/POS path: prints through QZ Tray with no Chrome
          // print window at all, and the drawer kick rides in the same job.
          // Only runs when the location explicitly enabled it AND QZ Tray is
          // actually reachable  otherwise it falls straight through to the
          // existing browser print below, byte for byte unchanged.
          let qzPrinted = false;
          if (printerConf?.useRawEscposPrint && printerConf.printerName) {
            try {
              const escposRes = await getESCPOSData(
                saleId,
                printerConf.paperWidth,
              );
              const commands = (escposRes as any)?.data?.commands;
              if (commands?.length) {
                qzPrinted = await tryPrintESCPOS(
                  commands,
                  printerConf.printerName,
                );
              }
            } catch {
              console.error(
                "[AutoPrint] ESC/POS fetch failed – falling back to browser print",
              );
            }
          }
          if (qzPrinted) {
            if (usedCash) await openCashDrawer({ printerConf });
          } else {
            await silentPrintInvoice(saleId, {
              format: resolveThermalFormat(),
              cashReceived: cashAmt > 0 ? cashAmt : undefined,
              printerConf,
              openDrawer: usedCash,
            });
          }
        }
      }
      await loadProducts();
      void loadRecentSales();
    } catch (e: any) {
      toast.error(e?.message || "Failed to process sale", { duration: 5000 });
    } finally {
      setIsProcessing(false);
    }
  };

  // ─── Print handler ─────────────────────────────────────────────────────────

  const handlePrint = async (
    format?: "a4" | "a3" | "80mm" | "58mm" | "thermal",
  ) => {
    if (!saleResult) return;

    const printFormat: "a4" | "a3" | "80mm" | "58mm" =
      format === "a4" || format === "a3"
        ? format
        : format === "thermal"
          ? resolveThermalFormat()
          : ((format as "a4" | "a3" | "80mm" | "58mm" | undefined) ??
            resolveThermalFormat());

    try {
      if (saleResult.paymentStatus === "PARTIAL") {
        await printAcknowledgement(saleResult.saleId, printFormat === "a3" ? "a4" : printFormat);
        return;
      }
      await silentPrintInvoice(saleResult.saleId, {
        format: printFormat,
        printerConf: resolvePrinterConf(),
      });
    } catch {
      toast.error("Failed to print. Check printer connection.");
    }
  };

  // ─── Navigation helpers ─────────────────────────────────────────────────────

  const goToCustomer = () => {
    if (cart.length === 0) {
      toast.error("Add at least one item to cart first");
      return;
    }
    // Caught here as well as on the pay button so an admin browsing "All
    // branches" is told at the start of checkout, not at the last click.
    if (isOrgAdmin && !selectedLocationId) {
      toast.error("Select a branch in the header before checking out");
      return;
    }
    setStep("customer");
  };

  const toggleCourierDelivery = () => {
    if (!canUseCourier) {
      toast.error("Courier is not available for your account");
      return;
    }
    setCourierEnabled((value) => {
      const next = !value;
      if (next) {
        setShippingCharge(0);
        setInsuranceCharge(0);
        setAdditionalCharges(0);
        setCourierWeight(1);
        setCourierTrackingNumber("");
        setPaymentMethod("COD");
        setCashReceived("");
        setIsAdvancePayment(false);
        setAdvanceDueDate("");
        setPartialAmountInput("");
        setSplitRows([]);
      } else {
        setShippingCharge(0);
        setInsuranceCharge(0);
        setAdditionalCharges(0);
        setCourierWeight(1);
        setCourierTrackingNumber("");
      }
      return next;
    });
  };

  const openPosExchange = () => {
    if (cart.length === 0) {
      toast.error("Add replacement items to the cart first");
      return;
    }
    const missingUsed = cart.find(item => item.requiresUsedProducts && !item.usedProducts?.length);
    if (missingUsed) {
      toast.error(`Select used products for ${missingUsed.name}`);
      setUsedProductsLineId(missingUsed.id);
      return;
    }
    const missingImei = cart.find(
      (item) =>
        isWarrantyIssuingLine(item) && !String(item.serialNumber || "").trim(),
    );
    if (missingImei) {
      toast.error(`Enter IMEI / serial for ${missingImei.name}`);
      return;
    }
    setShowPosExchange(true);
  };

  const wizardNext = () => {
    if (step === "cart") goToCustomer();
    else if (step === "customer") goToPayment();
    else if (step === "payment") void handleProcessSale();
  };

  const selectPaymentByDigit = (digit: string) => {
    const map: Record<string, PaymentMethod> = {
      "1": courierEnabled ? "COD" : "CASH",
      "2": "CARD",
      "3": "BANK_TRANSFER",
      "4": "KOKO",
      "5": "MINTPAY",
      "6": "PAZY",
    };
    const val = map[digit];
    if (!val) return;
    setPaymentMethod(val);
    setPartialAmountInput("");
    if (["KOKO", "MINTPAY", "PAZY", "COD"].includes(val)) {
      setSplitRows([]);
    }
    if (val !== "CASH") {
      setIsAdvancePayment(false);
      setAdvanceDueDate("");
    }
  };

  // Advance Payment = Job sale. Toggled from the customer step. Turning it on
  // makes the customer mandatory and auto-derives the Sale Job (type from the
  // product category, title from the product, due date = today + 7). The only
  // field the cashier chooses is priority.
  const toggleAdvancePayment = () => {
    setIsAdvancePayment((value) => {
      const next = !value;
      if (next) {
        setCourierEnabled(false); // advance is cash-based, not courier COD
        setPaymentMethod("CASH");
        setCashReceived("");
        setPartialAmountInput("");
        setSplitRows([]);
        const due = defaultJobDueDate();
        setAdvanceDueDate(due);
        setSaleJob({
          isJob: true,
          jobType: deriveJobTypeFromCart(cart),
          title: deriveJobTitleFromCart(cart),
          dueDate: due,
          priority: "NORMAL",
        });
      } else {
        setAdvanceDueDate("");
        setPartialAmountInput("");
        setSaleJob({ isJob: false, jobType: "PHOTO_FRAME", title: "" });
      }
      return next;
    });
  };

  const goToPayment = () => {
    if (!validateCourierDetails()) return;
    if (isAdvancePayment) {
      if (!customerName.trim()) {
        toast.error("Customer name is required for advance payment");
        return;
      }
      if (!customerPhone.trim()) {
        toast.error("Customer phone is required for advance payment");
        return;
      }
      if (!saleJob.title.trim()) {
        toast.error("Job title is required");
        return;
      }
    }
    setStep("payment");
  };

  const goBack = () => {
    if (step === "customer") setStep("cart");
    else if (step === "payment") setStep("customer");
  };

  const expressCheckout = (method: "CASH" | "CARD") => {
    if (isProcessing || cart.length === 0) return;
    if (courierEnabled || isAdvancePayment || step !== "cart") {
      toast.error("Use checkout for courier, advance, or wizard payments");
      if (step === "cart") setStep("customer");
      return;
    }
    paymentMethodRef.current = method;
    setPaymentMethod(method);
    setPartialAmountInput("");
    setCashReceived("");
    setSplitRows([]);
    void handleProcessSale();
  };

  const requestClearCart = () => {
    if (cart.length === 0) return;
    if (window.confirm("Clear the current cart?")) clearCart();
  };

  const buildHeldSnapshot = (): HeldCartSnapshot => ({
    cart: cart as unknown as HeldCartSnapshot["cart"],
    customer: {
      id: selectedCustomer?.id,
      name: customerName,
      phone: customerPhone,
      email: customerEmail,
      loyaltyPoints: selectedCustomer?.loyaltyPoints,
    },
    discountAmount,
    discountType,
    discountPercent2,
    notes,
    loyaltyRedeemInput,
  });

  const applyHeldSnapshot = (snap: HeldCartSnapshot) => {
    const lines = Array.isArray(snap.cart) ? snap.cart : [];
    setCart(lines as unknown as CartItem[]);
    lastDisplayItemIdRef.current =
      (lines[lines.length - 1] as { id?: string } | undefined)?.id ?? null;
    const customer = snap.customer;
    if (customer?.id) {
      setSelectedCustomer({
        id: customer.id,
        name: customer.name || "",
        phone: customer.phone || "",
        email: customer.email,
        loyaltyPoints: Number(customer.loyaltyPoints) || 0,
      });
    } else {
      setSelectedCustomer(null);
    }
    setCustomerName(customer?.name || "");
    setCustomerPhone(customer?.phone || "");
    setCustomerEmail(customer?.email || "");
    setCustomerSearch(customer?.phone || customer?.name || "");
    setDiscountAmount(snap.discountAmount || "");
    if (snap.discountType === "PERCENTAGE" || snap.discountType === "FIXED") {
      setDiscountType(snap.discountType);
    }
    setDiscountPercent2(snap.discountPercent2 || "");
    setNotes(snap.notes || "");
    setLoyaltyRedeemInput(snap.loyaltyRedeemInput || "");
    setStep("cart");
  };

  const refreshQuotations = async () => {
    if (!posLocationId) {
      setQuotations([]);
      return;
    }
    const res = await listQuotations(posLocationId);
    const rows = (res?.data as PosQuotationRecord[] | undefined) || [];
    setQuotations(
      Array.isArray(rows) ? rows.filter((row) => row.status === "OPEN") : [],
    );
  };

  const saveCurrentQuote = async () => {
    if (cart.length === 0 || savingQuote) return;
    if (!posLocationId) {
      toast.error("Select a branch/location before saving a quote");
      return;
    }
    const note =
      window.prompt(
        "Quote note (customer name or phone)?",
        customerName || customerPhone || "",
      ) ?? "";
    setSavingQuote(true);
    try {
      const res = await createQuotation({
        locationId: posLocationId,
        note: note.trim() || undefined,
        cartJson: buildHeldSnapshot(),
        itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
        totalAmount: total,
        customerId: selectedCustomer?.id,
        customerName: customerName || selectedCustomer?.name,
        customerPhone: customerPhone || selectedCustomer?.phone,
      });
      const row = res?.data as PosQuotationRecord | undefined;
      if (!res?.success && !row) {
        throw new Error(res?.message || "Failed to save quote");
      }
      if (row?.id) setOpenQuoteId(row.id);
      toast.success(row?.quoteNumber ? `Quote ${row.quoteNumber} saved` : "Quote saved");
      await refreshQuotations();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not save quote";
      toast.error(message);
    } finally {
      setSavingQuote(false);
    }
  };

  const resumeQuote = async (id: string) => {
    if (cart.length > 0) {
      const ok = window.confirm("Replace the current cart with this quote?");
      if (!ok) return;
    }
    const res = await getQuotation(id);
    const row = res?.data as PosQuotationRecord | undefined;
    const snap = row?.cartJson;
    if (!row?.id || !snap || !Array.isArray(snap.cart) || snap.cart.length === 0) {
      toast.error("Quote is empty");
      return;
    }
    applyHeldSnapshot(snap);
    setOpenQuoteId(row.id);
    setShowQuotations(false);
    toast.success(row.quoteNumber ? `Loaded ${row.quoteNumber}` : "Quote loaded");
  };

  const voidQuote = async (id: string) => {
    if (!window.confirm("Void this quotation?")) return;
    await voidQuotation(id);
    if (openQuoteId === id) setOpenQuoteId(null);
    await refreshQuotations();
  };

  const refreshHeldCarts = async () => {
    if (!posLocationId) {
      setHeldCarts([]);
      return;
    }
    const res = await listHeldCarts(posLocationId);
    const rows = (res?.data as PosHeldCartRecord[] | undefined) || [];
    setHeldCarts(Array.isArray(rows) ? rows : []);
  };

  const openHoldNoteModal = () => {
    if (cart.length === 0 || holdingCart) return;
    if (!posLocationId) {
      toast.error("Select a branch/location before holding the cart");
      return;
    }
    setHoldNoteDraft(customerName || customerPhone || "");
    setShowHoldNoteModal(true);
  };

  const confirmHoldCart = async () => {
    if (cart.length === 0 || holdingCart) return;
    if (!posLocationId) {
      toast.error("Select a branch/location before holding the cart");
      return;
    }
    const note = holdNoteDraft.trim();
    setHoldingCart(true);
    try {
      const res = await createHeldCart({
        locationId: posLocationId,
        note: note || undefined,
        cartJson: buildHeldSnapshot(),
        itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
        totalAmount: subtotal,
      });
      const ok =
        (res as { ok?: boolean } | null)?.ok === true ||
        res?.success === true ||
        !!(res as { data?: unknown } | null)?.data;
      if (!ok) {
        throw new Error(
          (res as { message?: string } | null)?.message || "Failed to hold cart",
        );
      }
      setShowHoldNoteModal(false);
      clearCart();
      try {
        sessionStorage.removeItem(POS_OPEN_CART_BACKUP_KEY);
      } catch {
        /* ignore */
      }
      await refreshHeldCarts();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not hold cart";
      toast.error(message);
    } finally {
      setHoldingCart(false);
    }
  };

  const holdCurrentCart = async () => {
    openHoldNoteModal();
  };

  const resumeHeldCart = async (id: string) => {
    if (cart.length > 0) {
      const ok = window.confirm("Replace the current cart with the held cart?");
      if (!ok) return;
    }
    const res = await getHeldCart(id);
    const row = res?.data as PosHeldCartRecord | undefined;
    const snap = row?.cartJson;
    if (!res || (res as { ok?: boolean }).ok === false) {
      toast.error(
        (res as { message?: string } | null)?.message || "Could not load held cart",
      );
      return;
    }
    if (!snap || !Array.isArray(snap.cart) || snap.cart.length === 0) {
      toast.error("Held cart is empty");
      return;
    }
    applyHeldSnapshot(snap);
    await discardHeldCart(id);
    setShowHeldCarts(false);
    toast.success("Held cart restored");
    await refreshHeldCarts();
  };

  const discardHeld = async (id: string) => {
    if (!window.confirm("Discard this held cart?")) return;
    await discardHeldCart(id);
    await refreshHeldCarts();
  };

  useEffect(() => {
    void refreshHeldCarts();
    void refreshQuotations();
    void loadRecentSales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posLocationId]);

  useEffect(() => {
    if (!posLocationId) return;
    try {
      sessionStorage.setItem(
        POS_OPEN_CART_BACKUP_KEY,
        JSON.stringify({
          locationId: posLocationId,
          snapshot: buildHeldSnapshot(),
          savedAt: Date.now(),
        }),
      );
    } catch {
      /* ignore quota */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, customerName, customerPhone, customerEmail, discountAmount, discountType, discountPercent2, notes, posLocationId]);

  useEffect(() => {
    if (!posLocationId || cartBackupRestoredRef.current) return;
    cartBackupRestoredRef.current = true;
    try {
      const raw = sessionStorage.getItem(POS_OPEN_CART_BACKUP_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        locationId?: string;
        savedAt?: number;
        snapshot?: HeldCartSnapshot;
      };
      if (parsed.locationId !== posLocationId) return;
      if (!parsed.savedAt || Date.now() - parsed.savedAt > 4 * 60 * 60 * 1000) return;
      if (!parsed.snapshot?.cart?.length) return;
      applyHeldSnapshot(parsed.snapshot);
      toast.success("Restored unsaved cart");
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posLocationId]);

  // AI list scan → cart prefill (from Invoices/elsewhere or same-page modal)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(AI_POS_PREFILL_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        savedAt?: number;
        snapshot?: HeldCartSnapshot;
      };
      if (!parsed.savedAt || Date.now() - parsed.savedAt > 30 * 60 * 1000) {
        sessionStorage.removeItem(AI_POS_PREFILL_KEY);
        return;
      }
      if (!parsed.snapshot?.cart?.length) {
        sessionStorage.removeItem(AI_POS_PREFILL_KEY);
        return;
      }
      applyHeldSnapshot(parsed.snapshot);
      sessionStorage.removeItem(AI_POS_PREFILL_KEY);
      toast.success(`Loaded ${parsed.snapshot.cart.length} item(s) from AI scan`);
    } catch {
      sessionStorage.removeItem(AI_POS_PREFILL_KEY);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const holdCurrentCartRef = useRef(holdCurrentCart);
  holdCurrentCartRef.current = holdCurrentCart;
  const expressCheckoutRef = useRef(expressCheckout);
  expressCheckoutRef.current = expressCheckout;
  const requestClearCartRef = useRef(requestClearCart);
  requestClearCartRef.current = requestClearCart;
  const applyWholesaleModeRef = useRef(applyWholesaleMode);
  applyWholesaleModeRef.current = applyWholesaleMode;
  const openRegisterRef = useRef(openRegister);
  openRegisterRef.current = openRegister;
  const goToCustomerRef = useRef(goToCustomer);
  goToCustomerRef.current = goToCustomer;
  const goToPaymentRef = useRef(goToPayment);
  goToPaymentRef.current = goToPayment;
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  const wizardNextRef = useRef(wizardNext);
  wizardNextRef.current = wizardNext;
  const handleProcessSaleRef = useRef(handleProcessSale);
  handleProcessSaleRef.current = handleProcessSale;
  const saveCurrentQuoteRef = useRef(saveCurrentQuote);
  saveCurrentQuoteRef.current = saveCurrentQuote;
  const openPosExchangeRef = useRef(openPosExchange);
  openPosExchangeRef.current = openPosExchange;
  const toggleCourierDeliveryRef = useRef(toggleCourierDelivery);
  toggleCourierDeliveryRef.current = toggleCourierDelivery;
  const toggleAdvancePaymentRef = useRef(toggleAdvancePayment);
  toggleAdvancePaymentRef.current = toggleAdvancePayment;
  const selectPaymentByDigitRef = useRef(selectPaymentByDigit);
  selectPaymentByDigitRef.current = selectPaymentByDigit;
  const enableSplitTenderRef = useRef(enableSplitTender);
  enableSplitTenderRef.current = enableSplitTender;
  const openCustomerDisplayRef = useRef(openCustomerDisplay);
  openCustomerDisplayRef.current = openCustomerDisplay;
  const loadRecentSalesRef = useRef(loadRecentSales);
  loadRecentSalesRef.current = loadRecentSales;
  const refreshHeldCartsRef = useRef(refreshHeldCarts);
  refreshHeldCartsRef.current = refreshHeldCarts;
  const refreshQuotationsRef = useRef(refreshQuotations);
  refreshQuotationsRef.current = refreshQuotations;
  const changePosLayoutRef = useRef(changePosLayout);
  changePosLayoutRef.current = changePosLayout;
  // stepRef is declared earlier (scanner / courier capture) and kept in sync there
  const posLayoutRef = useRef(posLayout);
  posLayoutRef.current = posLayout;
  const useWholesalePricesRef = useRef(useWholesalePrices);
  useWholesalePricesRef.current = useWholesalePrices;
  const customerDisplayEnabledRef = useRef(customerDisplayEnabled);
  customerDisplayEnabledRef.current = customerDisplayEnabled;
  const isSplitTenderRef = useRef(isSplitTender);
  isSplitTenderRef.current = isSplitTender;
  const canSplitPayRef = useRef(canSplitPay);
  canSplitPayRef.current = canSplitPay;

  useEffect(() => {
    if (cart.length === 0) setShowCartExpanded(false);
  }, [cart.length]);

  // Cashier shortcuts. Enter alone is NOT bound to pay  HID barcode scanners
  // send Enter after each scan and must not complete the sale.
  useEffect(() => {
    const clickFirst = (selector: string) => {
      const buttons = document.querySelectorAll<HTMLButtonElement>(selector);
      buttons[0]?.click();
    };

    const onShortcut = (e: KeyboardEvent) => {
      const key = e.key;
      const lower = key.toLowerCase();
      if (usedProductsLineId) {
        if (key === 'Escape') { e.preventDefault(); setUsedProductsLineId(null); }
        return;
      }
      if (showCartExpanded && key === "Escape") {
        if (freePickerOffer || keypadProduct) return;
        e.preventDefault();
        setShowCartExpanded(false);
        return;
      }
      if (e.isComposing || e.keyCode === 229) return;
      const inField = isEditableKeyboardTarget(e.target);
      const modalOpen =
        showShortcutHelp ||
        showScanner ||
        showBarcodeSelect ||
        showCourierTrackingScanner ||
        showAiListScan ||
        showQuotations ||
        showHeldCarts ||
        showCartExpanded ||
        showRecentSales ||
        showPosReturn ||
        showPosExchange ||
        showHoldNoteModal ||
        showRegister ||
        showCloseRegister;

      if (key === "F1") {
        if (inField || modalOpen) return;
        e.preventDefault();
        setShowShortcutHelp(true);
        return;
      }

      if (key === "Escape") {
        if (modalOpen) return;
        if (
          !inField &&
          (stepRef.current === "customer" || stepRef.current === "payment")
        ) {
          e.preventDefault();
          goBackRef.current();
          return;
        }
        if (
          !inField &&
          productSearchInputRef.current &&
          document.activeElement === productSearchInputRef.current &&
          productSearchInputRef.current.value
        ) {
          e.preventDefault();
          setProductSearch("");
          return;
        }
        return;
      }

      if (
        showScanner ||
        showBarcodeSelect ||
        showCourierTrackingScanner ||
        showPosReturn ||
        showPosExchange ||
        showShortcutHelp
      ) {
        return;
      }

      if (key === "F4") {
        e.preventDefault();
        productSearchInputRef.current?.focus();
        productSearchInputRef.current?.select();
        return;
      }
      if (key === "F2") {
        e.preventDefault();
        clickFirst("[data-pos-qty-plus]");
        return;
      }
      if (key === "F3") {
        e.preventDefault();
        clickFirst("[data-pos-qty-minus]");
        return;
      }
      if (key === "F5") {
        e.preventDefault();
        setShowScanner(true);
        return;
      }
      if (key === "F6") {
        e.preventDefault();
        if (stepRef.current === "cart") goToCustomerRef.current();
        requestAnimationFrame(() => {
          customerSearchInputRef.current?.focus();
          customerSearchInputRef.current?.select();
        });
        return;
      }
      if (key === "F9" || key === "F10") {
        e.preventDefault();
        if (stepRef.current === "payment") {
          void handleProcessSaleRef.current();
        } else {
          wizardNextRef.current();
        }
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && !inField) {
        const filterMap: Record<
          string,
          "all" | "products" | "services" | "reload"
        > = {
          "1": "all",
          "2": "products",
          "3": "services",
          "4": "reload",
        };
        if (filterMap[key]) {
          e.preventDefault();
          setSelectedItemType(filterMap[key]);
          return;
        }
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (key === "?" || (e.shiftKey && key === "/")) {
        if (inField || modalOpen) return;
        e.preventDefault();
        setShowShortcutHelp(true);
        return;
      }

      if (e.shiftKey && key === "Enter") {
        if (inField) return;
        e.preventDefault();
        wizardNextRef.current();
        return;
      }

      if (inField) return;

      if (
        stepRef.current === "payment" &&
        !e.shiftKey &&
        ["1", "2", "3", "4", "5", "6"].includes(key)
      ) {
        e.preventDefault();
        selectPaymentByDigitRef.current(key);
        return;
      }

      if (!e.shiftKey) return;

      const actions: Record<string, () => void> = {
        e: () => expressCheckoutRef.current("CASH"),
        d: () => expressCheckoutRef.current("CARD"),
        c: () => requestClearCartRef.current(),
        h: () => void holdCurrentCartRef.current(),
        p: () => {
          void refreshHeldCartsRef.current();
          setShowHeldCarts(true);
        },
        q: () => void saveCurrentQuoteRef.current(),
        o: () => {
          void refreshQuotationsRef.current();
          setShowQuotations(true);
        },
        a: () => setShowAiListScan(true),
        r: () => setShowPosReturn(true),
        x: () => openPosExchangeRef.current(),
        w: () =>
          applyWholesaleModeRef.current(!useWholesalePricesRef.current),
        t: () => {
          void loadRecentSalesRef.current();
          setShowRecentSales(true);
        },
        g: () => void openRegisterRef.current(),
        l: () =>
          changePosLayoutRef.current(
            posLayoutRef.current === "classic" ? "checkout" : "classic",
          ),
        m: () => {
          if (!customerDisplayEnabledRef.current) {
            toast.error("Customer display is disabled in POS settings");
            return;
          }
          openCustomerDisplayRef.current();
        },
        j: () => {
          if (stepRef.current === "cart") goToCustomerRef.current();
          toggleAdvancePaymentRef.current();
        },
        v: () => {
          if (stepRef.current === "cart") goToCustomerRef.current();
          toggleCourierDeliveryRef.current();
        },
        b: () => {
          if (stepRef.current !== "payment") {
            if (stepRef.current === "cart") goToCustomerRef.current();
            else goToPaymentRef.current();
            return;
          }
          if (!canSplitPayRef.current) {
            toast.error("Split tender is not available for this payment");
            return;
          }
          if (isSplitTenderRef.current) setSplitRows([]);
          else enableSplitTenderRef.current();
        },
        s: () => setShowScanner(true),
      };

      const run = actions[lower];
      if (!run) return;
      e.preventDefault();
      run();
    };

    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, [
    usedProductsLineId,
    showScanner,
    showBarcodeSelect,
    showCourierTrackingScanner,
    showPosReturn,
    showPosExchange,
    showShortcutHelp,
    showAiListScan,
    showQuotations,
    showHeldCarts,
    showCartExpanded,
    freePickerOffer,
    keypadProduct,
    showRecentSales,
    showHoldNoteModal,
    showRegister,
    showCloseRegister,
  ]);

  // ─── Render ─────────────────────────────────────────────────────────────────

  // Show cash drawer gate for branch-level users before POS is usable
  const branchLocationId = user?.locationId || user?.branchId || "";

  if (drawerChecked && !drawerIsOpen && !isOrgAdmin && branchLocationId) {
    return (
      <CashDrawerBlocker
        locationId={branchLocationId}
        onDrawerOpened={() => {
          setDrawerIsOpen(true);
          getActiveDrawer(branchLocationId)
            .then((res: any) => {
              setActiveDrawerRecord(
                (res?.data as CashDrawerRecord | null) ?? null,
              );
            })
            .catch(() => setActiveDrawerRecord(null));
        }}
      />
    );
  }

  // Block POS if settings haven't been configured in the backend yet
  if (!isOrgAdmin && !posSettingsLoading && posSettingsConfigured === false) {
    return <POSSettingsBlocker settingsPath="/superadmin/pos/settings" />;
  }

  if (!hasLoadedProducts && loadingProducts) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-orange-800 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">
            Loading {preOrderMode ? "Pre-order POS" : "Quick POS"}…
          </p>
        </div>
      </div>
    );
  }

  const renderCartLine = (item: CartItem, displayIdx: number, expanded = false) => {
    const cardLayout = isCheckoutLayout || expanded;
    const itemDisc = lineDiscountLkr(item);
    const itemTotal = cartLineTotal(item);
    return (
    <li
      key={item.id}
      className={`px-4 py-3 space-y-2 ${
        expanded
          ? "min-w-0 rounded-lg border border-gray-200"
          : cardLayout
            ? "lg:min-w-0 lg:rounded-lg lg:border lg:border-gray-200 lg:p-2.5"
            : ""
      } ${
        displayIdx === 0 && cart.length > 1 ? "bg-blue-50/60" : ""
      }`}
    >
      <div className={`flex items-center gap-3 ${cardLayout ? "lg:flex-col lg:items-start lg:gap-2" : ""}`}>
      <div className={`flex-1 min-w-0 ${cardLayout ? "lg:w-full" : ""}`}>
        <p className={`text-xs font-semibold text-gray-800 truncate ${cardLayout ? "lg:whitespace-normal lg:break-words" : ""}`}>
          {item.isFreeItem ? (
            <span className="mr-1 inline-flex items-center rounded bg-emerald-100 text-emerald-800 px-1 py-0.5 text-[10px] font-bold">
              FREE
            </span>
          ) : null}
          {isStockOnlyLine(item) ? (
            <span
              className="mr-1 inline-flex items-center rounded bg-amber-100 text-amber-800 px-1 py-0.5 text-[10px] font-bold"
              title="Price and cost are 0: stock is deducted, but this line is not printed on the bill"
            >
              STOCK ONLY
            </span>
          ) : null}
          {item.isReload
            ? item.reloadPhone
              ? `${item.name} · ${item.reloadPhone}`
              : item.name
            : item.name}
        </p>
        {item.isFreeItem && item.freeOfferName ? (
          <p className="text-[10px] text-emerald-700 mt-0.5 truncate">
            {item.freeOfferName}
            {item.freeOfferBuyQty != null &&
            item.freeOfferFreeQty != null
              ? ` · Buy ${item.freeOfferBuyQty} Get ${item.freeOfferFreeQty}`
              : ""}
          </p>
        ) : null}
        {item.isReload ? (
          <p className="text-xs text-emerald-700 font-medium mt-0.5">
            Reload {getCurrencyCode()}{formatMoneyAmount(item.quantity)}
            {item.price !== 1
              ? ` · ${formatCurrency(item.price * item.quantity)}`
              : ""}
          </p>
        ) : item.isFreeItem ? (
          <p className="text-xs text-orange-800 font-medium mt-0.5">
            {formatCurrency(item.price)}
          </p>
        ) : !item.isService ? (
          <div className="mt-0.5 flex items-center gap-1 flex-wrap text-xs font-medium text-orange-800">
            <span className="text-[10px] text-gray-500">{getCurrencyCode()}</span>
            <CartNumberInput
              value={Number.isFinite(item.price) ? item.price : 0}
              step="0.01"
              ariaLabel={`Unit price for ${item.name}`}
              title="Edit the price for this sale only"
              onCommit={(next) => updateLinePrice(item.id, next)}
              className="w-24 rounded-md border border-gray-200 hover:border-gray-300 focus:border-brand-orange px-1.5 py-0.5 text-xs font-semibold text-orange-800 focus:outline-none focus:ring-1 focus:ring-brand-orange/30"
            />
            {isWeighted(item) && (
              <span className="text-[10px] text-gray-500">
                / {String(item.unitOfMeasure ?? "").toLowerCase()}
              </span>
            )}
            {item.retailPrice != null &&
              Number(item.retailPrice) !== Number(item.price) &&
              !(useWholesalePrices &&
                Number(item.wholesalePrice) === Number(item.price)) && (
                <span className="text-[10px] text-gray-400 line-through">
                  {formatCurrency(Number(item.retailPrice))}
                </span>
              )}
            {useWholesalePrices &&
              Number(item.wholesalePrice) > 0 &&
              Number(item.wholesalePrice) === Number(item.price) && (
                <span className="rounded bg-violet-100 text-violet-700 px-1 text-[9px] font-bold">
                  WHOLESALE
                </span>
              )}
          </div>
        ) : (
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-[10px] text-gray-500">
              Amount
            </span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={
                Number.isFinite(item.price) ? item.price : 0
              }
              onChange={(e) =>
                updateServicePrice(
                  item.id,
                  Number(e.target.value),
                )
              }
              className="w-20 rounded-md border border-gray-300 px-2 py-0.5 text-xs text-gray-800"
            />
          </div>
        )}
        {!item.isReload && !item.isFreeItem && (
          <p className="mt-0.5 text-[11px] text-gray-500">
            {formatCurrency(Number(item.price) || 0)} ×{" "}
            {isWeighted(item)
              ? formatQty(item.quantity, item)
              : item.quantity}{" "}
            ={" "}
            <span className="font-bold text-gray-800">
              {formatCurrency(
                (Number(item.price) || 0) * Number(item.quantity),
              )}
            </span>
            {itemDisc > 0 && (
              <span className="font-bold text-green-600">
                {" "}→ {formatCurrency(itemTotal)}
              </span>
            )}
          </p>
        )}
      </div>
      {item.isReload ? (
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-bold text-gray-800">
            {formatCurrency(item.price * item.quantity)}
          </span>
          <button
            onClick={() => removeFromCart(item.id)}
            className="ml-1 text-red-300 hover:text-red-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : isWarrantyCartLine(item) ? (
        <div className="flex items-center gap-1.5">
          <span className="w-6 text-center text-sm font-bold text-gray-800">
            1
          </span>
          <button
            onClick={() => removeFromCart(item.id)}
            className="ml-1 text-red-300 hover:text-red-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-pos-qty-minus
            onClick={() =>
              updateQty(
                item.id,
                roundQty(item.quantity - stepOf(item)),
              )
            }
            className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <Minus className="w-3 h-3 text-gray-600" />
          </button>
          {isWeighted(item) ? (
            <button
              type="button"
              onClick={() => {
                const p = products.find((pr) => pr.id === item.id);
                if (p) setKeypadProduct(p);
              }}
              className="min-w-14 rounded px-1 text-center text-sm font-bold text-gray-800 underline decoration-dotted underline-offset-2 hover:text-orange-600"
              title="Tap to type an exact amount"
            >
              {formatQty(item.quantity, item)}
            </button>
          ) : (
            <CartNumberInput
              value={item.quantity}
              min={1}
              step="1"
              ariaLabel={`Quantity for ${item.name}`}
              title="Type a quantity, then Enter"
              onCommit={(next) => updateQty(item.id, Math.round(next))}
              className="w-12 rounded-md border border-gray-200 hover:border-gray-300 focus:border-brand-orange px-1 py-0.5 text-center text-sm font-bold text-gray-800 focus:outline-none focus:ring-1 focus:ring-brand-orange/30 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          )}
          <button
            type="button"
            data-testid="quick-pos-qty-plus"
            data-pos-qty-plus
            onClick={() =>
              updateQty(
                item.id,
                roundQty(item.quantity + stepOf(item)),
              )
            }
            className="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <Plus className="w-3 h-3 text-gray-600" />
          </button>
          <button
            onClick={() => removeFromCart(item.id)}
            className="ml-1 text-red-300 hover:text-red-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      </div>
      {!item.isReload && !staffDiscountHidden && (
        <div className={`flex items-center gap-1.5 pl-0.5 ${cardLayout ? "lg:flex-wrap" : ""}`}>
          <Tag className="w-3 h-3 text-gray-400 shrink-0" />
          <input
            type="number"
            min="0"
            step="0.01"
            value={
              item.lineDiscountValue
                ? item.lineDiscountValue
                : ""
            }
            onChange={(e) =>
              updateLineDiscount(
                item.id,
                item.lineDiscountType || "FIXED",
                e.target.value,
              )
            }
            placeholder="0"
            className="w-16 rounded-md border border-gray-200 px-1.5 py-0.5 text-[11px] text-gray-800"
          />
          <select
            value={item.lineDiscountType || "FIXED"}
            onChange={(e) =>
              updateLineDiscount(
                item.id,
                e.target.value as LineDiscountType,
                item.lineDiscountValue
                  ? String(item.lineDiscountValue)
                  : "",
              )
            }
            className="rounded-md border border-gray-200 px-1 py-0.5 text-[11px] bg-white text-gray-600"
          >
            <option value="FIXED">{getCurrencyCode()}</option>
            <option value="PERCENTAGE">%</option>
          </select>
          {itemDisc > 0 && (
            <span className="text-[11px] font-medium text-green-600">
              −{formatCurrency(itemDisc)}
            </span>
          )}
        </div>
      )}
      {isWarrantyCartLine(item) && (
        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
          {item.issueWarranty === false ? (
            <>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-semibold text-gray-500">
                no warranty
              </span>
              <button
                type="button"
                onClick={() => setLineWarranty(item.id, true)}
                className="text-[10px] font-medium text-emerald-700 underline underline-offset-2"
              >
                add warranty
              </button>
            </>
          ) : (
            <>
              <WarrantyMonthsPicker
                months={item.warrantyMonths}
                defaultMonths={item.defaultWarrantyMonths}
                onChange={(m) => setLineWarrantyMonths(item.id, m)}
              />
              <span className="text-[10px] text-emerald-700">
                warranty card will be issued
              </span>
              <button
                type="button"
                onClick={() => setLineWarranty(item.id, false)}
                className="text-[10px] font-medium text-gray-500 underline underline-offset-2"
              >
                skip
              </button>
            </>
          )}
        </div>
      )}
      {!item.isReload && !item.trackSerials && (
        <button type="button" onClick={() => setUsedProductsLineId(item.id)}
          className={`mt-2 text-xs px-2 py-1 rounded border ${item.requiresUsedProducts && !item.usedProducts?.length ? 'border-red-300 text-red-700 bg-red-50' : 'border-orange-200 text-orange-700 bg-orange-50'}`}>
          Used products{item.requiresUsedProducts ? ' *' : ''}: {item.usedProducts?.length || 0} · Edit
        </button>
      )}
      {(isWarrantyIssuingLine(item) || item.trackSerials) && (
        <input
          value={item.serialNumber || ""}
          onChange={(e) =>
            updateSerialNumber(item.id, e.target.value)
          }
          placeholder={
            item.trackSerials && Number(item.quantity) > 1
              ? `${item.quantity} serials, comma separated`
              : "IMEI / serial required"
          }
          className="w-full rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-mono text-gray-800"
        />
      )}
      {!item.isFreeItem &&
        (() => {
          const active = cartFreeOffers.find(
            ({ offer }) => offer.triggerProductId === item.productId,
          );
          if (!active) return null;
          const { offer, ent, freeSel } = active;
          // Several lines can share a product; the offer belongs to the first one only.
          const ownerLine = cart.find(
            (line) => !line.isFreeItem && line.productId === offer.triggerProductId,
          );
          if (ownerLine?.id !== item.id) return null;

          if (skippedFreeOfferIds.has(offer.id)) {
            return (
              <div className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5 flex items-center justify-between gap-2">
                <p className="text-[10px] text-gray-500 min-w-0 truncate">
                  Free offer skipped · {offer.name}
                </p>
                <button
                  type="button"
                  onClick={() => openFreePickerForOffer(offer, ent)}
                  className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-900 shrink-0"
                >
                  Select free
                </button>
              </div>
            );
          }

          if (freeSel >= ent) {
            return (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 min-w-0 text-[10px] text-emerald-800">
                  <Gift className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span className="truncate font-medium">
                    Free applied ({freeSel}/{ent})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => openFreePickerForOffer(offer, ent)}
                  className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-900 shrink-0"
                >
                  Change
                </button>
              </div>
            );
          }

          return (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 space-y-1.5">
              <p className="text-[10px] text-amber-900">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Gift className="w-3 h-3 text-amber-600" />
                  This product has a free offer.
                </span>{" "}
                {offer.name} · Buy {offer.buyQuantity} Get {offer.freeQuantity} · free {freeSel}/{ent}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => skipFreeOffer(offer.id)}
                  className="flex-1 rounded border border-gray-300 bg-white px-2 py-1 text-[10px] font-medium text-gray-700"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openFreePickerForOffer(offer, ent)
                  }
                  className="flex-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white"
                >
                  Select free products
                </button>
              </div>
            </div>
          );
        })()}
    </li>
    );
  };

  return (
    <div
      className={
        isCheckoutLayout
          ? "grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:h-[calc(100vh-6rem)] min-h-[calc(100vh-6rem)] w-full bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
          : "flex flex-col lg:flex-row gap-4 min-h-[calc(100vh-6rem)] w-full"
      }
    >
      <PoleDisplayModal open={poleDisplay.setupOpen} onClose={poleDisplay.closeSetup} />

      {keypadProduct && createPortal(
        <div className="relative z-[120]">
        <QuantityKeypadModal
          product={keypadProduct}
          initialQuantity={
            cart.find((i) => i.id === keypadProduct.id)?.quantity ?? undefined
          }
          onConfirm={(qty) => {
            const existing = cart.find((i) => i.id === keypadProduct.id);
            if (existing) {
              updateQty(keypadProduct.id, qty);
              setKeypadProduct(null);
            } else {
              addWeighedToCart(keypadProduct, qty);
            }
          }}
          onClose={() => setKeypadProduct(null)}
        />
        </div>,
        document.body,
      )}
      {/* ═══ LEFT: Product Grid ═══════════════════════════════════════════════ */}
      <div
        className={
          isCheckoutLayout
            ? "flex flex-col min-h-[40vh] lg:min-h-0 lg:h-full border-b lg:border-b-0 lg:border-r border-gray-200 overflow-hidden min-w-0 bg-white"
            : "flex-[2] flex flex-col min-h-[50vh] lg:min-h-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden min-w-0"
        }
      >
        {/* Header  wrap so Register/Keys never clip inside overflow-hidden panel */}
        <div className="border-b border-gray-100 flex flex-wrap items-center gap-x-2 gap-y-2 p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0">
            <Zap className={`w-5 h-5 shrink-0 ${preOrderMode ? "text-amber-600" : "text-orange-800"}`} />
            <h1
              data-testid="quick-pos-page"
              className={`font-bold text-gray-900 shrink-0 ${isCheckoutLayout ? "text-sm" : "text-base sm:text-lg"}`}
            >
              {preOrderMode ? "Pre-order POS" : "Quick POS"}
            </h1>
            {preOrderMode && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-900 bg-amber-50 border border-amber-300 px-1.5 py-0.5 rounded">
                Out of stock only
              </span>
            )}

            {/* Working branch.
                Org admin picks it here   "All branches" shows every branch's
                stock for browsing, but a sale must name one branch, so checkout
                stays blocked until one is chosen. A branch user is locked to the
                branch assigned to their account and just sees which one it is. */}
            {isOrgAdmin ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <MapPin
                  className={`w-4 h-4 ${selectedLocationId ? "text-orange-800" : "text-amber-500"}`}
                />
                <select
                  data-testid="quick-pos-branch-select"
                  value={selectedLocationId}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  title="Branch to browse stock and record the sale against"
                  className={`px-2 py-1.5 text-xs font-semibold rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/30 max-w-[11rem] ${
                    selectedLocationId
                      ? "border-gray-200 text-gray-800"
                      : "border-amber-300 text-amber-700 bg-amber-50"
                  }`}
                >
                  <option value="">All branches</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              selectedLocationDetails?.name && (
                <span
                  title="Your assigned branch"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-orange-800 bg-brand-orange/10 border border-brand-orange/20 shrink-0 max-w-[11rem] truncate"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{selectedLocationDetails.name}</span>
                </span>
              )
            )}

            <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-50 shrink-0">
              <button
                type="button"
                title="Classic: large product grid"
                onClick={() => changePosLayout("classic")}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  posLayout === "classic"
                    ? "bg-white text-orange-800 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Classic</span>
              </button>
              <button
                type="button"
                title="Checkout: compact products, wide payment"
                onClick={() => changePosLayout("checkout")}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  posLayout === "checkout"
                    ? "bg-white text-orange-800 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Checkout</span>
              </button>
            </div>
            {customerDisplayEnabled && (
              <button
                type="button"
                onClick={openCustomerDisplay}
                title="Open customer display on second screen"
                className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                  customerDisplayActive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-transparent"
                }`}
              >
                <Monitor className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">
                  {customerDisplayActive ? "Display on" : "Customer display"}
                </span>
              </button>
            )}
            {poleDisplay.supported && (
              <button
                type="button"
                onClick={poleDisplay.openSetup}
                title={
                  poleDisplay.connected
                    ? "Pole display connected   click to change settings"
                    : "Set up the counter pole display (serial/COM)"
                }
                className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                  poleDisplay.connected
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-transparent"
                }`}
              >
                <Tv2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">
                  {poleDisplay.connected ? "Pole display on" : "Pole display"}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            <span className="text-xs text-gray-400 tabular-nums shrink-0 px-1">
              {totalProducts} products
            </span>
            <button
              type="button"
              data-testid="quick-pos-return"
              title="POS return   Shift+R"
              onClick={() => setShowPosReturn(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Return</span>
            </button>
            <button
              type="button"
              title="Exchange   cart is the replacement   Shift+X"
              onClick={openPosExchange}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Exchange</span>
            </button>
            <button
              type="button"
              title="Recent completed sales   Shift+T"
              onClick={() => {
                void loadRecentSales();
                setShowRecentSales(true);
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 shrink-0"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Recent</span>
            </button>
            <div
              role="tablist"
              aria-label="Price list"
              title="Retail / wholesale prices   Shift+W"
              className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!useWholesalePrices}
                onClick={() => useWholesalePrices && applyWholesaleMode(false)}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
                  !useWholesalePrices
                    ? "bg-white text-orange-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Retail
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={useWholesalePrices}
                onClick={() => !useWholesalePrices && applyWholesaleMode(true)}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
                  useWholesalePrices
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Wholesale
              </button>
            </div>
            <button
              type="button"
              title="Cash register   Shift+G"
              onClick={() => void openRegister()}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 shrink-0"
            >
              <Banknote className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Register</span>
            </button>
            <button
              type="button"
              title="Keyboard shortcuts   F1 or ?"
              onClick={() => setShowShortcutHelp(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 shrink-0"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Keys</span>
            </button>
          </div>
        </div>

        {/* Search + Category */}
        <div className={`border-b border-gray-100 space-y-2 ${isCheckoutLayout ? "p-2" : "p-3"}`}>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                ref={productSearchInputRef}
                data-testid="quick-pos-product-search"
                type="text"
                placeholder="Search by name, code, SKU, or ID…"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
              />
              {productSearch && (
                <button
                  onClick={() => setProductSearch("")}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => setShowScanner(true)}
              disabled={scanning}
              title="Scan barcode   F5 / Shift+S"
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shrink-0 disabled:opacity-50"
            >
              <ScanLine className="w-4 h-4" />
              <span className="hidden sm:inline">Scan</span>
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {(preOrderMode
              ? [{ id: "products", label: "Out of stock" }]
              : [
                  { id: "all", label: "All" },
                  { id: "products", label: "Products" },
                  { id: "services", label: "Services" },
                  { id: "reload", label: "Reload" },
                ]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() =>
                  setSelectedItemType(
                    tab.id as "all" | "products" | "services" | "reload",
                  )
                }
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  selectedItemType === tab.id ||
                  (preOrderMode && tab.id === "products")
                    ? preOrderMode
                      ? "bg-amber-600 text-white"
                      : "bg-brand-orange text-primary-foreground"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
            {variantFilterApplies && variantGroups.length > 0 && (
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowVariantFilter(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    variantFilterCount > 0
                      ? "bg-brand-orange text-primary-foreground"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Variants
                  {variantFilterCount > 0 && (
                    <span className="rounded-full bg-white/25 px-1.5 text-[10px]">
                      {variantFilterCount}
                    </span>
                  )}
                </button>
                {variantFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVariantFilters({})}
                    title="Clear variant filter"
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-brand-orange text-primary-foreground"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat === "all"
                  ? "All"
                  : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Product grid / Reload form */}
        <div className={`flex-1 overflow-y-auto ${isCheckoutLayout ? "p-2" : "p-3"}`}>
          {selectedItemType === "reload" ? (
            <div className="space-y-4">
              {loadingProducts ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                  <p className="text-sm">Loading reload providers…</p>
                </div>
              ) : typeFilteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                  <Smartphone className="w-10 h-10 mb-2" />
                  <p className="text-sm">No reload providers found</p>
                  <p className="text-xs mt-1 text-center px-4">
                    Create a Reload product (Dialog, Hutch, …) and add credit amount in Stock.
                  </p>
                </div>
              ) : (
                <>
                  <div className={isCheckoutLayout ? "grid grid-cols-2 gap-2" : "grid grid-cols-2 sm:grid-cols-3 gap-3"}>
                    {typeFilteredProducts.map((product) => {
                      const selected = reloadProviderId === product.id;
                      return (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => setReloadProviderId(product.id)}
                          className={`relative flex text-left transition-all hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-400/40 ${
                            isCheckoutLayout
                              ? "flex-col bg-white border rounded-lg p-2"
                              : "flex-col bg-white border rounded-xl p-3"
                          } ${
                            selected
                              ? "border-emerald-600 bg-emerald-50/40"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <div className={`rounded-lg bg-emerald-50 flex items-center justify-center ${isCheckoutLayout ? "w-full h-12 mb-1.5" : "w-full h-16 mb-2"}`}>
                            <Smartphone className={isCheckoutLayout ? "w-5 h-5 text-emerald-600" : "w-7 h-7 text-emerald-600"} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-gray-800 line-clamp-2">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-emerald-700">
                              Balance: {getCurrencyCode()}{formatMoneyAmount(product.stock)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {reloadProviderId && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                      <p className="text-sm font-semibold text-gray-800">
                        Reload details  {" "}
                        {products.find((p) => p.id === reloadProviderId)?.name}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Phone number{" "}
                            <span className="font-normal text-gray-400">
                              (optional)
                            </span>
                          </label>
                          <input
                            type="tel"
                            value={reloadPhone}
                            onChange={(e) => setReloadPhone(e.target.value)}
                            placeholder="07XXXXXXXX"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Amount ({getCurrencyCode()}) / Cards
                          </label>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={reloadAmount}
                            onChange={(e) => setReloadAmount(e.target.value)}
                            placeholder="100"
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={addReloadToCart}
                        className="w-full py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                      >
                        Add Reload to Cart
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : loadingProducts ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400">
              <Loader2 className="w-8 h-8 animate-spin mb-2" />
              <p className="text-sm">Loading products…</p>
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400">
              <Package className="w-10 h-10 mb-2" />
              <p className="text-sm">
                {preOrderMode
                  ? "No out-of-stock products for this branch"
                  : "No items found"}
              </p>
            </div>
          ) : (
            <div
              className={
                isCheckoutLayout
                  ? "grid grid-cols-2 gap-2"
                  : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3"
              }
            >
              {displayedProducts.map((product) => {
                const inCart = cart.find((i) =>
                  product.isReload
                    ? i.productId === product.productId && i.isReload
                    : i.id === product.id,
                );
                return (
                  <button
                    key={product.id}
                    data-testid="quick-pos-product"
                    data-product-code={String((product as any).sku || (product as any).productCode || product.id)}
                    data-product-name={String(product.name || "")}
                    onClick={() => addToCart(product)}
                    disabled={
                      !preOrderMode &&
                      !product.isService && !product.isMadeToOrder &&
                      !product.isReload &&
                      product.stock <= 0
                    }
                    className={`relative bg-white border text-left transition-all hover:shadow-md hover:border-brand-orange/40 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                      isCheckoutLayout
                        ? "flex flex-col rounded-lg p-2"
                        : "flex flex-col rounded-xl p-3"
                    } ${
                      !preOrderMode &&
                      !product.isService && !product.isMadeToOrder &&
                      !product.isReload &&
                      product.stock <= 0
                        ? "opacity-50 cursor-not-allowed"
                        : "cursor-pointer"
                    } ${inCart ? "border-brand-orange bg-blue-50/30" : "border-gray-200"} ${
                      preOrderMode ? "border-amber-200" : ""
                    }`}
                  >
                    {inCart && !product.isReload && (
                      <span className={`absolute bg-brand-orange text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isCheckoutLayout ? "top-1 right-1" : "top-2 right-2"}`}>
                        {inCart.quantity}
                      </span>
                    )}
                    {product.discountInfo && !isCheckoutLayout && (
                      <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {product.discountInfo.discountType === "PERCENTAGE"
                          ? `${product.discountInfo.discountValue}% OFF`
                          : `${formatCurrency(product.discountInfo.discountAmount)} OFF`}
                      </span>
                    )}
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className={`object-cover rounded-lg bg-gray-50 ${isCheckoutLayout ? "w-full h-16 mb-1.5" : "w-full h-28 mb-2"}`}
                      />
                    ) : (
                      <div className={`rounded-lg bg-gray-100 flex items-center justify-center ${isCheckoutLayout ? "w-full h-16 mb-1.5" : "w-full h-28 mb-2"}`}>
                        {product.isReload ? (
                          <Smartphone className={isCheckoutLayout ? "w-5 h-5 text-emerald-400" : "w-8 h-8 text-emerald-400"} />
                        ) : (
                          <Package className={isCheckoutLayout ? "w-5 h-5 text-gray-300" : "w-8 h-8 text-gray-300"} />
                        )}
                      </div>
                    )}
                    <div className={`min-w-0 ${isCheckoutLayout ? "flex-1" : ""}`}>
                    <p className="text-xs font-semibold text-gray-800 line-clamp-2 leading-tight">
                      {product.name}
                    </p>
                    {!product.isService && !product.isMadeToOrder && !product.isReload && (
                      <div className="mt-0.5">
                        <WarrantyBadge
                          months={product.warrantyMonths}
                          compact={isCheckoutLayout}
                        />
                      </div>
                    )}
                    {product.brand && !isCheckoutLayout && (
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {product.brand}
                      </p>
                    )}
                    <div className={`flex items-center justify-between ${isCheckoutLayout ? "pt-0.5 gap-2" : "mt-auto pt-2"}`}>
                      <div>
                        {product.isReload ? (
                          <span className="text-xs font-bold text-emerald-700">
                            Reload
                          </span>
                        ) : useWholesalePrices && hasWholesalePrice(product) ? (
                          <>
                            <span className="text-xs font-bold text-violet-700">
                              {isWeighted(product)
                                ? formatUnitPrice(Number(product.wholesalePrice), product)
                                : formatCurrency(Number(product.wholesalePrice))}
                            </span>
                            {!isCheckoutLayout && (
                              <span className="block text-[10px] text-gray-400">
                                Retail {formatCurrency(product.price)}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span
                              className={`text-xs font-bold ${product.discountInfo ? "text-red-600" : "text-orange-800"}`}
                            >
                              {isWeighted(product)
                                ? formatUnitPrice(product.price, product)
                                : formatCurrency(product.price)}
                            </span>
                            {product.originalPrice !== undefined && !isCheckoutLayout && (
                              <span className="block text-[10px] text-gray-400 line-through">
                                {formatCurrency(product.originalPrice)}
                              </span>
                            )}
                            {useWholesalePrices && !product.isService && !product.isMadeToOrder && !isCheckoutLayout && (
                              <span className="block text-[10px] text-amber-600">
                                No wholesale price
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-medium ${
                          product.isService
                            ? "text-indigo-600"
                            : product.isReload
                              ? "text-emerald-600"
                              : product.stock <= 5
                                ? "text-orange-500"
                                : "text-green-600"
                        }`}
                      >
                        {product.isService
                          ? "Service"
                          : product.isReload
                            ? `${getCurrencyCode()} ${formatMoneyAmount(product.stock)}`
                            : product.stock <= 0
                              ? "Out"
                              : `${product.stock} left`}
                      </span>
                    </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-3 py-2 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-2">
          <div className="text-xs text-gray-500">
            Page {productPage} / {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">Rows</label>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setProductPage(1);
              }}
              className="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white"
            >
              {[10, 30, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <button
              onClick={() => setProductPage((p) => Math.max(1, p - 1))}
              disabled={productPage <= 1 || loadingProducts}
              className="px-2.5 py-1 text-xs rounded-md border border-gray-300 bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <button
              onClick={() => setProductPage((p) => Math.min(totalPages, p + 1))}
              disabled={productPage >= totalPages || loadingProducts}
              className="px-2.5 py-1 text-xs rounded-md border border-gray-300 bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
        {!isCheckoutLayout && (
        <div className="px-3 pb-2 border-t-0 bg-gray-50 flex items-center justify-center gap-2">
          <span className="text-xs text-gray-500">Go to page</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={jumpPageInput}
            onChange={(e) => setJumpPageInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const parsed = Number(jumpPageInput);
                if (!Number.isFinite(parsed)) return;
                setProductPage(
                  Math.min(totalPages, Math.max(1, Math.floor(parsed))),
                );
              }
            }}
            className="w-16 text-xs border border-gray-300 rounded-md px-2 py-1 text-center bg-white"
          />
          <button
            onClick={() => {
              const parsed = Number(jumpPageInput);
              if (!Number.isFinite(parsed)) return;
              setProductPage(
                Math.min(totalPages, Math.max(1, Math.floor(parsed))),
              );
            }}
            className="px-2.5 py-1 text-xs rounded-md border border-gray-300 bg-white"
          >
            Go
          </button>
        </div>
        )}
      </div>

      {/* ═══ RIGHT: Checkout Panel ════════════════════════════════════════════ */}
      <div
        className={
          isCheckoutLayout
            ? "flex flex-col min-h-[50vh] lg:min-h-0 lg:h-full overflow-hidden min-w-0 bg-white"
            : "w-full lg:flex-1 lg:h-[80vh] lg:min-w-0 flex flex-col min-h-[40vh] lg:min-h-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
        }
      >
        {/* Step bar */}
        <div className={`p-4 border-b border-gray-100 ${isCheckoutLayout ? "lg:py-2.5" : ""}`}>
          <StepBar current={step} />
        </div>

        {/* ── STEP: CART ── */}
        {step === "cart" && (
          <>
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-semibold text-gray-700">
                  Cart ({cart.length})
                </span>
                {editingSaleId && (
                  <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                    Editing {editingSaleNumber || "sale"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    void refreshHeldCarts();
                    setShowHeldCarts(true);
                  }}
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md border ${
                    heldCarts.length > 0
                      ? "text-amber-900 bg-amber-50 border-amber-300"
                      : "text-orange-800 bg-white border-gray-200 hover:bg-gray-50"
                  }`}
                  title="Parked carts — Shift+P"
                >
                  <Pause className="w-3 h-3" />
                  Parked ({heldCarts.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void refreshQuotations();
                    setShowQuotations(true);
                  }}
                  className="text-xs font-semibold text-orange-800 hover:underline"
                >
                  Quotes ({quotations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowAiListScan(true)}
                  className="text-xs font-semibold text-violet-700 hover:underline inline-flex items-center gap-1"
                  title="Scan bill / product list with AI"
                >
                  <Camera className="w-3 h-3" />
                  AI list
                </button>
                {openQuoteId && (
                  <span className="text-[10px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded">
                    Quote open
                  </span>
                )}
              </div>
              {cart.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCartExpanded(true)}
                    title="View all cart items in a full screen view"
                    className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 px-2 py-0.5 rounded-md flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3" />
                    Expand
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveCurrentQuote()}
                    disabled={savingQuote}
                    title="Save quotation"
                    className="text-xs text-violet-600 hover:text-violet-800 flex items-center gap-1 disabled:opacity-40"
                  >
                    <FileText className="w-3 h-3" />
                    Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => void holdCurrentCart()}
                    disabled={holdingCart}
                    title="Hold cart — Shift+H"
                    className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 px-2 py-0.5 rounded-md flex items-center gap-1 disabled:opacity-40"
                  >
                    <Pause className="w-3 h-3" />
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={requestClearCart}
                    className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Clear
                  </button>
                </div>
              )}
            </div>

            <div ref={cartListRef} className="min-h-0 flex-1 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8">
                  <ShoppingCart className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm font-medium">Cart is empty</p>
                  <p className="text-xs mt-1">Click products to add them</p>
                </div>
              ) : (
                <ul className={isCheckoutLayout
                  ? "max-lg:divide-y max-lg:divide-gray-50 lg:grid lg:grid-cols-3 lg:gap-2 lg:p-3"
                  : "divide-y divide-gray-50"}
                >
                  {/* Newest line first (cart state stays in scan order for receipts). */}
                  {[...cart].reverse().map((item, displayIdx) => renderCartLine(item, displayIdx))}
                </ul>
              )}
            </div>

            {/* Cart totals + proceed */}
            <div className={`border-t border-gray-100 p-4 space-y-3 ${isCheckoutLayout ? "lg:py-2.5 lg:space-y-2" : ""}`}>
              {recentSales.length > 0 && (
                hideRecentSales ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHideRecentSales(false);
                      persistHideRecentSales(false);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-200 bg-gray-50 px-2 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-orange-800 hover:border-brand-orange/30"
                    title="Show recent sales"
                  >
                    <Eye className="w-3 h-3" />
                    Show recent sales
                  </button>
                ) : (
                <div className="rounded-lg border border-gray-100 bg-gray-50 px-2 py-1.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-gray-500">
                      Recent sales
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setHideRecentSales(true);
                          persistHideRecentSales(true);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-gray-700"
                        title="Hide recent sales"
                      >
                        <EyeOff className="w-3 h-3" />
                        Hide
                      </button>
                      <button
                        type="button"
                        onClick={openAllOrders}
                        className="text-[11px] font-semibold text-orange-800 hover:underline"
                      >
                        See all
                      </button>
                    </div>
                  </div>
                  <ul className="space-y-0.5">
                    {recentSales.slice(0, 10).map((sale) => (
                      <li
                        key={sale.id}
                        className="flex items-center justify-between gap-2 text-[11px] text-gray-700"
                      >
                        <span className="truncate">
                          {sale.saleNumber}
                          {sale.customerName ? ` · ${sale.customerName}` : ""}
                        </span>
                        <span className="shrink-0 font-semibold">
                          {formatCurrency(sale.totalAmount)}
                        </span>
                        <button
                          type="button"
                          title="Edit"
                          disabled={loadingEditSaleId === sale.id}
                          onClick={() => void startEditRecentSale(sale)}
                          className="shrink-0 text-gray-400 hover:text-amber-600 disabled:opacity-40"
                        >
                          {loadingEditSaleId === sale.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Pencil className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Reprint"
                          disabled={reprintingSaleId === sale.id}
                          onClick={() => void reprintRecentSale(sale)}
                          className="shrink-0 text-gray-400 hover:text-orange-800 disabled:opacity-40"
                        >
                          {reprintingSaleId === sale.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Printer className="w-3 h-3" />
                          )}
                        </button>
                        {/* Hidden when the organization turned sale cancel off in POS Settings */}
                        {posSettings.saleCancelEnabled && (
                        <button
                          type="button"
                          title="Cancel sale"
                          disabled={cancellingSaleId === sale.id}
                          onClick={() => openCancelRecentSale(sale)}
                          className="shrink-0 text-gray-400 hover:text-red-600 disabled:opacity-40"
                        >
                          {cancellingSaleId === sale.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Ban className="w-3 h-3" />
                          )}
                        </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                )
              )}
              {lineDiscountTotal > 0 && (
                <div className="flex justify-between text-xs text-green-600">
                  <span>Line discounts</span>
                  <span>− {formatCurrency(lineDiscountTotal)}</span>
                </div>
              )}
              {!editingSaleId && saleStaffOptions.length > 0 && (
                <label className="flex items-center gap-2 text-xs text-gray-600">
                  <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="shrink-0 font-medium">Sale by</span>
                  <select
                    value={saleAssigneeId}
                    onChange={(e) => setSaleAssigneeId(e.target.value)}
                    className={`flex-1 min-w-0 rounded-md border px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                      saleAssigneeId && saleAssigneeId !== user?.id
                        ? "border-amber-300 bg-amber-50 text-amber-900 font-semibold"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <option value="">
                      {user?.name ? `${user.name} (me)` : "Me"}
                    </option>
                    {saleStaffOptions
                      .filter((s) => s.id !== user?.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <div className="flex justify-between text-sm font-semibold text-gray-800">
                <span>Total</span>
                <span className="text-orange-800">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <button
                type="button"
                data-testid="quick-pos-checkout"
                onClick={goToCustomer}
                disabled={cart.length === 0 || isProcessing}
                className="w-full py-3 rounded-xl bg-brand-orange text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-brand-orange-dark transition-colors"
              >
                Checkout <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* ── STEP: CUSTOMER ── */}
        {step === "customer" && (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-500" />
                <span className="text-sm font-semibold text-gray-700">
                  Customer
                </span>
              </div>
              <span className="text-xs text-gray-400 italic">
                {isCourierStockAdjustmentOnly
                  ? "Receiver skipped by POS setting"
                  : courierEnabled
                    ? "Required for delivery"
                    : "Optional – you can skip"}
              </span>
            </div>

            <div className={`flex-1 overflow-y-auto p-4 ${isCheckoutLayout ? "lg:p-6" : ""} space-y-4`}>
              {/* Customer search */}
              <div className="relative">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  <Phone className="w-3 h-3 inline mr-1" />
                  Search by phone / name
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    ref={customerSearchInputRef}
                    data-testid="quick-pos-customer-search"
                    type="text"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setCustomerPhone(e.target.value);
                      if (
                        selectedCustomer &&
                        e.target.value !== selectedCustomer.phone
                      ) {
                        setSelectedCustomer(null);
                        setCustomerName("");
                        setCustomerEmail("");
                      }
                    }}
                    placeholder="07xxxxxxxx or name…"
                    className="w-full pl-9 pr-9 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                  />
                  {isSearchingCustomer && (
                    <Loader2 className="absolute right-3 top-2.5 w-4 h-4 animate-spin text-gray-400" />
                  )}
                  {selectedCustomer && (
                    <button
                      onClick={() => {
                        setSelectedCustomer(null);
                        setCustomerSearch("");
                        setCustomerName("");
                        setCustomerPhone("");
                        setCustomerEmail("");
                        setRecipientAddress("");
                        setRecipientCity("");
                        setLoyaltyRedeemInput("");
                      }}
                      className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Dropdown results */}
                {showCustomerDropdown && !selectedCustomer && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-44 overflow-y-auto">
                    {customerResults.length === 0 && !isSearchingCustomer ? (
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="text-xs text-gray-500">
                          No customers found
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCustomerDropdown(false);
                            setShowAddCustomerModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange text-primary-foreground text-xs font-semibold hover:bg-brand-orange-dark"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Add customer
                        </button>
                      </div>
                    ) : (
                      customerResults.map((c) => (
                        <button
                          key={c.id}
                          data-testid="quick-pos-customer-result"
                          data-customer-phone={String(c.phone || c.contactNumber || "")}
                          onClick={() => selectCustomer(c)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left"
                        >
                          <div className="w-7 h-7 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0">
                            <User className="w-3.5 h-3.5 text-orange-800" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-gray-800">
                              {c.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {c.phone || c.contactNumber}
                              {Number(c.loyaltyPoints) > 0
                                ? ` · ${c.loyaltyPoints} pts`
                                : ""}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Selected customer badge */}
              {selectedCustomer && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                  <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-green-800">
                      {selectedCustomer.name}
                    </p>
                    <p className="text-[10px] text-green-600">
                      {selectedCustomer.phone || selectedCustomer.contactNumber}
                      {loyaltyAvailable > 0
                        ? ` · ${loyaltyAvailable} loyalty pts (1 pt = ${getCurrencyCode()} 1)`
                        : ""}
                    </p>
                    {selectedCustomer.effectiveLimit != null && (
                      <p className="text-[10px] text-amber-700 mt-0.5">
                        Advance limit {getCurrencyCode()}{" "}
                        {formatMoneyAmount(selectedCustomer.effectiveLimit)}
                        {" · "}
                        Outstanding {getCurrencyCode()}{" "}
                        {formatMoneyAmount(selectedCustomer.outstandingAdvance)}
                        {" · "}
                        Remaining {getCurrencyCode()}{" "}
                        {formatMoneyAmount(selectedCustomer.remainingAdvance)}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {selectedCustomer && loyaltyAvailable > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Redeem loyalty points
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      max={loyaltyAvailable}
                      value={loyaltyRedeemInput}
                      onChange={(e) => setLoyaltyRedeemInput(e.target.value)}
                      placeholder="0"
                      className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                    />
                    <button
                      type="button"
                      onClick={() => setLoyaltyRedeemInput(String(loyaltyAvailable))}
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                    >
                      All
                    </button>
                  </div>
                  {loyaltyRedeem > 0 && (
                    <p className="text-[11px] text-green-700 mt-1">
                      Redeeming {loyaltyRedeem} pts = {formatCurrency(loyaltyRedeem)} off
                    </p>
                  )}
                </div>
              )}

              {/* ── Advance Payment + Courier (side by side in checkout layout) ── */}
              <div className={isCheckoutLayout ? "grid grid-cols-1 xl:grid-cols-2 gap-4 items-start" : "space-y-4"}>
              <div className="rounded-xl border border-gray-200 p-3 space-y-3">
                <button
                  type="button"
                  data-testid="quick-pos-advance-toggle"
                  onClick={toggleAdvancePayment}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <Clock className="w-4 h-4 text-amber-600" />
                    Advance Payment
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                      isAdvancePayment
                        ? "bg-amber-100 text-amber-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {isAdvancePayment ? "ON" : "OFF"}
                  </span>
                </button>

                {isAdvancePayment && (
                  <div className="space-y-3 pt-2 border-t border-gray-100">
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      Advance payment creates a job. Customer name &amp; phone are
                      required and saved automatically.
                      {selectedCustomer?.effectiveLimit != null
                        ? ` This customer can take up to ${getCurrencyCode()} ${formatMoneyAmount(Number(
                            selectedCustomer.remainingAdvance ?? 0,
                          ))} more in outstanding advances.`
                        : ""}
                    </p>

                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Customer Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Customer name"
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Customer Phone <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="07xxxxxxxx"
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                    </div>

                    {/* Auto job summary   type & title from product, due date auto */}
                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-2.5 space-y-2">
                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          Job type (auto   change if needed)
                        </label>
                        <select
                          value={saleJob.jobType}
                          onChange={(e) =>
                            setSaleJob({
                              ...saleJob,
                              jobType: e.target.value as SaleJobType,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md"
                        >
                          {(
                            [
                              "PHOTO_FRAME",
                              "GRAPHIC_DESIGN",
                              "PRINTING",
                              "CUSTOM",
                              "OTHER",
                            ] as SaleJobType[]
                          ).map((t) => (
                            <option key={t} value={t}>
                              {SALE_JOB_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-gray-500 mb-1">
                          Title (auto)
                        </label>
                        <input
                          value={saleJob.title}
                          onChange={(e) =>
                            setSaleJob({ ...saleJob, title: e.target.value })
                          }
                          className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-gray-500 mb-1">
                            Priority
                          </label>
                          <select
                            value={saleJob.priority || "NORMAL"}
                            onChange={(e) =>
                              setSaleJob({
                                ...saleJob,
                                priority: e.target.value as Priority,
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md"
                          >
                            {(["LOW", "NORMAL", "MEDIUM", "HIGH", "URGENT"] as Priority[]).map(
                              (p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ),
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-gray-500 mb-1">
                            Due date
                          </label>
                          <input
                            type="date"
                            value={saleJob.dueDate || advanceDueDate}
                            onChange={(e) => {
                              setSaleJob({ ...saleJob, dueDate: e.target.value });
                              setAdvanceDueDate(e.target.value);
                            }}
                            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-md"
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Enter the advance amount at the payment step (0 up to full).
                    </p>
                  </div>
                )}
              </div>

              {canUseCourier && (
              <div className="rounded-xl border border-gray-200 p-3 space-y-3">
                <button
                  type="button"
                  title="Courier delivery   Shift+V"
                  onClick={toggleCourierDelivery}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <Truck className="w-4 h-4 text-orange-800" />
                    Courier Delivery
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                      courierEnabled
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {courierEnabled ? "ON" : "OFF"}
                  </span>
                </button>

                {courierEnabled && (
                  <div className="space-y-3 pt-2 border-t border-gray-100">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Courier Service <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={selectedCourierId}
                        onChange={(e) => setSelectedCourierId(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30 bg-white"
                      >
                        <option value="">Select courier…</option>
                        {courierServices
                          .filter((service) => service.isActive)
                          .map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.name}
                            </option>
                          ))}
                      </select>
                    </div>

                    {isCourierStockAdjustmentOnly ? (
                      <div className="space-y-3">
                        <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
                          Receiver details are skipped. This will create an
                          internal system-only courier record and adjust stock
                          using the selected branch details.
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Tracking number{" "}
                            <span className="text-gray-400 font-normal">
                              (optional)
                            </span>
                          </label>
                          <div className="flex gap-2">
                            <input
                              ref={courierTrackingInputRef}
                              type="text"
                              value={courierTrackingNumber}
                              onChange={(e) =>
                                setCourierTrackingNumber(
                                  e.target.value.toUpperCase(),
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  applyCourierTrackingScan(
                                    courierTrackingNumber,
                                    { silent: true },
                                  );
                                }
                              }}
                              placeholder="Scan or enter e.g. CCP14760959"
                              className="flex-1 px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                              autoComplete="off"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowCourierTrackingScanner(true)
                              }
                              title="Open camera scanner"
                              className="px-3 py-2 bg-brand-orange text-primary-foreground rounded-lg hover:bg-brand-orange-dark transition-colors shrink-0"
                            >
                              <ScanLine className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] text-gray-400">
                            Use a USB/barcode reader on this step   the tracking
                            number fills automatically. It is saved as the
                            shipment and tracking number on the courier record.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Phone <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="tel"
                              value={customerPhone}
                              onChange={(e) => setCustomerPhone(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Address <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            value={recipientAddress}
                            onChange={(e) => setRecipientAddress(e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              City <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={recipientCity}
                              onChange={(e) => setRecipientCity(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Postal Code
                            </label>
                            <input
                              type="text"
                              value={recipientPostalCode}
                              onChange={(e) =>
                                setRecipientPostalCode(e.target.value)
                              }
                              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Weight (kg) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          value={courierWeight}
                          onChange={(e) =>
                            setCourierWeight(
                              Math.max(0.1, parseFloat(e.target.value) || 1),
                            )
                          }
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Pieces
                        </label>
                        <input
                          type="number"
                          readOnly
                          value={courierPieces || 1}
                          className="w-full px-3 py-2 text-sm border border-gray-100 rounded-lg bg-gray-50 text-gray-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Shipping ({getCurrencyCode()})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={shippingCharge}
                          onChange={(e) =>
                            setShippingCharge(parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Insurance ({getCurrencyCode()})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={insuranceCharge}
                          onChange={(e) =>
                            setInsuranceCharge(parseFloat(e.target.value) || 0)
                          }
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Additional charges ({getCurrencyCode()})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={additionalCharges}
                        onChange={(e) =>
                          setAdditionalCharges(parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                    </div>

                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3 space-y-1 text-xs">
                      <div className="flex justify-between text-gray-600">
                        <span>Products</span>
                        <span>{formatCurrency(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>Courier charges</span>
                        <span>{formatCurrency(courierChargesTotal)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-gray-900 pt-1 border-t border-gray-200">
                        <span>Order total</span>
                        <span>{formatCurrency(productTotal + courierChargesTotal)}</span>
                      </div>
                      <p className="text-[10px] text-gray-400 pt-1">
                        Discount applied on payment step. COD collects full order
                        total including shipping.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              )}
              </div>

              <p className="text-xs text-gray-400 text-center">
                {isCourierStockAdjustmentOnly
                  ? "Stock adjustment only: receiver details are not required."
                  : courierEnabled
                    ? "Courier orders need customer and delivery details."
                  : "No customer? That's fine – tap "}
                {!courierEnabled && <strong>Skip</strong>}
                {!courierEnabled && " to proceed as walk-in."}
              </p>
            </div>

            <div className="border-t border-gray-100 p-4 space-y-2">
              <button
                data-testid="quick-pos-skip-customer"
                onClick={goToPayment}
                className="w-full py-3 rounded-xl bg-brand-orange text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 hover:bg-brand-orange-dark transition-colors"
              >
                {courierEnabled
                  ? "Continue to Payment"
                  : selectedCustomer
                    ? "Continue"
                    : "Skip & Continue"}{" "}
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={goBack}
                className="w-full py-2 text-xs text-gray-500 hover:text-gray-700"
              >
                ← Back to Cart
              </button>
            </div>
          </>
        )}

        {/* ── STEP: PAYMENT ── */}
        {step === "payment" && (
          <>
            <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
              <CreditCard className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-semibold text-gray-700">
                Payment
              </span>
            </div>

            <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${isCheckoutLayout ? "lg:p-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0 lg:content-start" : ""}`}>
              {/* Optional: turn this sale into a Job (auto-creates a Sale Job).
                  Hidden for advance payments   those are always jobs and are
                  configured (type/title/due/priority) back on the customer step. */}
              {isAdvancePayment ? (
                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>
                    Advance job:{" "}
                    <strong>{SALE_JOB_TYPE_LABELS[saleJob.jobType]}</strong>  {" "}
                    {saleJob.title || "untitled"}
                  </span>
                </div>
              ) : (
                <SaleJobFields value={saleJob} onChange={setSaleJob} />
              )}

              {/* Order summary */}
              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({cart.length} items)</span>
                  <span>{formatCurrency(grossSubtotal)}</span>
                </div>
                {lineDiscountTotal > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Line discounts</span>
                    <span>- {formatCurrency(lineDiscountTotal)}</span>
                  </div>
                )}
                {multipleDiscountsEnabled && multiDiscountMath && multiDiscountMath.amount1 > 0 ? (
                  <>
                    <div className="flex justify-between text-green-600">
                      <span>
                        Disc. 1 ({formatDiscountPercentLabel(multiDiscountMath.percent1)}%)
                      </span>
                      <span>- {formatCurrency(multiDiscountMath.amount1)}</span>
                    </div>
                    {multiDiscountMath.amount2 > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>
                          Disc. 2 ({formatDiscountPercentLabel(multiDiscountMath.percent2)}%)
                        </span>
                        <span>- {formatCurrency(multiDiscountMath.amount2)}</span>
                      </div>
                    )}
                  </>
                ) : (
                  billDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Bill discount</span>
                      <span>- {formatCurrency(billDiscount)}</span>
                    </div>
                  )
                )}
                {loyaltyRedeem > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Loyalty ({loyaltyRedeem} pts)</span>
                    <span>- {formatCurrency(loyaltyRedeem)}</span>
                  </div>
                )}
                {courierEnabled && (
                  <>
                    <div className="flex justify-between text-gray-600">
                      <span>Products (after discount)</span>
                      <span>{formatCurrency(productTotal)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Courier charges</span>
                      <span>{formatCurrency(courierChargesTotal)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-200">
                  <span>{courierEnabled && paymentMethod === "COD" ? "Total COD" : "Total"}</span>
                  <span className="text-orange-800 text-sm">
                    {formatCurrency(total)}{taxQuote && taxQuote.tax > 0 && <span className="ml-2 text-xs font-normal">({posTax.mode === 'INCLUSIVE' ? 'includes' : 'adds'} tax {formatCurrency(taxQuote.tax)})</span>}
                  </span>
                </div>
              </div>

              {/* Which branch this sale is recorded against.
                  Read-only here on purpose   the branch is chosen once in the
                  header, because changing it mid-cart has to clear the cart. */}
              {isOrgAdmin && (
                <div>
                  <label className="flex items-center gap-1 text-xs font-medium text-gray-600 mb-1.5">
                    <MapPin className="w-3 h-3" /> Branch / Location{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  {selectedLocationId ? (
                    <div className="w-full px-3 py-2 text-sm rounded-lg bg-gray-50 border border-gray-200 text-gray-800 font-medium truncate">
                      {selectedLocationDetails?.name ||
                        locations.find((l) => l.id === selectedLocationId)?.name ||
                        "Selected branch"}
                    </div>
                  ) : (
                    <div className="w-full px-3 py-2 text-sm rounded-lg bg-amber-50 border border-amber-300 text-amber-800">
                      Choose a branch in the header above   a sale must be
                      recorded against one branch.
                    </div>
                  )}
                </div>
              )}

              {/* Discount */}
              {!staffDiscountHidden ? (
              <div className="space-y-2">
                <label className="flex items-center gap-1 text-xs font-medium text-gray-600">
                  <Tag className="w-3 h-3" /> Discount (optional)
                </label>
                {multipleDiscountsEnabled ? (
                  <>
                    <div className="flex gap-2 items-center">
                      <span className="text-xs text-gray-500 w-16 shrink-0">Disc. 1</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={discountAmount}
                        onChange={(e) => setDiscountAmount(e.target.value)}
                        placeholder="0"
                        className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                      <span className="text-xs text-gray-500 w-6">%</span>
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className="text-xs text-gray-500 w-16 shrink-0">Disc. 2</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={discountPercent2}
                        onChange={(e) => setDiscountPercent2(e.target.value)}
                        placeholder="0"
                        className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                      <span className="text-xs text-gray-500 w-6">%</span>
                    </div>
                    {multiDiscountMath && multiDiscountMath.discountLkr > 0 && (
                      <div className="text-xs text-green-700 space-y-0.5">
                        {multiDiscountMath.amount1 > 0 && (
                          <p>
                            Disc. 1 ({formatDiscountPercentLabel(multiDiscountMath.percent1)}%):{" "}
                            -{formatCurrency(multiDiscountMath.amount1)}
                          </p>
                        )}
                        {multiDiscountMath.amount2 > 0 && (
                          <p>
                            Disc. 2 ({formatDiscountPercentLabel(multiDiscountMath.percent2)}%):{" "}
                            -{formatCurrency(multiDiscountMath.amount2)}
                          </p>
                        )}
                        <p className="font-medium text-gray-700">
                          After discounts: {formatCurrency(multiDiscountMath.afterSecond)}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex gap-2">
                    <input
                      data-testid="quick-pos-discount-amount"
                      type="number"
                      min="0"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      placeholder="0"
                      className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                    />
                    <select
                      data-testid="quick-pos-discount-type"
                      value={discountType}
                      onChange={(e) =>
                        setDiscountType(e.target.value as "FIXED" | "PERCENTAGE")
                      }
                      className="px-2 py-2 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                    >
                      <option value="FIXED">{getCurrencyCode()}</option>
                      <option value="PERCENTAGE">%</option>
                    </select>
                  </div>
                )}
              </div>
              ) : orgDefaultDiscountValue > 0 ? (
                <div className="rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-800">
                  Organization discount applied:{" "}
                  {orgDefaultDiscountType === "PERCENTAGE"
                    ? `${orgDefaultDiscountValue}%`
                    : formatCurrency(orgDefaultDiscountValue)}
                </div>
              ) : null}

              {selectedCustomer && loyaltyAvailable > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Redeem loyalty ({loyaltyAvailable} pts, 1 pt = {getCurrencyCode()} 1)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      max={loyaltyAvailable}
                      value={loyaltyRedeemInput}
                      onChange={(e) => setLoyaltyRedeemInput(e.target.value)}
                      placeholder="0"
                      className="flex-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                    />
                    <button
                      type="button"
                      onClick={() => setLoyaltyRedeemInput(String(loyaltyAvailable))}
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                    >
                      All
                    </button>
                  </div>
                </div>
              )}

              {allowBackdatedSales && !editingSaleId && !courierEnabled && (
                <div>
                  <label htmlFor="quick-pos-sale-date" className="text-xs font-medium text-gray-600 mb-1.5 block">
                    Sale date (optional)
                  </label>
                  <input
                    id="quick-pos-sale-date"
                    type="date"
                    value={saleDate || todayColombo()}
                    max={todayColombo()}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Past dates apply to the sale and reports. Stock and payments are processed normally.
                  </p>
                </div>
              )}

              {/* Payment method */}
              <div className={isCheckoutLayout ? "lg:col-span-2" : undefined}>
                <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                  Payment Method
                </label>
                <div className={`grid gap-2 ${isCheckoutLayout ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"}`}>
                  {[
                    ...(!courierEnabled
                      ? [
                          {
                            val: "CASH" as PaymentMethod,
                            label: "Cash",
                            Icon: Banknote,
                          },
                        ]
                      : [
                          {
                            val: "COD" as PaymentMethod,
                            label: "COD",
                            Icon: Truck,
                          },
                        ]),
                    {
                      val: "CARD" as PaymentMethod,
                      label: "Card",
                      Icon: CreditCard,
                    },
                    {
                      val: "BANK_TRANSFER" as PaymentMethod,
                      label: "Bank",
                      Icon: Receipt,
                    },
                    {
                      val: "KOKO" as PaymentMethod,
                      label: "KoKo",
                      Icon: Layers,
                    },
                    {
                      val: "MINTPAY" as PaymentMethod,
                      label: "MintPay",
                      Icon: Wallet,
                    },
                    {
                      val: "PAZY" as PaymentMethod,
                      label: "Pazy",
                      Icon: Smartphone,
                    },
                  ].map(({ val, label, Icon }) => (
                    <button
                      key={val}
                      data-testid={`quick-pos-pay-${String(label).toLowerCase().replace(/\s+/g, '-')}`}
                      onClick={() => {
                        setPaymentMethod(val);
                        setPartialAmountInput("");
                        if (["KOKO", "MINTPAY", "PAZY", "COD"].includes(val)) {
                          setSplitRows([]);
                        }
                        if (val !== "CASH") {
                          setIsAdvancePayment(false);
                          setAdvanceDueDate("");
                        }
                      }}
                      className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-semibold transition-colors ${
                        paymentMethod === val
                          ? "bg-brand-orange text-primary-foreground border-brand-orange"
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
                {paymentMethod === 'BANK_TRANSFER' && !isSplitTender && customBankMethods.length > 0 && <label className="mt-2 grid gap-1 text-xs font-semibold text-gray-700">
                  Bank account / payment method
                  <select className="rounded-lg border border-gray-200 bg-white p-2" value={accountingMethod} onChange={(event) => setAccountingMethod(event.target.value)}>
                    <option value="">Default bank mapping</option>
                    {customBankMethods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}
                  </select>
                </label>}
                {canSplitPay && (
                  <div className="mt-2">
                    <button
                      type="button"
                      data-testid="quick-pos-split-tender"
                      onClick={() =>
                        isSplitTender ? setSplitRows([]) : enableSplitTender()
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        isSplitTender
                          ? "bg-brand-orange text-primary-foreground border-brand-orange"
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <Split className="w-3.5 h-3.5" />
                      {isSplitTender ? "Split on" : "Split tender"}
                    </button>
                  </div>
                )}
              </div>

              {isSplitTender && (
                <div className="space-y-2 rounded-xl border border-gray-200 p-3">
                  <p className="text-xs font-semibold text-gray-700">
                    Split tender   amounts must equal {formatCurrency(total)}
                  </p>
                  {splitRows.map((row) => (
                    <div key={row.id} className="flex items-center gap-2">
                      <select
                        data-testid="quick-pos-split-method"
                        value={row.method}
                        onChange={(e) =>
                          updateSplitRow(row.id, {
                            method: e.target.value as SplitPayMethod,
                            accountingMethod: undefined,
                          })
                        }
                        className="w-28 px-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                      >
                        {SPLIT_PAY_OPTIONS.map((opt) => (
                          <option key={opt.val} value={opt.val}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {row.method === 'BANK_TRANSFER' && customBankMethods.length > 0 && <select aria-label="Split payment bank method" className="max-w-36 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs" value={row.accountingMethod || ''} onChange={(event) => updateSplitRow(row.id, { accountingMethod: event.target.value || undefined })}>
                        <option value="">Default bank</option>{customBankMethods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}
                      </select>}
                      <input
                        data-testid="quick-pos-split-amount"
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.amount}
                        onChange={(e) =>
                          updateSplitRow(row.id, { amount: e.target.value })
                        }
                        placeholder="0.00"
                        className="flex-1 px-2 py-1.5 text-sm border border-gray-200 rounded-lg"
                      />
                      {splitRemainder > 0.009 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateSplitRow(row.id, {
                              amount: (
                                (parseFloat(row.amount) || 0) + splitRemainder
                              ).toFixed(2),
                            })
                          }
                          className="text-[11px] font-semibold text-orange-800 shrink-0"
                        >
                          Fill
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeSplitRow(row.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {splitRows.length < 3 && (
                    <button
                      type="button"
                      onClick={addSplitRow}
                      className="text-xs font-semibold text-orange-800 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add payment
                    </button>
                  )}
                  <p
                    className={`text-xs font-medium ${
                      splitOk ? "text-green-600" : "text-amber-700"
                    }`}
                  >
                    {splitOk
                      ? "Split covers the total"
                      : `Allocated ${formatCurrency(splitAllocated)} · remaining ${formatCurrency(Math.abs(splitRemainder))}${
                          splitRemainder < 0 ? " over" : ""
                        }`}
                  </p>
                  {splitRows.some((row) => row.method === "CASH") && (
                    <div>
                      <label className="text-xs font-medium text-gray-600 mb-1 block">
                        Cash received{" "}
                        <span className="text-gray-400">
                          (optional, for change)
                        </span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder={String(
                          splitRows.find((row) => row.method === "CASH")
                            ?.amount || "",
                        )}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Pending payment notice for BNPL methods */}
              {["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs">
                  <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-amber-700">
                    <strong>
                      {paymentMethod === "PAZY" ? "Pazy" : paymentMethod}
                    </strong>{" "}
                    is a deferred payment – sale will be created with{" "}
                    <strong>Payment Pending</strong> status until the provider
                    confirms.
                  </p>
                </div>
              )}

              {/* Cash received */}
              {paymentMethod === "CASH" && !isSplitTender && (
                <div className="space-y-3">
                  {/* Advance is decided on the customer step (it makes the sale a
                      job). A normal cash sale can't be switched to advance here
                      it must be paid in full. */}
                  {isAdvancePayment && (
                    <div className="w-full flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Advance payment (job)
                      </span>
                      <span>ON</span>
                    </div>
                  )}

                  {isAdvancePayment ? (
                    <>
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                          Advance Amount{" "}
                          <span className="text-gray-400">
                            (0 up to {formatCurrency(total)})
                          </span>
                        </label>
                        <input
                          data-testid="quick-pos-advance-amount"
                          type="number"
                          min="0"
                          step="0.01"
                          value={partialAmountInput}
                          onChange={(e) => setPartialAmountInput(e.target.value)}
                          placeholder="0.00"
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                          Balance Due Date <span className="text-red-500">*</span>
                        </label>
                        <input
                          data-testid="quick-pos-advance-due-date"
                          type="date"
                          value={advanceDueDate}
                          onChange={(e) => setAdvanceDueDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                        />
                      </div>
                      {isPartialPayment && (
                        <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          Credit / Due remaining:{" "}
                          <strong>{formatCurrency(remainingBalance)}</strong>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                        Cash Received{" "}
                        <span className="text-gray-400">
                          (leave blank for exact {formatCurrency(total)})
                        </span>
                      </label>
                      <input
                        data-testid="quick-pos-cash-received"
                        type="number"
                        min={total}
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder={total.toString()}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                      {cashReceived && parseFloat(cashReceived) >= total && (
                        <p className="text-xs text-green-600 mt-1 font-medium">
                          Change: {formatCurrency(change)}
                        </p>
                      )}
                      {cashReceived && parseFloat(cashReceived) < total && (
                        <p className="text-xs text-red-500 mt-1">
                          Insufficient – need{" "}
                          {formatCurrency(total - parseFloat(cashReceived))}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Amount being paid (non-cash methods – supports partial payments) */}
              {paymentMethod !== "CASH" &&
                !isSplitTender &&
                !["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) && (
                  <div>
                    <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                      Amount Being Paid{" "}
                      <span className="text-gray-400 font-normal">
                        (leave blank for full {formatCurrency(total)})
                      </span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={partialAmountInput}
                      onChange={(e) => setPartialAmountInput(e.target.value)}
                      placeholder={total.toFixed(2)}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                    />
                    {isPartialPayment && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        Credit / Due remaining:{" "}
                        <strong>{formatCurrency(remainingBalance)}</strong>
                      </div>
                    )}
                    {partialAmountInput && nonCashChange > 0.001 && (
                      <p className="text-xs text-green-600 mt-1.5 font-medium">
                        Change to return to customer:{" "}
                        <strong>{formatCurrency(nonCashChange)}</strong>
                      </p>
                    )}
                    {partialAmountInput &&
                      paidAmount >= total &&
                      nonCashChange < 0.001 && (
                        <p className="text-xs text-green-600 mt-1 font-medium">
                          Full amount covered ✓
                        </p>
                      )}
                  </div>
                )}

              {/* BNPL methods – optional upfront partial amount */}
              {["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) && (
                <div>
                  <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                    Upfront Amount Paid{" "}
                    <span className="text-gray-400 font-normal">
                      (optional – leave blank if fully deferred)
                    </span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={partialAmountInput}
                    onChange={(e) => setPartialAmountInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                  />
                  {isPartialPayment && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      Credit / Due remaining:{" "}
                      <strong>{formatCurrency(remainingBalance)}</strong>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-medium text-gray-600 mb-1.5 block">
                  Notes (optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Add a note…"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-none"
                />
              </div>
            </div>

            <div className="border-t border-gray-100 p-4 space-y-2">
              <button
                data-testid="quick-pos-complete-sale"
                onClick={() => void handleProcessSale()}
                disabled={
                  isProcessing ||
                  (isSplitTender && !splitOk) ||
                  (paymentMethod === "CASH" &&
                    !isAdvancePayment &&
                    !isSplitTender &&
                    cashReceived.trim() !== "" &&
                    (parseFloat(cashReceived) || 0) < total) ||
                  (paymentMethod === "CASH" &&
                    isAdvancePayment &&
                    // Advance may be 0 (fully deferred) up to the full total.
                    ((parseFloat(partialAmountInput) || 0) < 0 ||
                      (parseFloat(partialAmountInput) || 0) > total ||
                      !advanceDueDate)) ||
                  (isOrgAdmin && !selectedLocationId)
                }
                className="w-full py-3 rounded-xl bg-green-600 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-green-700 transition-colors"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Processing…
                  </>
                ) : paymentMethod === "CASH" && isAdvancePayment ? (
                  <>
                    <Clock className="w-4 h-4" /> Save Advance –{" "}
                    {formatCurrency(paidAmount)}
                  </>
                ) : courierEnabled ? (
                  <>
                    <Truck className="w-4 h-4" />{" "}
                    {paymentMethod === "COD"
                      ? "Create COD Shipment"
                      : "Create Shipment & Sale"}{" "}
                    – {formatCurrency(total)}
                  </>
                ) : ["KOKO", "MINTPAY", "PAZY"].includes(paymentMethod) &&
                  !partialAmountInput ? (
                  <>
                    <Clock className="w-4 h-4" /> Place Order –{" "}
                    {formatCurrency(total)}
                  </>
                ) : isSplitTender ? (
                  <>
                    <Split className="w-4 h-4" /> Complete Split –{" "}
                    {formatCurrency(total)}
                  </>
                ) : isPartialPayment ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> Record Credit / Due –{" "}
                    {formatCurrency(paidAmount)}
                  </>
                ) : editingSaleId ? (
                  <>
                    <Pencil className="w-4 h-4" /> Update Sale –{" "}
                    {formatCurrency(total)}
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" /> Complete Sale –{" "}
                    {formatCurrency(total)}
                  </>
                )}
              </button>
              <button
                onClick={goBack}
                disabled={isProcessing}
                className="w-full py-2 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-40"
              >
                ← Back
              </button>
            </div>
          </>
        )}

        {/* ── STEP: SUCCESS ── */}
        {step === "success" && saleResult && (
          <>
            <div className="flex-1 overflow-y-auto p-4">
              {/* Success banner */}
              {saleResult.paymentStatus === "PENDING" ? (
                <div className="flex flex-col items-center text-center py-5">
                  <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-3">
                    <Clock className="w-9 h-9 text-amber-600" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Order Created!
                  </h2>
                  <p className="text-sm text-amber-600 mt-1 font-medium">
                    Payment Pending
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Sale #{saleResult.saleNumber}
                  </p>
                </div>
              ) : saleResult.paymentStatus === "PARTIAL" ? (
                <div className="flex flex-col items-center text-center py-5">
                  <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mb-3">
                    <Clock className="w-9 h-9 text-orange-500" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Credit / Due recorded
                  </h2>
                  <p className="text-sm text-orange-600 mt-1 font-medium">
                    Credit / Due outstanding
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Sale #{saleResult.saleNumber}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center py-5">
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-3">
                    <CheckCircle className="w-9 h-9 text-green-600" />
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Sale Complete!
                  </h2>
                  <p
                    data-testid="quick-pos-sale-number"
                    className="text-sm text-gray-500 mt-1"
                  >
                    Sale #{saleResult.saleNumber}
                  </p>
                </div>
              )}

              {/* Summary */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-xs mb-4">
                <div className="flex justify-between text-gray-600">
                  <span>Items</span>
                  <span>
                    {cart.length > 0
                      ? cart.reduce((s, i) => s + i.quantity, 0)
                      : "–"}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-gray-900">
                  <span>
                    {saleResult.paymentStatus === "PENDING"
                      ? "Total Due"
                      : "Total"}
                  </span>
                  <span className="text-orange-800 text-sm">
                    {formatCurrency(total)}
                  </span>
                </div>
                {saleResult.paymentStatus === "PARTIAL" &&
                  Number(saleResult.remainingBalance || 0) > 0 && (
                    <>
                      <div className="flex justify-between text-orange-600">
                        <span>Amount Paid</span>
                        <span className="font-medium">
                          {formatCurrency(total - Number(saleResult.remainingBalance || 0))}
                        </span>
                      </div>
                      <div className="flex justify-between text-red-600 font-semibold">
                        <span>Credit / Due</span>
                        <span>
                          {formatCurrency(Number(saleResult.remainingBalance || 0))}
                        </span>
                      </div>
                    </>
                  )}
                {saleResult.paymentStatus === "PENDING" && (
                  <div className="flex items-start gap-1.5 pt-1 border-t border-amber-100">
                    <Clock className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-600">
                      {paymentMethod === "COD"
                        ? "Courier will collect payment on delivery."
                        : "Payment will be confirmed by the provider."}
                    </p>
                  </div>
                )}
                {saleResult.isCourier && (
                  <div className="flex justify-between text-indigo-600 pt-1 border-t border-gray-200">
                    <span>Delivery</span>
                    <span className="font-medium">Courier</span>
                  </div>
                )}
                {saleResult.shipmentNumber && (
                  <div className="flex justify-between text-indigo-600">
                    <span>Shipment</span>
                    <span className="font-medium">{saleResult.shipmentNumber}</span>
                  </div>
                )}
                {saleResult.paymentStatus === "PARTIAL" && advanceDueDate && (
                  <div className="flex justify-between text-orange-600">
                    <span>Due Date</span>
                    <span>{new Date(advanceDueDate).toLocaleDateString()}</span>
                  </div>
                )}
                {paymentMethod === "CASH" && change > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Change Given</span>
                    <span>{formatCurrency(change)}</span>
                  </div>
                )}
                {/* `x && x > 0` rendered a stray "0" under Total when x was 0. */}
                {Number(saleResult.nonCashChange || 0) > 0.001 && (
                    <div className="flex justify-between text-green-600 font-semibold">
                      <span>Change to Return</span>
                      <span>{formatCurrency(Number(saleResult.nonCashChange || 0))}</span>
                    </div>
                  )}
                {selectedCustomer && (
                  <div className="flex justify-between text-gray-600 pt-1 border-t border-gray-200">
                    <span>Customer</span>
                    <span className="font-medium">{selectedCustomer.name}</span>
                  </div>
                )}
                {!selectedCustomer && customerName && (
                  <div className="flex justify-between text-gray-600 pt-1 border-t border-gray-200">
                    <span>Customer</span>
                    <span className="font-medium">{customerName}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => handlePrint("thermal")}
                    className="flex-1 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-orange-700 transition-colors shadow-sm"
                    title="Print short thermal receipt"
                  >
                    <Printer className="w-4 h-4" /> Short (Thermal)
                  </button>
                  <button
                    onClick={() => handlePrint("a4")}
                    className="flex-1 py-2.5 rounded-xl bg-brand-orange text-primary-foreground text-sm font-semibold flex items-center justify-center gap-2 hover:bg-brand-orange-dark transition-colors shadow-sm"
                    title="Print long A4 invoice"
                  >
                    <Printer className="w-4 h-4" /> Long (A4)
                  </button>
                </div>
                <button
                  onClick={() =>
                    downloadInvoice(saleResult.saleId, { format: "a4" })
                  }
                  className="w-full py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
                >
                  <Download className="w-4 h-4" /> Download A4 Invoice
                </button>
                {/* Bill share link   hidden entirely unless the organization
                    turned the feature on in POS Settings. */}
                {posSettings.billShareEnabled && (
                  <button
                    onClick={() => setIsShareBillOpen(true)}
                    className="w-full py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
                  >
                    <Send className="w-4 h-4" /> Send Bill Link
                  </button>
                )}
                {!saleResult.isCourier && posSettings.saleCancelEnabled && (
                  <button
                    type="button"
                    disabled={cancellingSaleId === saleResult.saleId}
                    onClick={() =>
                      openCancelRecentSale({
                        id: saleResult.saleId,
                        saleNumber: saleResult.saleNumber,
                        totalAmount: 0,
                        paymentMethod: "",
                        createdAt: new Date().toISOString(),
                      })
                    }
                    className="w-full py-2.5 rounded-xl border border-red-200 text-sm font-medium text-red-600 flex items-center justify-center gap-2 hover:bg-red-50 transition-colors disabled:opacity-40"
                  >
                    {cancellingSaleId === saleResult.saleId ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Ban className="w-4 h-4" />
                    )}
                    Cancel this sale
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-gray-100 p-4">
              <button
                data-testid="quick-pos-new-sale"
                onClick={clearCart}
                className="w-full py-3 rounded-xl bg-brand-orange text-primary-foreground text-sm font-bold flex items-center justify-center gap-2 hover:bg-brand-orange-dark transition-colors"
              >
                <RotateCcw className="w-4 h-4" /> New Sale
              </button>
            </div>
          </>
        )}
      </div>

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        open={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={handleBarcodeScan}
        title="Scan to Add to Cart"
      />

      <BarcodeScannerModal
        open={showCourierTrackingScanner}
        onClose={() => setShowCourierTrackingScanner(false)}
        onScan={(value) => {
          applyCourierTrackingScan(value);
          setShowCourierTrackingScanner(false);
        }}
        title="Scan Courier Tracking Number"
      />

      {/* Barcode Product Select Modal – shown when multiple products share a barcode */}
      <BarcodeProductSelectModal
        open={showBarcodeSelect}
        onClose={() => {
          setShowBarcodeSelect(false);
          setBarcodeMatches([]);
        }}
        matches={barcodeMatches}
        onSelect={handleBarcodeProductSelect}
        scannedValue={lastScannedValue}
      />

      {/* Cash Drawer Opening Overlay */}
      <CashDrawerOpenOverlay
        visible={showCashDrawer}
        onDone={() => setShowCashDrawer(false)}
        printerConf={drawerPrinterConf}
      />

      <SelectFreeItemsModal
        open={!!freePickerOffer}
        onOpenChange={(open) => {
          if (!open) setFreePickerOffer(null);
        }}
        offerName={freePickerOffer?.name || "Free offer"}
        entitlement={freePickerEntitlement}
        rows={freePickerRows}
        stockStatus={freePickerStock === "error" ? "error" : freePickerStock ? "ready" : "loading"}
        onApply={applyFreePicker}
      />

      {showVariantFilter && (
        <VariantFilterModal
          groups={variantGroups}
          loading={loadingVariantGroups}
          value={variantFilters}
          onApply={(next) => {
            setVariantFilters(next);
            setShowVariantFilter(false);
          }}
          onClose={() => setShowVariantFilter(false)}
        />
      )}

      {showAddCustomerModal && (
        <AddCustomerModal
          isOpen
          onClose={() => setShowAddCustomerModal(false)}
          onSubmit={handleAddCustomerSubmit}
          initialPhone={
            /^[\d\s+()-]+$/.test(customerSearch.trim())
              ? customerSearch.trim()
              : undefined
          }
          initialName={
            /^[\d\s+()-]+$/.test(customerSearch.trim())
              ? undefined
              : customerSearch.trim()
          }
        />
      )}

      {/* Bill Share Modal */}
      {saleResult && (
        <ShareBillModal
          isOpen={isShareBillOpen}
          onClose={() => setIsShareBillOpen(false)}
          saleId={saleResult.saleId}
          saleNumber={saleResult.saleNumber}
          customerEmail={customerEmail}
          customerPhone={customerPhone}
        />
      )}

      {/* Print Options Modal */}
      {saleResult && (
        <PrintOptionsModal
          isOpen={isPrintOptionsOpen}
          onClose={() => setIsPrintOptionsOpen(false)}
          saleId={saleResult.saleId}
          defaultPrinterId={posSettings.defaultPrinterId}
          defaultFormat={posSettings.defaultFormat}
        />
      )}

      <PosReturnDrawer
        open={showPosReturn}
        locationId={posLocationId}
        userId={user?.id}
        onClose={() => setShowPosReturn(false)}
        onCompleted={() => {
          void loadProducts();
          void loadRecentSales();
        }}
      />

      {usedProductsLine && createPortal(<div className="relative z-[120]"><UsedProductsModal key={usedProductsLine.id}
        productId={usedProductsLine.productId} productName={usedProductsLine.name} quantity={usedProductsLine.quantity}
        required={usedProductsLine.requiresUsedProducts === true} value={usedProductsLine.usedProducts || []}
        locationId={user?.locationId || user?.branchId || selectedLocationId || ''}
        onClose={() => setUsedProductsLineId(null)} onSave={rows => {
          setCart(prev => prev.map(item => item.id === usedProductsLine.id ? { ...item, usedProducts: rows } : item));
          setUsedProductsLineId(null);
        }} /></div>, document.body)}
      <PosExchangeDrawer
        open={showPosExchange}
        locationId={posLocationId}
        userId={user?.id}
        replacementItems={cart.map((item) => ({
          productId: item.productId,
          usedProducts: (item.usedProducts || []).map(({ productId, quantityPerUnit }) => ({ productId, quantityPerUnit })),
          name: item.name,
          quantity: item.quantity,
          unitPrice: Number(item.price),
          costPrice: item.costPrice,
          discount: lineDiscountLkr(item),
          warrantyMonths: isWarrantyIssuingLine(item) ? item.warrantyMonths : 0,
          serialNumber: item.serialNumber?.trim() || undefined,
          reloadPhone: item.reloadPhone,
        }))}
        replacementTotal={total}
        customerId={selectedCustomer?.id}
        customerName={customerName || selectedCustomer?.name}
        customerPhone={customerPhone || selectedCustomer?.phone}
        onClose={() => setShowPosExchange(false)}
        onCompleted={() => {
          clearCart();
          void loadProducts();
          void loadRecentSales();
        }}
      />

      {showHoldNoteModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white border border-gray-200 p-5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Pause className="w-4 h-4 text-amber-600" />
                Hold cart
              </h2>
              <button
                type="button"
                disabled={holdingCart}
                onClick={() => setShowHoldNoteModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              Park this cart so you can ring another sale. Resume anytime from
              Parked (Shift+P). No stock or sale number is used until you pay.
            </p>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Note (customer name or phone)
            </label>
            <input
              autoFocus
              type="text"
              value={holdNoteDraft}
              onChange={(e) => setHoldNoteDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void confirmHoldCart();
                }
              }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Optional note"
              maxLength={160}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={holdingCart}
                onClick={() => setShowHoldNoteModal(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={holdingCart}
                onClick={() => void confirmHoldCart()}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {holdingCart ? "Holding…" : "Hold cart"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCartExpanded && cart.length > 0 && createPortal(
        <div
          className="fixed inset-0 z-[105] flex items-center justify-center bg-black/40 p-2 sm:p-4"
          onClick={() => setShowCartExpanded(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cart items"
            className="flex h-full w-full max-w-[1600px] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <ShoppingCart className="h-4 w-4 text-gray-500" />
                Cart items ({cart.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowCartExpanded(false)}
                className="text-gray-400 hover:text-gray-700"
                title="Close (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[...cart].reverse().map((item, displayIdx) => renderCartLine(item, displayIdx, true))}
              </ul>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-white px-4 py-3">
              <p className="text-sm text-gray-600">
                Subtotal{" "}
                <span className="font-bold text-gray-900">{formatCurrency(subtotal)}</span>
              </p>
              <button
                type="button"
                onClick={() => setShowCartExpanded(false)}
                className="rounded-md bg-brand-orange px-4 py-1.5 text-sm font-semibold text-primary-foreground"
              >
                Done
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {showHeldCarts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white border border-gray-200 p-5 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Pause className="w-4 h-4" />
                Parked carts
              </h2>
              <button
                type="button"
                onClick={() => setShowHeldCarts(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!posLocationId ? (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                Select a branch/location first to load parked carts.
              </p>
            ) : heldCarts.length === 0 ? (
              <p className="text-sm text-gray-500">No parked carts for this location.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {heldCarts.map((row) => (
                  <li key={row.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {row.note || "Held cart"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {row.itemCount} items · {formatCurrency(Number(row.totalAmount) || 0)}
                        {row.heldBy?.name ? ` · ${row.heldBy.name}` : ""}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleString()
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void resumeHeldCart(row.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md bg-brand-orange text-primary-foreground"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => void discardHeld(row.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md text-red-600 hover:bg-red-50"
                      >
                        Discard
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-gray-400 mt-3">
              Held carts are stored separately from sales. Stock is not reserved
              until you complete the sale.
            </p>
          </div>
        </div>
      )}

      {showAiListScan && (
        <AiListScanModal
          open={showAiListScan}
          onClose={() => setShowAiListScan(false)}
          mode="pos"
          onConfirmLines={() => {
            /* cart applied via sessionStorage + effect, or below onSendToPos */
          }}
          onSendToPos={() => {
            try {
              const raw = sessionStorage.getItem(AI_POS_PREFILL_KEY);
              if (!raw) return;
              const parsed = JSON.parse(raw) as { snapshot?: HeldCartSnapshot };
              if (parsed.snapshot?.cart?.length) {
                applyHeldSnapshot(parsed.snapshot);
                sessionStorage.removeItem(AI_POS_PREFILL_KEY);
                toast.success(`Loaded ${parsed.snapshot.cart.length} item(s) from AI scan`);
              }
            } catch {
              /* ignore */
            }
          }}
          onCreatePosQuote={async (_lines, snapshot) => {
            if (!posLocationId) {
              toast.error("Select a branch/location before saving a quote");
              return;
            }
            const note =
              window.prompt(
                "Quote note (customer name or phone)?",
                customerName || customerPhone || "",
              ) ?? "";
            setSavingQuote(true);
            try {
              const itemCount = snapshot.cart.reduce(
                (sum, item) => sum + Number((item as { quantity?: number }).quantity || 0),
                0,
              );
              const totalAmount = snapshot.cart.reduce((sum, item) => {
                const line = item as { price?: number; quantity?: number };
                return sum + Number(line.price || 0) * Number(line.quantity || 0);
              }, 0);
              const res = await createQuotation({
                locationId: posLocationId,
                note: note.trim() || undefined,
                cartJson: snapshot,
                itemCount,
                totalAmount,
                customerId: selectedCustomer?.id,
                customerName: customerName || selectedCustomer?.name,
                customerPhone: customerPhone || selectedCustomer?.phone,
              });
              const row = res?.data as PosQuotationRecord | undefined;
              if (!res?.success && !row) {
                throw new Error(res?.message || "Failed to save quote");
              }
              if (row?.id) setOpenQuoteId(row.id);
              applyHeldSnapshot(snapshot);
              toast.success(row?.quoteNumber ? `Quote ${row.quoteNumber} saved` : "Quote saved");
              await refreshQuotations();
            } catch (err: unknown) {
              toast.error(err instanceof Error ? err.message : "Could not save quote");
            } finally {
              setSavingQuote(false);
            }
          }}
        />
      )}

      {showQuotations && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white border border-gray-200 p-5 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Open quotations
              </h2>
              <button
                type="button"
                onClick={() => setShowQuotations(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {quotations.length === 0 ? (
              <p className="text-sm text-gray-500">No open quotes for this location.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {quotations.map((row) => (
                  <li key={row.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {row.quoteNumber}
                        {row.note ? ` · ${row.note}` : ""}
                      </p>
                      <p className="text-xs text-gray-500">
                        {row.itemCount} items · {formatCurrency(Number(row.totalAmount) || 0)}
                        {row.customerName ? ` · ${row.customerName}` : ""}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {row.expiresAt
                          ? `Expires ${new Date(row.expiresAt).toLocaleDateString()}`
                          : row.createdAt
                            ? new Date(row.createdAt).toLocaleString()
                            : ""}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void resumeQuote(row.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md bg-brand-orange text-primary-foreground"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => void voidQuote(row.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md text-red-600 hover:bg-red-50"
                      >
                        Void
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-gray-400 mt-3">
              Quotes do not reserve stock. Completing the sale converts the loaded quote.
            </p>
          </div>
        </div>
      )}

      {showRecentSales && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white border border-gray-200 p-5 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <History className="w-4 h-4" />
                Recent completed sales
              </h2>
              <button
                type="button"
                onClick={() => setShowRecentSales(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button type="button" onClick={openAllOrders} className="mb-3 text-sm font-semibold text-orange-700 hover:underline">See all orders</button>
            {recentSales.length === 0 ? (
              <p className="text-sm text-gray-500 py-6 text-center">
                No completed sales for this location yet.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentSales.map((sale) => (
                  <li
                    key={sale.id}
                    className="py-2.5 flex items-center gap-3 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 truncate">
                        {sale.saleNumber}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {sale.customerName || "Walk-in"}
                        {sale.paymentMethod ? ` · ${sale.paymentMethod}` : ""}
                        {sale.createdAt
                          ? ` · ${new Date(sale.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : ""}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-orange-800 shrink-0">
                      {formatCurrency(sale.totalAmount)}
                    </span>
                    <button
                      type="button"
                      disabled={loadingEditSaleId === sale.id}
                      onClick={() => void startEditRecentSale(sale)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 disabled:opacity-40"
                    >
                      {loadingEditSaleId === sale.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Pencil className="w-3 h-3" />
                      )}
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={reprintingSaleId === sale.id}
                      onClick={() => void reprintRecentSale(sale)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-40"
                    >
                      {reprintingSaleId === sale.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Printer className="w-3 h-3" />
                      )}
                      Reprint
                    </button>
                    {posSettings.saleCancelEnabled && (
                    <button
                      type="button"
                      disabled={cancellingSaleId === sale.id}
                      onClick={() => openCancelRecentSale(sale)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-40"
                    >
                      {cancellingSaleId === sale.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Ban className="w-3 h-3" />
                      )}
                      Cancel
                    </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <CancelSaleModal
        isOpen={cancelModalOpen}
        onClose={() => {
          setCancelModalOpen(false);
          setSaleToCancel(null);
        }}
        sale={
          saleToCancel
            ? ({
                id: saleToCancel.id,
                invoiceNumber: saleToCancel.saleNumber,
              } as Sale)
            : null
        }
        onConfirm={handleCancelSaleConfirm}
      />

      {showRegister && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-md rounded-xl bg-white border border-gray-200 p-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Banknote className="w-4 h-4" />
                Register
              </h2>
              <button
                type="button"
                onClick={() => setShowRegister(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {registerBusy && !dayBalance ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-orange-800" />
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span
                    className={`font-semibold ${
                      activeDrawerRecord ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {activeDrawerRecord ? "Open" : "Closed"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Opening cash</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(
                          dayBalance?.cashFlow.openingBalance ??
                            activeDrawerRecord?.openingBalance ??
                            0,
                        )
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Cash sales</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(dayBalance?.paymentBreakdown.cash ?? 0)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Card</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(dayBalance?.paymentBreakdown.card ?? 0)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Bank</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(
                          dayBalance?.paymentBreakdown.bankTransfer ?? 0,
                        )
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Cash refunds</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(dayBalance?.cashFlow.cashRefunds ?? 0)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Petty cash out</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(dayBalance?.cashFlow.pettyCashOut ?? 0)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between font-semibold pt-1 border-t border-gray-100">
                  <span>Expected cash</span>
                  <span>
                    {canViewCashBalance
                      ? formatCurrency(
                          dayBalance?.cashFlow.totalExpectedCash ??
                            activeDrawerRecord?.expectedClosingBalance ??
                            0,
                        )
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Today POS sales</span>
                  <span>
                    {dayBalance?.todaySales.totalPOSSalesCount ?? 0}
                    {canViewCashBalance
                      ? ` · ${formatCurrency(dayBalance?.todaySales.totalPOSRevenue ?? 0)}`
                      : ""}
                  </span>
                </div>
                {daySummary && canViewCashBalance && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-2.5 space-y-1 text-xs">
                    <div className="flex justify-between font-semibold text-emerald-900">
                      <span>Today profit</span>
                      <span>{formatCurrency(daySummary.netProfit)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-800">
                      <span>Revenue / cost</span>
                      <span>
                        {formatCurrency(daySummary.revenue)} / {formatCurrency(daySummary.cogs)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-800">
                      <span>Refunds / petty</span>
                      <span>
                        {formatCurrency(daySummary.refunds)} / {formatCurrency(daySummary.pettyExpenses)}
                      </span>
                    </div>
                  </div>
                )}
                <div className="rounded-lg border border-gray-100 p-2.5 space-y-2">
                  <p className="text-xs font-semibold text-gray-800 flex items-center gap-1">
                    <Wallet className="w-3.5 h-3.5" /> Petty cash out
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={pettyAmount}
                      onChange={(e) => setPettyAmount(e.target.value)}
                      placeholder="Amount"
                      className="flex-1 px-2 py-1.5 text-xs border border-gray-200 rounded-lg"
                    />
                    <select
                      value={pettyCategory}
                      onChange={(e) => setPettyCategory(e.target.value)}
                      className="px-2 py-1.5 text-xs border border-gray-200 rounded-lg bg-white"
                    >
                      <option value="TEA">Tea</option>
                      <option value="TRANSPORT">Transport</option>
                      <option value="PACKAGING">Packaging</option>
                      <option value="UTILITIES">Utilities</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <input
                    value={pettyNote}
                    onChange={(e) => setPettyNote(e.target.value)}
                    placeholder="Note (optional)"
                    className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg"
                  />
                  <label className="grid gap-1 text-xs">Paid using<select className="rounded-lg border border-gray-200 p-1.5" value={pettyMethod} onChange={(event) => setPettyMethod(event.target.value)}>
                    <option value="CASH">Cash drawer</option><option value="BANK_TRANSFER">Default bank transfer</option>{customBankMethods.map((method) => <option key={method.code} value={method.code}>{method.name}</option>)}
                  </select></label>
                  <button
                    type="button"
                    disabled={savingPetty}
                    onClick={() => void submitPettyExpense()}
                    className="w-full py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold disabled:opacity-40"
                  >
                    {savingPetty ? "Saving…" : "Record petty out"}
                  </button>
                  {posExpenses.length > 0 && (
                    <ul className="max-h-24 overflow-y-auto divide-y divide-gray-50">
                      {posExpenses.map((row) => (
                        <li key={row.id} className="py-1 flex justify-between gap-2 text-[11px]">
                          <span className="truncate">
                            {row.category} · {formatCurrency(Number(row.amount))}
                            {row.note ? ` · ${row.note}` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await voidExpense(row.id);
                              await openRegister();
                            }}
                            className="text-red-500 hover:underline shrink-0"
                          >
                            Void
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {activeDrawerRecord && (
                  <button
                    type="button"
                    onClick={() => {
                      setClosingCash(
                        String(
                          dayBalance?.cashFlow.totalExpectedCash ??
                            activeDrawerRecord.expectedClosingBalance ??
                            "",
                        ),
                      );
                      setShowCloseRegister(true);
                    }}
                    className="mt-3 w-full py-2.5 rounded-xl bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-900"
                  >
                    <Lock className="w-4 h-4" /> Close register
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showCloseRegister && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-gray-200 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-sm font-bold text-gray-900 mb-3">
              Counted cash
            </h2>
            <label className="text-xs font-medium text-gray-600 mb-1.5 block">
              Closing cash in drawer
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={closingCash}
              onChange={(e) => setClosingCash(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-3"
            />
            <div className="mb-3">
              <DenominationCounter
                enabled={useClosingDenominations}
                onEnabledChange={(enabled) => {
                  setUseClosingDenominations(enabled);
                  if (enabled) {
                    setClosingCash(String(sumDenominations(closingDenominations)));
                  }
                }}
                counts={closingDenominations}
                onCountsChange={(counts) => {
                  setClosingDenominations(counts);
                  setClosingCash(String(sumDenominations(counts)));
                }}
                label="Count closing cash by denomination (optional)"
              />
            </div>
            <label className="text-xs font-medium text-gray-600 mb-1.5 block">
              Notes (optional)
            </label>
            <textarea
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-3 resize-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCloseRegister(false)}
                className="flex-1 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={registerBusy}
                onClick={() => void submitCloseRegister()}
                className="flex-1 py-2 rounded-lg bg-slate-800 text-white text-sm font-semibold disabled:opacity-40"
              >
                {registerBusy ? "Closing…" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShortcutHelp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl bg-white border border-gray-200 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 sticky top-0 bg-white z-10 pb-2 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Keyboard className="w-4 h-4" />
                  Quick POS  full shortcut list
                </h2>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {QUICK_POS_SHORTCUT_SECTIONS.reduce((n, s) => n + s.rows.length, 0)}{" "}
                  shortcuts · scroll for payment &amp; filters
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutHelp(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-3">
              {QUICK_POS_SHORTCUT_SECTIONS.map((section) => (
                <div key={section.title} className="rounded-lg border border-gray-100 bg-gray-50/50 p-3">
                  <h3 className="text-[11px] font-bold uppercase tracking-wide text-orange-800 mb-2">
                    {section.title}
                  </h3>
                  <ul className="text-sm text-gray-700 space-y-1.5">
                    {section.rows.map((row) => (
                      <li
                        key={`${section.title}-${row.action}`}
                        className="flex justify-between gap-3 items-baseline"
                      >
                        <span className="min-w-0 leading-snug">{row.action}</span>
                        <kbd className="shrink-0 text-[11px] font-semibold bg-white border border-gray-200 px-1.5 py-0.5 rounded whitespace-nowrap">
                          {row.keys}
                        </kbd>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-4 border-t border-gray-100 pt-3">
              Enter alone is reserved for the barcode scanner. Use Shift+Enter or
              F9/F10 to advance checkout. Express cash/card only works for walk-in
              carts (not courier, advance, or mid-wizard).
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Fix missing Package import used in empty states
function Package(props: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

export default QuickPOSPage;
