const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const cache = new Map();
function load(relative) {
  const file = path.join(root, relative);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(compiled, {
    exports,
    require: spec => spec.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(file), spec)) + '.ts') : require(spec),
  }, { filename: file });
  return exports;
}

const refund = load('src/utils/saleRefundValue.ts');
// Discounted, taxed invoice: allocation must equal billed merchandise, excluding delivery.
const lines = [{ id: 'b', productId: 'same', quantity: 3, subtotal: 100 }, { id: 'a', productId: 'same', quantity: 2, subtotal: 100 }, { id: 'free', quantity: 1, subtotal: 50, isFreeItem: true }];
const billed = refund.billedLineValues({ totalAmount: '199.99', courierCharge: '10' }, lines);
assert.equal(Math.round(billed.reduce((a, b) => a + b, 0) * 100), 18999);
assert.equal(billed[2], 0, 'A promotional item must not receive a refundable value');
const reversed = refund.billedLineValues({ totalAmount: '199.99', courierCharge: '10' }, [...lines].reverse());
assert.equal(billed[0], reversed[2], 'API join ordering must not change a line refund value');
const partials = [0, 1, 2].map(already => refund.returnedLineValue(billed[0], 3, 1, already));
assert.equal(Math.round(partials.reduce((a, b) => a + b, 0) * 100), Math.round(billed[0] * 100), 'Successive partial refunds must exhaust exactly the billed cents');
const returned = refund.returnedSaleQuantities(lines, [{ refundItems: [{ saleItemId: 'a', productId: 'same', quantity: 1 }, { productId: 'same', quantity: 2 }] }]);
assert.equal(returned.get('a'), 1);
assert.equal(returned.get('b'), 2, 'Legacy product-only refunds must not consume the exact-line return twice');

const barcode = load('src/utils/barcodeKeyboard.ts');
for (const event of [{ key: 'Process', isComposing: false, keyCode: 0 }, { key: 'ක', isComposing: false, keyCode: 0 }, { key: 'a', isComposing: true, keyCode: 0 }, { key: 'a', isComposing: false, keyCode: 229 }]) assert.equal(barcode.isComposingOrUnicodeKey(event), true);
assert.equal(barcode.isComposingOrUnicodeKey({ key: '1', isComposing: false, keyCode: 49 }), false);
assert.equal(load('src/utils/nameSearch.ts').matchesNameSearch('Blue Cordless Drill', 'drill blue'), true);
assert.equal(load('src/utils/nameSearch.ts').matchesNameSearch('Blue Cordless Drill', 'red drill'), false);

const { calculateDocumentTax } = load('src/utils/taxPolicy.ts');
assert.equal(calculateDocumentTax(120, 20, 'INCLUSIVE', 20).total, 100);
assert.equal(calculateDocumentTax(120, 20, 'EXCLUSIVE', 20).total, 120);
assert.throws(() => calculateDocumentTax(100, 101, 'NONE', 0));
const money = load('src/utils/currency.ts');
assert.equal(money.formatCurrency('1234.5'), 'LKR 1,234.50');
assert.equal(money.formatCurrency(1500000), 'LKR 1,500,000.00', 'Financial values must remain exact instead of abbreviated millions');

const { formatDate, todayColombo } = load('src/utils/dateUtils.ts');
assert.ok(formatDate('2026-12-02').includes('2026'));
assert.match(todayColombo(), /^\d{4}-\d{2}-\d{2}$/);
assert.ok(!fs.readFileSync(path.join(root, 'src/pages/branch/POSPage.tsx'), 'utf8').includes('costPrice: Number(item.price * 0.7)'), 'POS must not invent cost from selling price');

// Staff policies must fail closed before the organization profile arrives,
// even when the user has the underlying stock permission.
function policyHook(file, permissions, businessData) {
  const exports = {};
  const compiled = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(compiled, {
    exports,
    require: spec => spec === 'react' ? { useEffect() {} }
      : spec === './usePermissions' ? { usePermissions: () => permissions }
        : { default: () => ({ businessData, loadBusinessProfile() {} }) },
  });
  return exports;
}
const staff = { isSuperAdmin: false, isAdmin: false, isManager: false };
assert.equal(policyHook('src/hooks/useCanAddStock.ts', staff, undefined).useCanAddStock(true), false);
assert.equal(policyHook('src/hooks/useCanAddStock.ts', staff, { posStaffAddStockDisabled: true }).useCanAddStock(true), false);
assert.equal(policyHook('src/hooks/useCanAddStock.ts', staff, { posStaffAddStockDisabled: false }).useCanAddStock(false), false);
assert.equal(policyHook('src/hooks/useCanAddStock.ts', staff, { posStaffAddStockDisabled: false }).useCanAddStock(true), true);
assert.equal(policyHook('src/hooks/useCanViewCashDrawerBalance.ts', staff, undefined).useCanViewCashDrawerBalance(), false);
assert.equal(policyHook('src/hooks/useCanViewCashDrawerBalance.ts', staff, { posStaffCashDrawerBalanceHidden: true }).useCanViewCashDrawerBalance(), false);
assert.equal(policyHook('src/hooks/useCanViewProductCost.ts', staff, { posStaffCostHidden: true }).useCanViewProductCost(), false);
assert.equal(policyHook('src/hooks/useCanViewCashDrawerBalance.ts', { ...staff, isManager: true }, { posStaffCashDrawerBalanceHidden: true }).useCanViewCashDrawerBalance(), true);
console.log('SellMate regressions passed: refund cents, duplicate-line returns, barcode IME handling, search, tax and exact money.');
