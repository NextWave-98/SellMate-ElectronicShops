const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
function load(relative) {
  const file = path.join(root, relative);
  const source = fs.readFileSync(file, 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  const context = {
    exports,
    require: name => name === 'lucide-react'
      ? new Proxy({}, { get: (_, key) => key })
      : name.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(file), name)) + '.ts') : require(name),
  };
  vm.runInNewContext(compiled, context, { filename: file });
  return exports;
}

const { industryAllowsFeature } = load('src/utils/industryFeatures.ts');
for (const industry of ['GENERAL', 'ELECTRONICS', 'CLOTHING', 'VEHICLE_RENTAL', 'GARAGE', 'CAR_WASH']) {
  assert.equal(industryAllowsFeature(industry, 'retail'), true, `${industry}: POS and sales must remain`);
  assert.equal(industryAllowsFeature(industry, 'inventory'), true, `${industry}: stock and purchasing must remain`);
  assert.equal(industryAllowsFeature(industry, 'tradein'), false, `${industry}: buyback must be excluded`);
  assert.equal(industryAllowsFeature(industry, 'accounting'), true, `${industry}: accounting must remain`);
}
assert.equal(industryAllowsFeature('VEHICLE_RENTAL', 'rental'), true);
assert.equal(industryAllowsFeature('GARAGE', 'garage'), true);
assert.equal(industryAllowsFeature('GARAGE', 'jobsheets'), true);
assert.equal(industryAllowsFeature('GARAGE', 'inventory'), true);
assert.equal(industryAllowsFeature('VEHICLE_RENTAL', 'retail'), true);

const nav = load('src/config/serviceNavigation.ts');
const branchNav = load('src/config/branchServiceNavigation.ts').branchServiceMenu('TEST');
const permissions = load('src/config/permissions.config.ts');
const forbidden = /courier|woocommerce|trade-ins|website-orders/;
for (const [menu, catalog] of [[nav.adminServiceMenu, permissions.SUPERADMIN_SIDEBAR_PERMISSIONS], [branchNav, permissions.BRANCH_SIDEBAR_PERMISSIONS]]) {
  assert.equal(new Set(menu.map(item => item.id)).size, menu.length, 'Duplicate menu IDs');
  for (const item of menu) {
    assert.ok(!forbidden.test(item.path), `Unexpected retail link: ${item.path}`);
    assert.ok(catalog.some(config => config.id === item.id), `Missing permission config: ${item.id}`);
  }
}

function routes(file) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const paths = new Set();
  function walk(node, base = '') {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node;
      if (opening.tagName.getText(source) === 'Route') {
        const attr = opening.attributes.properties.find(attr => attr.name?.getText(source) === 'path');
        const value = attr?.initializer && ts.isStringLiteral(attr.initializer) ? attr.initializer.text : '';
        base = value.startsWith('/') ? value : [base, value].filter(Boolean).join('/');
        paths.add(base);
      }
    }
    ts.forEachChild(node, child => walk(child, base));
  }
  walk(source);
  return paths;
}
const main = routes('src/routes/Router.tsx');
const service = new Set([...routes('src/routes/serviceRoutes.tsx'), ...routes('src/routes/businessRoutes.tsx')]);
for (const prefix of ['/superadmin', '/:branchCode']) {
  for (const route of service) if (route) main.add(`${prefix}/${route}`);
}
for (const item of [...nav.adminServiceMenu, ...branchNav]) {
  const target = item.path.replace('/TEST/', '/:branchCode/');
  assert.ok(main.has(target), `Navigation points to a missing route: ${target}`);
}
assert.ok(![...main].some(route => forbidden.test(route)), 'Retail deep links remain');
assert.ok(main.has('/superadmin/leave'));
assert.ok(main.has('/:branchCode/leave'));
assert.ok(main.has('/:branchCode/team-leave'));
for (const route of ['setup', 'mapping', 'periods', 'bank-recon']) {
  assert.ok(main.has(`/superadmin/accounting/${route}`));
  assert.ok(main.has(`/:branchCode/accounting/${route}`));
}
for (const prefix of ['/superadmin', '/:branchCode']) {
  for (const route of ['quick-pos', 'cash-drawer', 'purchase-orders', 'suppliers/management', 'suppliers/creditors', 'debtors', 'expenses', 'returns', 'installments']) assert.ok(main.has(prefix + '/' + route), 'Missing business tool: ' + prefix + '/' + route);
}
assert.ok(main.has('/:branchCode/pos'));
assert.ok(main.has('/:branchCode/goods-receipts'));
assert.ok(main.has('/:branchCode/transfers'));
for (const prefix of ['/superadmin', '/:branchCode']) {
  const menu = prefix === '/superadmin' ? nav.adminServiceMenu : branchNav;
  for (const id of ['quick-pos', 'purchase-orders', 'suppliers', 'products', 'inventory'].filter(id => prefix === '/superadmin' ? id !== 'products' : id !== 'inventory')) {
    assert.ok(menu.some(item => item.id === id), 'Missing rental business menu: ' + id);
  }
}
assert.ok(main.has('/superadmin/pos/settings'));
console.log('Service scope verified: industry rules, permissions, menu targets, HR/accounting routes and excluded integration deep-link removal.');

const integrations = load('src/config/integrations.ts').SERVICE_INTEGRATIONS;
assert.equal(integrations.courier, false);
assert.equal(integrations.woocommerce, false);
