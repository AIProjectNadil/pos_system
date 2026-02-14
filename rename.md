# POS System for My Shop — Requirements (MVP)

**Document Version:** 1.0  
**Date:** 2026-02-09  
**Owner:** Shop Owner (You)

---

## 1) Goal

Build a simple POS (Point of Sale) system for a single shop to:

- Add / update / delete products
- Track stock (inventory) correctly
- Manage dealers/suppliers (where you buy items)
- Record purchases from dealers (increase stock)
- Make sales at the counter (decrease stock)
- View full details of products, stock history, and transactions

---

## 2) Users & Roles

### Roles
- **Owner/Admin**
  - Full access (products, inventory, purchases, sales, reports, settings, user management)
- **Cashier (optional)**
  - Create sales, view product stock, print receipts, limited access to edits
- **Stock Manager (optional)**
  - Handle purchases, stock adjustments, inventory checks

---

## 3) Core Features (MVP)

### 3.1 Product Management (CRUD)
**Must have**
- Create product
- Edit product
- Delete product (soft delete recommended)
- View product details

**Product fields**
- Product ID (auto)
- Barcode (optional but recommended)
- Name
- Category (optional)
- Brand (optional)
- Unit type (pcs/kg/litre/etc.)
- Cost price (buy price)
- Selling price
- Current stock quantity
- Low-stock alert level (e.g., 5)
- Expiry date (optional)
- Image (optional)
- Status: Active / Inactive

**Rules**
- Product name required
- Selling price must be ≥ 0
- Stock cannot go below 0 (prevent overselling)

---

### 3.2 Dealer / Supplier Management (CRUD)
**Must have**
- Add dealer
- Update dealer
- Delete dealer (soft delete recommended)
- View dealer details and purchase history

**Dealer fields**
- Dealer ID (auto)
- Dealer name
- Phone
- Address
- Email (optional)
- Notes (optional)

---

### 3.3 Stock / Inventory Management
**Must have**
- Real-time stock value per product (based on transactions)
- Manual stock adjustment (with reason)
- Stock movement history (audit log)

**Stock movement types**
- Purchase (from dealer) → increases stock
- Sale → decreases stock
- Adjustment + / Adjustment - → increases/decreases stock
- Return (optional) → increases stock (customer return) or decreases stock (return to dealer)

**Minimum rules**
- Every stock change must create a **Stock Movement** record
- Overselling is not allowed:
  - If stock = 0 → product cannot be sold
  - If requested qty > stock → show warning and block checkout

---

### 3.4 Purchases (Buying items from dealers)
**Must have**
- Create a purchase order/invoice from a dealer
- Add multiple items (products + qty + cost)
- Confirm purchase to update stock
- View purchase details

**Purchase fields**
- Purchase ID (auto)
- Dealer ID (required)
- Purchase date/time
- Invoice number (optional)
- Items: product, qty, cost price, subtotal
- Total cost
- Payment status: Paid / Unpaid / Partial (optional MVP)
- Notes

**Rule**
- When purchase is confirmed → stock increases for each item.

---

### 3.5 Sales (POS Checkout)
**Must have**
- Search products (by name/barcode)
- Add items to cart, set quantity
- Show subtotal, discount (optional MVP), tax (optional), total
- Choose payment method: Cash / Card / QR / Mixed (optional)
- Confirm sale
- Reduce stock after sale
- Generate receipt number
- Print / share receipt (optional but recommended)

**Sale fields**
- Sale ID (auto)
- Receipt number (unique)
- Date/time
- Cashier/user
- Items: product, qty, selling price, subtotal
- Total amount
- Payment method
- Customer info (optional)
- Notes

**Rules**
- Sale confirmation must validate stock for each item
- Sale must create stock movements (type = Sale)

---

## 4) Views / Screens (Recommended UI)

### 4.1 Dashboard
- Today sales total
- Today profit estimate (optional)
- Low stock items
- Quick actions: New Sale, Add Product, New Purchase

### 4.2 Products
- Product list with: Name, Price, Stock, Status
- Filters: category, low stock, active
- Product details page:
  - Full info + stock movement history + last purchase/sale

### 4.3 Dealers
- Dealer list
- Dealer details page: contact + purchase history

### 4.4 Purchases
- Purchase list
- Create purchase (select dealer → add items → confirm)

### 4.5 Sales (POS Screen)
- Search box / barcode input
- Cart panel
- Total + payment section
- Confirm & print receipt

### 4.6 Inventory
- Stock adjustments
- Stock report (current stock list)
- Stock history / audit logs

### 4.7 Reports (MVP)
- Sales report by day/month
- Top selling products
- Low stock report
- Purchase report

---

## 5) Data Model (Simple)

### 5.1 Product
- id (string/uuid)
- barcode (string, unique, nullable)
- name (string)
- category (string, nullable)
- unit (string, e.g., pcs/kg)
- costPrice (number)
- sellPrice (number)
- stockQty (number)
- lowStockLevel (number)
- expiryDate (date, nullable)
- imageUrl (string, nullable)
- isActive (bool)
- createdAt, updatedAt

### 5.2 Dealer
- id
- name
- phone
- address
- email (nullable)
- notes (nullable)
- isActive (bool)
- createdAt, updatedAt

### 5.3 Purchase
- id
- dealerId
- invoiceNo (nullable)
- purchasedAt
- totalCost
- paymentStatus (optional)
- notes (nullable)
- createdBy (userId)

### 5.4 PurchaseItem
- id
- purchaseId
- productId
- qty
- unitCost
- subtotal

### 5.5 Sale
- id
- receiptNo
- soldAt
- totalAmount
- paymentMethod
- discount (optional)
- createdBy (userId)

### 5.6 SaleItem
- id
- saleId
- productId
- qty
- unitPrice
- subtotal

### 5.7 StockMovement (Audit Log)
- id
- productId
- type: PURCHASE | SALE | ADJUSTMENT_PLUS | ADJUSTMENT_MINUS | RETURN
- refId (purchaseId or saleId or adjustmentId)
- qtyChange (+/-)
- stockBefore
- stockAfter
- reason (for adjustments)
- createdBy
- createdAt

---

## 6) Acceptance Criteria (MVP)

### Product CRUD
- Admin can create/edit/delete products
- Product list shows correct stock
- Product details show full info + stock history

### Dealer CRUD
- Admin can create/edit/delete dealers
- Dealer details show purchases list

### Stock Accuracy
- Stock increases after confirmed purchase
- Stock decreases after confirmed sale
- Stock never becomes negative
- Every stock change creates a StockMovement record

### POS Checkout
- Cashier can add items, adjust qty, and checkout
- System blocks checkout if any item qty > available stock
- Receipt is generated with unique number

### Reports
- Admin can view daily sales total
- Admin can view current stock report
- Low stock items visible clearly

---

## 7) Non-Functional Requirements

- **Easy to use** (simple UI, fast search)
- **Fast performance** (product search < 1 second)
- **Security**
  - Login required
  - Role-based access
- **Reliability**
  - No data loss
  - Database backups (daily recommended)
- **Auditability**
  - StockMovement log cannot be edited (only new records)

---

## 8) Optional Features (Next Phase)

- Customer management + loyalty
- Multiple branches
- Tax & invoice templates
- Barcode label printing
- Return/refund flows
- Offline mode (sync later)
- Cloud + mobile app + web dashboard
- Profit report (cost vs sell)

---

## 9) Suggested Build Plan (Simple)

### Phase 1 — MVP (1 shop)
1. Product CRUD + stock display
2. Dealer CRUD
3. Purchases + stock increase
4. POS sales + stock decrease + receipt
5. Inventory adjustment + stock movement log
6. Basic reports

### Phase 2
- Printing, returns, customers, more reports

---

## 10) Example Workflows

### Add New Product
1. Products → Add
2. Enter name, prices, unit, low-stock level
3. Save

### Buy Stock From Dealer
1. Purchases → New Purchase
2. Select dealer
3. Add items (product + qty + cost)
4. Confirm → stock updates + stock movements created

### Sell Items (POS)
1. Sales → New Sale
2. Scan barcode or search product
3. Add to cart, set quantities
4. Checkout
5. Confirm → stock decreases + receipt generated

---

## 11) Notes / Decisions
- Soft delete (recommended): keep records for reports
- Stock is derived from movements but can also be stored as a cached value for speed.
- Keep all timestamps in local time zone (Sri Lanka) for reports.

---

## 12) Next Step
If you want, I can also create:
- Database table structure (SQL)
- API endpoints list (REST)
- UI wireframe checklist
- Flutter / Web tech stack suggestion
