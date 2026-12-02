# Shop POS blueprint

Use this as a feature contract, not a source-code archive. Rebuild with the destination project's supported stack and security conventions.

## Data model

The reference app uses `products`, not an `items` inventory table, and its Ledger is a screen rather than proof of a `ledger_entries` table. Inspect destination migrations before selecting names.

| Entity | Core fields and relationships |
| --- | --- |
| shops | name, address, phone, owner, status; add configurable currency, locale, timezone and branding as needed |
| shop_members | user, shop, protected role; invitation acceptance must verify the recipient |
| user_roles | protected privileges; never accept roles from user-editable profile metadata |
| customers / suppliers | shop, name, phone, WhatsApp number, address |
| products | shop, name, current stock, average cost, selling price |
| receipts | shop, transaction type, customer or supplier, date/time, total, paid, due, due date, note |
| receipt_items | receipt, product reference where supported, item-name snapshot, quantity, price, line total, stable line order |
| payments | shop, receipt, customer or supplier, amount, received/paid direction, method, note, timestamp |
| accounts / day-book entries | shop-scoped cash and account movements; match destination accounting requirements |

Use database decimals or integer minor units for money. Derive receipt totals server-side from validated lines; do not trust client totals, shop IDs, balances or roles. Scope child rows through their parent receipt, including reads of receipt items. Store payment methods at checkout as well as subsequent due payments.

## Screens and daily workflows

- **Dashboard:** daily sales/purchases, due balances, stock summary and permitted quick actions.
- **Sales:** searchable customer selector; editable name, quantity, price and total rows; payment and due date; save and printable/shareable receipt.
- **Purchases:** supplier selector, editable purchase lines, paid/due fields and stock inward.
- **Customer and supplier lists/details:** search, contacts, bills, balance, due payment and payment histories.
- **Inventory:** stock, selling price, average cost, search and explicit stock adjustments with reasons.
- **Receipts:** inspect, print/export and permitted edit/delete operations.
- **Day Book, Ledger, Reports:** dated cash movements, account history and reconciled summaries without double-counting payments.
- **Settings:** shop identity and owner-controlled access. Navigation visibility is not authorization.

### Returning-customer orders

1. On every customer change, invalidate any earlier last-order request and clear the previous customer's draft/payment state.
2. Fetch only the new customer's latest sales receipt in the current shop, ordered by creation timestamp with a stable tie-breaker.
3. Copy its lines into a **new editable draft**, preserving order, names, quantities and prices. Never edit the historical receipt or copy old payments into the new sale.
4. Switching A to B replaces A's lines, even if edited. No previous order, an empty receipt, or clearing the customer resets to one blank row.
5. Ignore stale responses if selection changes quickly. On failure keep the new draft blank, show an error and allow retry/manual entry; do not display the previous customer's items.
6. Save only on the user's explicit action, revalidating current stock and totals.

Show selected-contact totals, paid/due balances and recent transactions **directly below** the customer/supplier selector. Query by contact and shop, not contact name.

### Payment history and sharing

- Customer columns: date, payment received method, notes, amount.
- Supplier columns: date, payment paid method, notes, amount.
- Show a payment total, per-payment PDF download/share controls and a full statement PDF.
- Label customer documents Payment Receipt and supplier documents Payment Voucher; distinguish these from itemized sale/purchase invoices.
- Include configured shop details, contact, stable reference number, date, method, note, amount and clearly labelled balance. A balance calculated today must say current balance, not balance at the historical payment date.
- Record initial and subsequent payments once. The reference app inferred initial payment as receipt paid minus later payments and labelled it Cash; this is a legacy limitation, not a rule to reproduce. For imports with unknown methods, label Unknown instead of fabricating Cash.
- Use `navigator.canShare({ files })` / native file sharing where supported. The user chooses WhatsApp. On unsupported devices, download the PDF and open WhatsApp with text, clearly indicating that the user must attach the file manually. A `wa.me` URL cannot attach a PDF.
- Use the new shop's country calling code; do not preserve a hardcoded country prefix. Treat share cancellation as cancellation, not failure or delivery success.

## Receipt/stock consistency

Keep mutations behind one authenticated service boundary. The source uses a bearer-verified receipt-management route for create/update/delete/pay-due/rename/delete-item; for a new TanStack Start app prefer authenticated internal server functions under current platform guidance. Public HTTP routes must independently verify the caller.

- Sales reduce stock; purchases increase it. Aggregate duplicate product lines before validating available stock.
- Purchase average cost: `(old quantity × old cost + incoming quantity × purchase price) / new quantity`, with explicit zero-quantity handling.
- Editing reverses the old inventory effect and applies the new effect; deleting reverses the stored effect once.
- Subsequent payment increases paid and reduces due without moving stock. Reject negative, non-finite and excessive payments server-side.
- Validate product/contact/receipt ownership before privileged writes. Use transactions and appropriate locking or atomic updates for related receipt, stock and payment changes; sequential requests with partial rollback are not fully atomic.
- Use idempotency protection for repeated save/payment submissions. Reload authoritative balances after mutations.

## Acceptance checks

Use isolated test users and test records, not copied production data. Verify through the signed-in UI and read back persisted results.

1. Create a purchase of 10 units at 20 each: total 200 and stock +10. Sell 2 at 30: total 60 and stock 8.
2. Pay 20 at sale time, then 10 later: paid 30 and due 30; payment history contains each payment once.
3. Switch between two customers with different prior orders; verify editable replacement, blank/no-history/cleared states and rapid A/B selection.
4. Complete a supplier payment and verify method, note, amount and PDF voucher.
5. Download a customer payment receipt and statement; open the PDFs and compare totals and branding with the UI. Exercise desktop sharing fallback and report native sharing unverified if no supported device is available.
6. Edit/delete a test receipt and verify stock reversal. Attempt excess payment, insufficient stock and repeated submission.
7. Verify staff cannot perform owner-only mutations and cross-shop reads/writes are denied even when IDs are known.
8. Inspect desktop/mobile pages for overflowing tables, selector history placement, nonblank content and readable receipt controls. Run focused behavior tests; do not use snapshot or copy-only tests as proof of business rules.