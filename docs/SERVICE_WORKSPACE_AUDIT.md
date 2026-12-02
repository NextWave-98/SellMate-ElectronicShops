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
```
