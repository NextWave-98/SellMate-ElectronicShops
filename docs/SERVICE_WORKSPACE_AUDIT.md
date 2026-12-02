# Rental, Garage & Service Center workspace

Target: `SellMate-ElectronicShops`. Reference: `GadgetChain-Manager`.

## Product scope

| Area | Result |
| --- | --- |
| Rental | Connected existing dashboard, fleet, vehicle create/edit, equipment, bookings, maintenance, fuel, claims, pricing and driver-license screens in both admin and branch portals. |
| Garage / service center | Connected customer vehicles, estimates and reminders; retained service job sheets, technicians and parts. |
| Car wash / detailing | Connected queue, services, memberships and performance screens. |
| Scheduling | Connected appointments and towing; retained customer follow-ups. |
| Accounting | Ported current accounts, journals, Quick Entry, payment setup, transaction mapping, reports, periods, bank reconciliation and supporting API/types. Adapted setup and mapping to service/stock sources. |
| People | Retained staff and roles; ported current payroll, paysheet PDF and attendance updates. Existing leave screens match the reference and now have admin/self-service/team routes and navigation. |
| Styling | Kept the blue palette; applied reference Manrope body and Plus Jakarta Sans heading fonts. Replaced retail landing/dashboard/login messaging. |
| Shared business tools | POS / Quick POS, cash drawer, sales/orders, pending orders, pre-orders, returns/exchanges, installments, discounts, offers and reports are retained. Suppliers, purchase orders, GRN, stock, serials, labels, usage, transfers, customer/supplier balances and expenses support every service industry. |
| Integration exclusions | Courier, WooCommerce, website-order integrations and electronics buyback remain excluded. Their deep links go to unauthorized. POS checkout skips courier delivery and hides COD. Orders use the POS source; no shipment filters or courier-setting requests. |

## Access and compatibility

- Menu permissions match route module gates. Service routes remain behind authentication, industry restrictions and module permissions.
- `GENERAL` exposes the supported service verticals; specialized rental/garage/car-wash organizations see the appropriate operations. Shared inventory and POS tools are available in all industries. Electronics trade-in remains disabled.
- Rental, garage and car-wash businesses all have inventory, suppliers and POS subject to their normal permissions. Explicit organization supplier/warranty switches still apply.
- Existing `ELECTRONICS` / `CLOTHING` enum values remain readable for older tenants. The business-type selector offers only general service, rental, garage/service center and car wash. Existing tenants should select the appropriate supported industry; this change does not rewrite tenant data.
- The shared backend and reference frontend were not modified. Shared backend courier/commerce APIs and existing records remain available to the other SellMate product.
- Legacy integration implementation files with shared dependencies remain in the repository, but excluded integrations are no longer registered as application routes. This is frontend product separation, not a database purge.

## Accounting audit finding

The shared backend exposes current service/stock accounting APIs but does not currently map rental booking receipts, deposit movements, car-wash receipts or towing receipts automatically into general-ledger source transactions. Their operational payment records are separate from ledger posting.

Use reviewed Quick Entry/manual journals for those movements until backend posting integration is implemented. Keep refundable deposits as liabilities and avoid duplicate entries. Do not assume that a booking receipt appears automatically in ledger profit and loss. Existing financial history is preserved; report totals are not altered by hiding old retail records.

## Verification

- Production Vite build passed after migration.
- `npm run verify:service` checks industry rules, menu permission entries, navigation targets, both portals' HR/accounting routes and removal of excluded integration deep links.
- Local headless Edge checks used mocked API responses, not a live customer account: landing/login, admin dashboard, rental fleet, garage vehicles, accounting setup and updated payroll rendered without runtime errors. Rental-only navigation hides the dedicated garage vertical but retains stock, inventory, purchasing and POS. Legacy courier deep links were rejected. Desktop and mobile landing layout were checked; no horizontal mobile overflow. Computed body font was Manrope.
- Browser screenshots are in `output/service-home.png` and `output/service-dashboard.png`.
- Full repository TypeScript checking has pre-existing errors in legacy modules: 586 diagnostics before this work and 544 after it. The remaining diagnostics match existing legacy failures (including a reordered payment-method union in one message). Build success does not imply the whole repository passes strict type checking.
- No production data migration or live booking/payment/payroll mutation was performed.

## Shared business tools verification (scope correction)

Local mocked rental-account browser checks passed for supplier management, purchase orders (orders tab selected), product management, inventory monitor and Quick POS. Orders enforce the POS source. Courier/WooCommerce menu items and routes remain excluded, with zero integration API calls during these checks and no runtime errors. Screenshot: `output/rental-business-tools.png`.

## Local commands

```sh
npm run dev
npm run build
npm run verify:service
npm run verify:sellmate-fixes
```

## SellMate frontend fixes synchronized — 2026-12-02

Compared this workspace with the local `GadgetChain-Manager` frontend at commit `5d69085`. The comparison found 475 differing/reference-only source files, including branding, global product features and excluded integrations. Selected applicable business-tool fixes and their dependency contracts; this is not a wholesale replacement of the service application.

| Area | Applied fixes |
| --- | --- |
| Refunds and exchanges | Use billed line values after discount/tax, preserve exact cents across partial returns, match duplicate products by sale-item ID, and reconcile older product-only refund records. |
| POS and checkout | Remove invented `selling price × 0.7` cost from classic POS, use server-backed totals/tax/payment contracts, update accounting payment methods, used-stock requirements for services, scan/quantity controls and customer-prefill support. |
| Barcode and search | Ignore IME composition/Unicode typing as barcode input; normalize multi-word product-name search. |
| Stock and variants | Updated variant creation/batch handling, stock validation, adjustment/deletion confirmation and bulk actions. Branch catalog now includes products with no stock row at quantity zero. |
| Staff controls | Added organization switches for hidden catalog cost, hidden drawer balances and disabled staff stock adjustments, with conservative defaults while the profile loads. Purchase-order cost access follows its own purchase-order permissions. |
| Cash drawer and printing | Updated opening/closing denomination records and notes, date-range history, receipt printing, drawer opening integration and browser/customer-display support. |
| Purchasing and suppliers | Updated purchase-order/GRN/payment/return API contracts, receiving flows, CSV import, voucher handling, supplier statements and debtor balances. Preserved the purchase-orders route's initial Orders tab. |
| Branch scope | Updated token/session alignment on branch navigation, stale-route handling and retry cleanup to avoid a stuck spinner or reverting to an old branch. |
| Communication and staff | Removed duplicated `/api` from communication-credential URLs; updated credential forms. Added technician flags and technician-only job assignment without replacing the garage customer-vehicle flow. |
| Formatting | Current string/decimal money formatting displays full financial values; phone validation uses the current parsing library. Date-only formatting and tenant regional boundaries prevent browser timezone or prior-tenant settings from changing displayed values. Sri Lankan defaults remain LKR / Asia/Colombo. |

The rental/service routes, blue theme, generated logo and animated login remain intact. Suppliers, inventory and POS remain available to rental businesses. Courier and WooCommerce remain excluded from menus, checkout, order filters and API requests. Pending cancellation review is now reachable from the shared business menus instead of leaving approval requests without a review screen.

Validation:

- Production Vite build passed.
- `verify:service` passed for menus, permissions, routes and excluded integrations.
- `verify:sellmate-fixes` passed for refund allocations, partial-refund cents, duplicate sale lines, IME scanning, multi-word search, tax/amount validation, exact currency and staff privacy/stock policies.
- Local mocked-browser checks exercised rental dashboard, purchasing, stock, inventory, Quick POS product selection → customer → payment, order filters/invoice actions, staff POS settings and cash drawers. Staff balance masking and stock restrictions passed; excluded integration API calls and runtime errors were zero.
- Full TypeScript diagnostics decreased from **544 before synchronization to 396 afterward**, with no new diagnostic messages. Legacy errors remain; the full type check does not yet pass.
- Screenshots: `output/sellmate-sync-quick-pos.png`, `output/sellmate-sync-checkout.png`. File comparison and synchronization manifests are in `output/`.
- No real sale, refund, stock adjustment, payroll run or production data migration was submitted. Physical printers/drawers, live gateway refunds, concurrent branch changes and real tenant datasets still require environment-specific testing.
- The earlier accounting limitation still applies: rental/car-wash/towing operational payments are not automatically posted to the general ledger by this frontend synchronization.

## Operations dashboard — 2026-12-02

Replaced the navigation-only dashboard with an industry-specific operations view. Rental businesses see fleet availability, active bookings, utilization, maintenance alerts and recent bookings. Service centers see estimates, workshop status, service reminders and inventory alerts. Car washes see waiting/in-progress/ready vehicles, daily activity, memberships and recent jobs. Mixed businesses can see all applicable modules, with upcoming appointments and permitted business shortcuts alongside them.

- Each summary and recent-record request requires the corresponding exact read permission and an allowed industry. Create/update/delete permissions alone do not fetch private summaries. Links and shortcuts also respect role permissions and organization feature switches. Suppliers, POS, purchasing, inventory and HR remain available when permitted.
- Financial metrics additionally require accounting.read, reports.view or sales.read. Rental collections, approved estimate values and wash receipts retain separate labels/time windows; they are not combined into invented revenue/profit totals.
- Job-sheet and inventory requests use the current location on branch routes. Existing rental, garage, wash, appointment and towing statistics APIs return organization-wide values; the dashboard explicitly labels that scope. Job sheets are omitted for industries rejected by their existing backend.
- Loading, missing values, empty records and failed requests have distinct states. Refresh retries failed resources and advances the upcoming appointment window. Tenant, branch and permission changes clear prior summaries and ignore late responses from the previous scope.
- Low-stock attention links now apply their status filter in the stock dashboard. Blue styling includes responsive KPI cards, queue indicators and a mobile layout.

Validation: `verify:dashboard`, `verify:service`, `verify:sellmate-fixes`, targeted dashboard ESLint and the production build passed. Mocked Edge browser checks covered mixed/rental/garage/wash businesses, branch query parameters, create-only roles, hidden finance/suppliers, live permission revocation, error recovery after refresh and mobile overflow; no runtime errors occurred. Full TypeScript diagnostics remain at the existing 396, with no new diagnostic messages. Live tenant data and server-side access enforcement were not changed by this frontend work.

Preview artifacts: `output/dashboard-rental.png`, `output/dashboard-rental-mobile.png`, `output/dashboard-service-center.png`, `output/dashboard-carwash.png` and `output/dashboard-all-services.png`.
