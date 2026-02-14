/**
 * LuxePOS Application Logic
 * 
 * Handles all core functionality including:
 * - State Management (localStorage)
 * - Navigation
 * - CRUD Operations (Product, Dealer, Purchase, Sale)
 * - UI Updates
 */

const STORAGE_KEYS = {
    PRODUCTS: 'pos_products',
    DEALERS: 'pos_dealers',
    SALES: 'pos_sales',
    PURCHASES: 'pos_purchases',
    MOVEMENTS: 'pos_stock_movements',
    SETTINGS: 'pos_settings'
};

// --- Utils ---
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR' }).format(amount);
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-LK');
};

const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// --- App Core ---
const app = {
    data: {
        products: [],
        dealers: [],
        sales: [],
        purchases: [],
        movements: [],
        cart: []
    },

    init: function () {
        this.loadData();
        this.setupNavigation();
        this.setupEventListeners();
        this.renderDashboard();

        // Initial view
        this.navigate('dashboard');
        this.updateDateDisplay();
        setInterval(() => this.updateDateDisplay(), 60000);
    },

    loadData: function () {
        this.data.products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
        this.data.dealers = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEALERS)) || [];
        this.data.sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES)) || [];
        this.data.purchases = JSON.parse(localStorage.getItem(STORAGE_KEYS.PURCHASES)) || [];
        this.data.movements = JSON.parse(localStorage.getItem(STORAGE_KEYS.MOVEMENTS)) || [];

        console.log('Data Loaded:', this.data);
    },

    saveData: function (key) {
        if (key === 'all') {
            Object.keys(STORAGE_KEYS).forEach(k => {
                if (k !== 'SETTINGS') { // Settings usually handled separately
                    const dataKey = k.toLowerCase();
                    localStorage.setItem(STORAGE_KEYS[k], JSON.stringify(this.data[dataKey]));
                }
            });
        } else {
            // Map key to data property
            const dataProp = key.toLowerCase().replace('pos_', '');
            // Simple mapping might fail if keys don't match exactly, so switch:
            switch (key) {
                case STORAGE_KEYS.PRODUCTS: localStorage.setItem(key, JSON.stringify(this.data.products)); break;
                case STORAGE_KEYS.DEALERS: localStorage.setItem(key, JSON.stringify(this.data.dealers)); break;
                case STORAGE_KEYS.SALES: localStorage.setItem(key, JSON.stringify(this.data.sales)); break;
                case STORAGE_KEYS.PURCHASES: localStorage.setItem(key, JSON.stringify(this.data.purchases)); break;
                case STORAGE_KEYS.MOVEMENTS: localStorage.setItem(key, JSON.stringify(this.data.movements)); break;
            }
        }
    },

    // --- Navigation ---
    setupNavigation: function () {
        const navLinks = document.querySelectorAll('.nav-links li');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                const view = link.getAttribute('data-view');
                this.navigate(view);
            });
        });
    },

    navigate: function (viewId) {
        // Active state for sidebar
        document.querySelectorAll('.nav-links li').forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-links li[data-view="${viewId}"]`);
        if (activeLink) activeLink.classList.add('active');

        // Show/Hide Views
        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active', 'hidden'));
        document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));

        const targetView = document.getElementById(`view-${viewId}`);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
        }

        // Update Title
        const titleMap = {
            'dashboard': 'Dashboard',
            'pos': 'Point of Sale',
            'products': 'Product Management',
            'inventory': 'Inventory Tracking',
            'dealers': 'Dealer Management',
            'purchases': 'Purchase Orders',
            'reports': 'Reports & Analytics'
        };
        document.getElementById('page-title').innerText = titleMap[viewId] || 'LuxePOS';

        // Refresh Data for specific views
        if (viewId === 'dashboard') this.renderDashboard();
        if (viewId === 'products') this.renderProducts();
        if (viewId === 'dealers') this.renderDealers();
        if (viewId === 'pos') this.renderPOS();
        if (viewId === 'inventory') this.renderInventory();
        if (viewId === 'purchases') this.renderPurchases();
        if (viewId === 'reports') this.renderReports();
    },

    updateDateDisplay: function () {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        document.getElementById('current-date').innerText = now.toLocaleDateString('en-US', options);
    },

    setupEventListeners: function () {
        // Search Inputs
        document.getElementById('product-search').addEventListener('input', (e) => this.renderProducts(e.target.value));
        document.getElementById('pos-search').addEventListener('input', (e) => this.filterPOSProducts(e.target.value));
        document.getElementById('dealer-search').addEventListener('input', (e) => this.renderDealers(e.target.value));
    },

    // --- Notification ---
    showToast: function (msg, type = 'success') {
        const toast = document.getElementById('toast');
        toast.innerText = msg;
        toast.style.backgroundColor = type === 'error' ? 'var(--danger)' : 'var(--text-main)';
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3000);
    },

    // --- Modals ---
    openModal: function (modalId) {
        document.getElementById(modalId).classList.remove('hidden');

        // Specific modal setup
        if (modalId === 'product-modal') {
            document.getElementById('product-form').reset();
            document.getElementById('p-id').value = '';
            document.getElementById('product-modal-title').innerText = 'Add New Product';
        }
        if (modalId === 'dealer-modal') {
            document.getElementById('dealer-form').reset();
            document.getElementById('d-id').value = '';
            document.getElementById('dealer-modal-title').innerText = 'Add New Dealer';
        }
        if (modalId === 'purchase-modal') {
            this.preparePurchaseModal();
        }
        if (modalId === 'stock-adjust-modal') {
            this.prepareStockAdjustModal();
        }
    },

    closeModal: function (modalId) {
        document.getElementById(modalId).classList.add('hidden');
    },

    // --- Products Logic ---
    renderProducts: function (searchTerm = '') {
        const tbody = document.querySelector('#products-table tbody');
        tbody.innerHTML = '';

        const filtered = this.data.products.filter(p =>
            !p.deleted && (
                p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (p.barcode && p.barcode.includes(searchTerm))
            )
        );

        filtered.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${p.name}</strong></td>
                <td>${p.barcode || '-'}</td>
                <td>${p.category || '-'}</td>
                <td>${formatCurrency(p.costPrice)}</td>
                <td>${formatCurrency(p.sellPrice)}</td>
                <td>
                    <span style="color: ${p.stockQty <= p.lowStockLevel ? 'var(--danger)' : 'inherit'}; font-weight: 500;">
                        ${p.stockQty} ${p.unit}
                    </span>
                </td>
                <td><span class="pill ${p.status === 'active' ? 'active' : ''}">${p.status}</span></td>
                <td>
                    <button class="btn-text" onclick="app.editProduct('${p.id}')">Edit</button>
                    <button class="btn-text" style="color: var(--danger)" onclick="app.deleteProduct('${p.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    saveProduct: function () {
        const form = document.getElementById('product-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const id = document.getElementById('p-id').value;
        const product = {
            id: id || generateId(),
            name: document.getElementById('p-name').value,
            barcode: document.getElementById('p-barcode').value,
            category: document.getElementById('p-category').value,
            costPrice: parseFloat(document.getElementById('p-cost').value) || 0,
            sellPrice: parseFloat(document.getElementById('p-price').value) || 0,
            stockQty: parseInt(document.getElementById('p-stock').value) || 0,
            unit: document.getElementById('p-unit').value || 'pcs',
            lowStockLevel: parseInt(document.getElementById('p-alert').value) || 5,
            status: document.getElementById('p-status').value,
            updatedAt: new Date().toISOString(),
            deleted: false
        };

        if (id) {
            // Edit
            const index = this.data.products.findIndex(p => p.id === id);
            if (index !== -1) {
                // If stock changed manually here, log it? 
                // Simple implementation: just update. strictly stock should be adjusted via inventory usually.
                // But let's allow overwrite for MVP.
                this.data.products[index] = { ...this.data.products[index], ...product };
            }
        } else {
            // New
            product.createdAt = new Date().toISOString();
            this.data.products.push(product);

            // Initial stock log if > 0
            if (product.stockQty > 0) {
                this.logStockMovement({
                    productId: product.id,
                    type: 'ADJUSTMENT_PLUS',
                    qtyChange: product.stockQty,
                    stockBefore: 0,
                    stockAfter: product.stockQty,
                    reason: 'Initial Stock'
                });
            }
        }

        this.saveData(STORAGE_KEYS.PRODUCTS);
        this.saveData(STORAGE_KEYS.MOVEMENTS);
        this.closeModal('product-modal');
        this.renderProducts();
        this.showToast('Product Saved!');
    },

    editProduct: function (id) {
        const p = this.data.products.find(x => x.id === id);
        if (!p) return;

        document.getElementById('p-id').value = p.id;
        document.getElementById('p-name').value = p.name;
        document.getElementById('p-barcode').value = p.barcode || '';
        document.getElementById('p-category').value = p.category || '';
        document.getElementById('p-cost').value = p.costPrice;
        document.getElementById('p-price').value = p.sellPrice;
        document.getElementById('p-stock').value = p.stockQty;
        document.getElementById('p-unit').value = p.unit;
        document.getElementById('p-alert').value = p.lowStockLevel;
        document.getElementById('p-status').value = p.status;

        document.getElementById('product-modal-title').innerText = 'Edit Product';
        this.openModal('product-modal');
    },

    deleteProduct: function (id) {
        if (confirm('Are you sure you want to delete this product?')) {
            const index = this.data.products.findIndex(p => p.id === id);
            if (index !== -1) {
                this.data.products[index].deleted = true;
                this.saveData(STORAGE_KEYS.PRODUCTS);
                this.renderProducts();
                this.showToast('Product Deleted');
            }
        }
    },

    // --- Dealers Logic ---
    renderDealers: function (searchTerm = '') {
        const tbody = document.querySelector('#dealers-table tbody');
        tbody.innerHTML = '';

        const filtered = this.data.dealers.filter(d =>
            !d.deleted && d.name.toLowerCase().includes(searchTerm.toLowerCase())
        );

        filtered.forEach(d => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${d.name}</strong></td>
                <td>${d.phone || '-'}</td>
                <td>${d.address || '-'}</td>
                <td>${d.email || '-'}</td>
                <td>
                    <button class="btn-text" onclick="app.editDealer('${d.id}')">Edit</button>
                    <button class="btn-text" style="color: var(--danger)" onclick="app.deleteDealer('${d.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    saveDealer: function () {
        const form = document.getElementById('dealer-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const id = document.getElementById('d-id').value;
        const dealer = {
            id: id || generateId(),
            name: document.getElementById('d-name').value,
            phone: document.getElementById('d-phone').value,
            email: document.getElementById('d-email').value,
            address: document.getElementById('d-address').value,
            updatedAt: new Date().toISOString(),
            deleted: false
        };

        if (id) {
            const index = this.data.dealers.findIndex(d => d.id === id);
            if (index !== -1) this.data.dealers[index] = { ...this.data.dealers[index], ...dealer };
        } else {
            dealer.createdAt = new Date().toISOString();
            this.data.dealers.push(dealer);
        }

        this.saveData(STORAGE_KEYS.DEALERS);
        this.closeModal('dealer-modal');
        this.renderDealers();
        this.showToast('Dealer Saved!');
    },

    editDealer: function (id) {
        const d = this.data.dealers.find(x => x.id === id);
        if (!d) return;

        document.getElementById('d-id').value = d.id;
        document.getElementById('d-name').value = d.name;
        document.getElementById('d-phone').value = d.phone || '';
        document.getElementById('d-email').value = d.email || '';
        document.getElementById('d-address').value = d.address || '';

        document.getElementById('dealer-modal-title').innerText = 'Edit Dealer';
        this.openModal('dealer-modal');
    },

    deleteDealer: function (id) {
        if (confirm('Are you sure?')) {
            const index = this.data.dealers.findIndex(d => d.id === id);
            if (index !== -1) {
                this.data.dealers[index].deleted = true;
                this.saveData(STORAGE_KEYS.DEALERS);
                this.renderDealers();
                this.showToast('Dealer Deleted');
            }
        }
    },

    // --- POS Logic ---
    renderPOS: function () {
        // Render Categories
        const categories = [...new Set(this.data.products.filter(p => !p.deleted).map(p => p.category).filter(Boolean))];
        const catContainer = document.getElementById('pos-categories');
        catContainer.innerHTML = '<button class="pill active" onclick="app.filterPOSProducts()">All</button>';
        categories.forEach(cat => {
            const btn = document.createElement('button');
            btn.className = 'pill';
            btn.innerText = cat;
            btn.onclick = (e) => {
                document.querySelectorAll('#pos-categories .pill').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                app.filterPOSProducts('', cat);
            };
            catContainer.appendChild(btn);
        });

        this.filterPOSProducts();
        this.renderCart();
    },

    filterPOSProducts: function (search = '', category = null) {
        const grid = document.getElementById('pos-products-grid');
        grid.innerHTML = '';

        let filtered = this.data.products.filter(p => !p.deleted && p.status === 'active');

        if (search) {
            filtered = filtered.filter(p =>
                p.name.toLowerCase().includes(search.toLowerCase()) ||
                (p.barcode && p.barcode.includes(search))
            );
        }

        if (category) {
            filtered = filtered.filter(p => p.category === category);
        }

        filtered.forEach(p => {
            const isNoStock = p.stockQty <= 0;
            const el = document.createElement('div');
            el.className = `product-card ${isNoStock ? 'out-of-stock' : ''}`;
            el.onclick = () => !isNoStock && this.addToCart(p);
            el.innerHTML = `
                <div>
                    <h4>${p.name}</h4>
                    <div class="stock">${p.stockQty} ${p.unit} in stock</div>
                </div>
                <div class="price">${formatCurrency(p.sellPrice)}</div>
            `;
            grid.appendChild(el);
        });
    },

    addToCart: function (product) {
        const existing = this.data.cart.find(item => item.productId === product.id);

        if (existing) {
            if (existing.qty + 1 > product.stockQty) {
                this.showToast('Not enough stock!', 'error');
                return;
            }
            existing.qty++;
            existing.subtotal = existing.qty * existing.price;
        } else {
            this.data.cart.push({
                productId: product.id,
                name: product.name,
                price: product.sellPrice,
                qty: 1,
                subtotal: product.sellPrice
            });
        }
        this.renderCart();
    },

    updateCartQty: function (productId, delta) {
        const index = this.data.cart.findIndex(i => i.productId === productId);
        if (index === -1) return;

        const item = this.data.cart[index];
        const product = this.data.products.find(p => p.id === productId);

        const newQty = item.qty + delta;

        if (newQty <= 0) {
            this.data.cart.splice(index, 1);
        } else {
            if (newQty > product.stockQty) {
                this.showToast('Cannot exceed stock!', 'error');
                return;
            }
            item.qty = newQty;
            item.subtotal = item.qty * item.price;
        }
        this.renderCart();
    },

    clearCart: function () {
        if (confirm('Clear cart?')) {
            this.data.cart = [];
            this.renderCart();
        }
    },

    renderCart: function () {
        const container = document.getElementById('pos-cart-items');
        container.innerHTML = '';

        if (this.data.cart.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    <i class="ph ph-shopping-bag" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <p>Cart is empty</p>
                </div>`;
            document.getElementById('pos-subtotal').innerText = formatCurrency(0);
            document.getElementById('pos-total').innerText = formatCurrency(0);
            return;
        }

        let total = 0;
        this.data.cart.forEach(item => {
            total += item.subtotal;
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <div class="item-details" style="flex:1">
                    <h5>${item.name}</h5>
                    <div class="price">${formatCurrency(item.price)}</div>
                </div>
                <div class="item-controls">
                    <div class="qty-btn" onclick="app.updateCartQty('${item.productId}', -1)">-</div>
                    <span>${item.qty}</span>
                    <div class="qty-btn" onclick="app.updateCartQty('${item.productId}', 1)">+</div>
                </div>
                <div class="item-total">${formatCurrency(item.subtotal)}</div>
            `;
            container.appendChild(div);
        });

        document.getElementById('pos-subtotal').innerText = formatCurrency(total);
        document.getElementById('pos-total').innerText = formatCurrency(total);
    },

    showCheckout: function () {
        if (this.data.cart.length === 0) return;

        const total = this.data.cart.reduce((sum, i) => sum + i.subtotal, 0);
        document.getElementById('chk-total').innerText = formatCurrency(total);
        document.getElementById('chk-cash-given').value = '';
        document.getElementById('chk-change').innerText = formatCurrency(0);

        this._currentSaleTotal = total;
        this._paymentMethod = 'cash';

        // Reset method UI
        document.querySelectorAll('.method-card').forEach(m => m.classList.remove('active'));
        document.querySelector('.method-card').classList.add('active'); // First one

        this.openModal('checkout-modal');
    },

    selectPayment: function (method, el) {
        this._paymentMethod = method;
        document.querySelectorAll('.method-card').forEach(m => m.classList.remove('active'));
        el.classList.add('active');
    },

    calculateChange: function () {
        const given = parseFloat(document.getElementById('chk-cash-given').value) || 0;
        const change = given - this._currentSaleTotal;
        document.getElementById('chk-change').innerText = formatCurrency(Math.max(0, change));
    },

    confirmSale: function () {
        const sale = {
            id: generateId(),
            receiptNo: 'REC-' + Date.now().toString().slice(-6),
            createdAt: new Date().toISOString(),
            items: [...this.data.cart],
            totalAmount: this._currentSaleTotal,
            paymentMethod: this._paymentMethod,
            cashier: 'Admin'
        };

        // 1. Process Stock
        sale.items.forEach(item => {
            const product = this.data.products.find(p => p.id === item.productId);
            if (product) {
                const stockBefore = product.stockQty;
                product.stockQty -= item.qty;

                this.logStockMovement({
                    productId: product.id,
                    type: 'SALE',
                    refId: sale.id,
                    qtyChange: -item.qty,
                    stockBefore: stockBefore,
                    stockAfter: product.stockQty,
                    reason: 'Sale ' + sale.receiptNo
                });
            }
        });

        // 2. Save Sale
        this.data.sales.push(sale);

        // 3. Persist
        this.saveData(STORAGE_KEYS.SALES);
        this.saveData(STORAGE_KEYS.PRODUCTS);
        this.saveData(STORAGE_KEYS.MOVEMENTS);

        this.closeModal('checkout-modal');
        this.showReceipt(sale);

        // Cleanup
        this.data.cart = [];
        this.renderCart();
        this.renderPOS(); // Refresh stock display
        this.showToast('Sale Completed Successfully!');
    },

    showReceipt: function (sale) {
        const content = document.getElementById('receipt-content');
        content.innerHTML = `
            <h2>LuxePOS</h2>
            <p>123 Main Street, Colombo</p>
            <p>Tel: +94 77 123 4567</p>
            <br>
            <div style="text-align:left; border-bottom: 1px dashed black; padding-bottom: 10px; margin-bottom: 10px;">
                <p>Receipt: ${sale.receiptNo}</p>
                <p>Date: ${formatDate(sale.createdAt)}</p>
            </div>
            <table style="width:100%; text-align:left; font-size: 0.9em; border-collapse: collapse;">
                ${sale.items.map(i => `
                    <tr>
                        <td>${i.name} x${i.qty}</td>
                        <td style="text-align:right">${formatCurrency(i.subtotal)}</td>
                    </tr>
                `).join('')}
            </table>
            <br>
            <div style="border-top: 1px dashed black; padding-top: 10px; display:flex; justify-content:space-between; font-weight:bold;">
                <span>TOTAL</span>
                <span>${formatCurrency(sale.totalAmount)}</span>
            </div>
            <p style="text-align: right; font-size: 0.8em; margin-top: 5px;">Paid via ${sale.paymentMethod.toUpperCase()}</p>
            <br>
            <p>Thank you for your purchase!</p>
        `;
        this.openModal('receipt-modal');
    },

    // --- Purchases Logic ---
    preparePurchaseModal: function () {
        // Load dealers
        const da = document.getElementById('pur-dealer');
        da.innerHTML = '<option value="">Select Dealer</option>';
        this.data.dealers.filter(d => !d.deleted).forEach(d => {
            da.innerHTML += `<option value="${d.id}">${d.name}</option>`;
        });

        // Load products for dropdown
        const pa = document.getElementById('pur-product-select');
        pa.innerHTML = '<option value="">Select Product...</option>';
        this.data.products.filter(p => !p.deleted).forEach(p => {
            pa.innerHTML += `<option value="${p.id}">${p.name}</option>`;
        });

        this._tempPurchaseItems = [];
        this.renderPurchaseItems();
    },

    addPurchaseItem: function () {
        const pid = document.getElementById('pur-product-select').value;
        const qty = parseInt(document.getElementById('pur-qty').value);
        const cost = parseFloat(document.getElementById('pur-cost').value);

        if (!pid || !qty || !cost) {
            alert('Please fill all item fields');
            return;
        }

        const p = this.data.products.find(x => x.id === pid);
        this._tempPurchaseItems.push({
            productId: pid,
            name: p.name,
            qty,
            cost,
            subtotal: qty * cost
        });

        // Reset item inputs
        document.getElementById('pur-qty').value = '';
        document.getElementById('pur-cost').value = '';

        this.renderPurchaseItems();
    },

    renderPurchaseItems: function () {
        const tbody = document.getElementById('purchase-items-body');
        tbody.innerHTML = '';
        let total = 0;

        this._tempPurchaseItems.forEach((item, idx) => {
            total += item.subtotal;
            tbody.innerHTML += `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.qty}</td>
                    <td>${formatCurrency(item.cost)}</td>
                    <td>${formatCurrency(item.subtotal)}</td>
                    <td><button class="btn-text" style="color:red" onclick="app.removePurchaseItem(${idx})">X</button></td>
                </tr>
            `;
        });
        document.getElementById('pur-total').innerText = formatCurrency(total);
    },

    removePurchaseItem: function (idx) {
        this._tempPurchaseItems.splice(idx, 1);
        this.renderPurchaseItems();
    },

    savePurchase: function () {
        const dealerId = document.getElementById('pur-dealer').value;
        if (!dealerId || this._tempPurchaseItems.length === 0) {
            alert('Please select dealer and add items');
            return;
        }

        const purchase = {
            id: generateId(),
            dealerId,
            invoiceNo: document.getElementById('pur-invoice').value,
            createdAt: new Date().toISOString(),
            items: [...this._tempPurchaseItems],
            totalCost: this._tempPurchaseItems.reduce((s, i) => s + i.subtotal, 0),
            status: 'completed'
        };

        // Update Stock
        purchase.items.forEach(item => {
            const product = this.data.products.find(p => p.id === item.productId);
            if (product) {
                const stockBefore = product.stockQty;
                product.stockQty += item.qty;
                // Update cost price automatically to latest? Or weighted average?
                // Let's just update latest cost price for MVP to keep it simple
                product.costPrice = item.cost;

                this.logStockMovement({
                    productId: product.id,
                    type: 'PURCHASE',
                    refId: purchase.id,
                    qtyChange: item.qty,
                    stockBefore: stockBefore,
                    stockAfter: product.stockQty,
                    reason: 'Purchase Invoice ' + purchase.invoiceNo
                });
            }
        });

        this.data.purchases.push(purchase);
        this.saveData(STORAGE_KEYS.PURCHASES);
        this.saveData(STORAGE_KEYS.PRODUCTS);
        this.saveData(STORAGE_KEYS.MOVEMENTS);

        this.closeModal('purchase-modal');
        this.renderPurchases();
        this.showToast('Purchase Order Saved');
    },

    renderPurchases: function () {
        const tbody = document.querySelector('#purchases-table tbody');
        tbody.innerHTML = '';

        // Recent first
        const sorted = [...this.data.purchases].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        sorted.forEach(p => {
            const dealer = this.data.dealers.find(d => d.id === p.dealerId);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${formatDate(p.createdAt)}</td>
                <td>${dealer ? dealer.name : 'Unknown Dealer'}</td>
                <td>${p.items.length} Items</td>
                <td>${formatCurrency(p.totalCost)}</td>
                <td><span class="pill active">Completed</span></td>
                <td><button class="btn-icon"><i class="ph ph-eye"></i></button></td>
            `;
            tbody.appendChild(tr);
        });
    },

    // --- Inventory / Stock Logs ---
    logStockMovement: function (movement) {
        this.data.movements.push({
            id: generateId(),
            createdAt: new Date().toISOString(),
            ...movement
        });
    },

    renderInventory: function () {
        const tbody = document.querySelector('#inventory-table tbody');
        tbody.innerHTML = '';

        this.data.products.filter(p => !p.deleted).forEach(p => {
            // Find last movement
            const lastMove = this.data.movements.filter(m => m.productId === p.id).pop();
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.id}</td>
                <td><strong>${p.name}</strong></td>
                <td><span style="font-size: 1.1em; font-weight: bold;">${p.stockQty}</span> ${p.unit}</td>
                <td>${formatCurrency(p.stockQty * p.costPrice)}</td>
                <td>${formatCurrency(p.stockQty * p.sellPrice)}</td>
                <td>${lastMove ? lastMove.type : '-'}</td>
            `;
            tbody.appendChild(tr);
        });
    },

    // --- Stock Adjustment Logic ---
    prepareStockAdjustModal: function () {
        const sel = document.getElementById('adj-product');
        sel.innerHTML = '<option value="">Select Product...</option>';
        this.data.products.filter(p => !p.deleted).forEach(p => {
            sel.innerHTML += `<option value="${p.id}">${p.name}</option>`;
        });
        document.getElementById('adjust-form').reset();
        document.getElementById('adj-current').value = '-';
    },

    onAdjustProductChange: function () {
        const pid = document.getElementById('adj-product').value;
        if (!pid) {
            document.getElementById('adj-current').value = '-';
            return;
        }
        const p = this.data.products.find(x => x.id === pid);
        if (p) document.getElementById('adj-current').value = p.stockQty + ' ' + p.unit;
    },

    saveStockAdjustment: function () {
        const pid = document.getElementById('adj-product').value;
        const type = document.getElementById('adj-type').value;
        const qtyVal = parseFloat(document.getElementById('adj-qty').value);
        const reason = document.getElementById('adj-reason').value;

        if (!pid || isNaN(qtyVal) || !reason) {
            alert('Please fill all fields');
            return;
        }

        const product = this.data.products.find(p => p.id === pid);
        if (!product) return;

        const stockBefore = product.stockQty;
        let change = 0;
        let newStock = stockBefore;

        if (type === 'add') {
            change = qtyVal;
            newStock += qtyVal;
        } else if (type === 'subtract') {
            change = -qtyVal;
            newStock -= qtyVal;
        } else if (type === 'set') {
            newStock = qtyVal;
            change = newStock - stockBefore;
        }

        if (newStock < 0) {
            alert('Stock cannot result in a negative value');
            return;
        }

        product.stockQty = newStock;

        this.logStockMovement({
            productId: product.id,
            type: type === 'set' ? 'ADJUSTMENT_SET' : (change >= 0 ? 'ADJUSTMENT_PLUS' : 'ADJUSTMENT_MINUS'),
            qtyChange: change,
            stockBefore: stockBefore,
            stockAfter: newStock,
            reason: reason
        });

        this.saveData(STORAGE_KEYS.PRODUCTS);
        this.saveData(STORAGE_KEYS.MOVEMENTS);

        this.closeModal('stock-adjust-modal');
        this.renderInventory();
        this.renderDashboard(); // Update low stock etc
        this.showToast('Stock Adjusted Successfully');
    },

    // --- Dashboard & Reports ---
    renderDashboard: function () {
        // Calculate totals for today
        const today = new Date().toDateString();
        const todaySales = this.data.sales.filter(s => new Date(s.createdAt).toDateString() === today);

        const totalSalesVal = todaySales.reduce((s, i) => s + i.totalAmount, 0);
        const lowStockCount = this.data.products.filter(p => !p.deleted && p.stockQty <= p.lowStockLevel).length;

        document.getElementById('dash-today-sales').innerText = formatCurrency(totalSalesVal);
        document.getElementById('dash-today-count').innerText = todaySales.length;
        document.getElementById('dash-total-products').innerText = this.data.products.filter(p => !p.deleted).length;
        document.getElementById('dash-low-stock').innerText = lowStockCount;

        // Recent table
        const recentBody = document.getElementById('dash-recent-sales-body');
        recentBody.innerHTML = '';
        [...this.data.sales].reverse().slice(0, 5).forEach(s => {
            recentBody.innerHTML += `
                <tr>
                    <td>${s.receiptNo}</td>
                    <td>${new Date(s.createdAt).toLocaleTimeString()}</td>
                    <td>${formatCurrency(s.totalAmount)}</td>
                    <td>${s.paymentMethod}</td>
                </tr>
            `;
        });

        // Low stock list
        const lsList = document.getElementById('dash-low-stock-list');
        lsList.innerHTML = '';
        this.data.products
            .filter(p => !p.deleted && p.stockQty <= p.lowStockLevel)
            .slice(0, 5)
            .forEach(p => {
                lsList.innerHTML += `
                    <div style="padding: 10px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between;">
                        <span>${p.name}</span>
                        <span style="color: var(--danger); font-weight: bold;">${p.stockQty} left</span>
                    </div>
                `;
            });
    },

    renderReports: function () {
        // Basic Sales Report
        const tbody = document.querySelector('#sales-report-table tbody');
        tbody.innerHTML = '';

        [...this.data.sales].reverse().forEach(s => {
            tbody.innerHTML += `
                <tr>
                    <td>${s.receiptNo}</td>
                    <td>${formatDate(s.createdAt)}</td>
                    <td>${s.items.length}</td>
                    <td><strong>${formatCurrency(s.totalAmount)}</strong></td>
                    <td>${s.paymentMethod}</td>
                    <td><button class="btn-text" onclick='app.showReceipt(${JSON.stringify(s)})'>View</button></td>
                </tr>
            `;
        });
    }
};

// Start
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
