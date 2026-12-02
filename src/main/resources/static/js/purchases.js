const API = '/api/purchases';

const supplierField = document.getElementById('supplierId');
const linesBox = document.getElementById('lines');
const totalBox = document.getElementById('grandTotal');
const addLineBtn = document.getElementById('addLineBtn');
const saveBtn = document.getElementById('saveBtn');
const tableBody = document.getElementById('purchaseTable');
const detailsBox = document.getElementById('details');
const messageBox = document.getElementById('message');

let products = [];
let purchases = [];

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = 'message ' + type;
}

function clearMessage() {
    messageBox.className = 'message';
    messageBox.textContent = '';
}

async function request(url, options) {
    const response = await fetch(url, options);
    if (response.status === 204) {
        return null;
    }
    let data = {};
    try {
        data = await response.json();
    } catch (e) {
        data = {};
    }
    if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
    }
    return data;
}

async function loadSuppliers() {
    const suppliers = await request('/api/suppliers');
    supplierField.innerHTML = '';
    supplierField.add(new Option('-- Select supplier --', ''));
    suppliers.forEach(function (s) {
        supplierField.add(new Option(s.supplierName, s.supplierId));
    });
}

async function loadProducts() {
    const all = await request('/api/products');
    products = all.filter(function (p) { return p.active; });
}

function updateTotal() {
    let total = 0;
    linesBox.querySelectorAll('.line').forEach(function (row) {
        const qty = parseInt(row.querySelector('.l-qty').value, 10);
        const cost = parseFloat(row.querySelector('.l-cost').value);
        if (!isNaN(qty) && !isNaN(cost)) {
            total += qty * cost;
        }
    });
    totalBox.textContent = total.toFixed(2);
}

function addLine() {
    const row = document.createElement('div');
    row.className = 'line';

    const select = document.createElement('select');
    select.className = 'l-product';
    select.add(new Option('-- Select product --', ''));
    products.forEach(function (p) {
        select.add(new Option(p.productName + ' (stock ' + p.stockQuantity + ')', p.productId));
    });

    const qty = document.createElement('input');
    qty.type = 'number';
    qty.className = 'l-qty';
    qty.min = '1';
    qty.step = '1';
    qty.value = '1';

    const cost = document.createElement('input');
    cost.type = 'number';
    cost.className = 'l-cost';
    cost.min = '0';
    cost.step = '0.01';

    const expiry = document.createElement('input');
    expiry.type = 'date';
    expiry.className = 'l-expiry';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'danger';
    removeBtn.textContent = 'X';
    removeBtn.addEventListener('click', function () {
        row.remove();
        updateTotal();
    });

    select.addEventListener('change', function () {
        const chosen = products.find(function (p) { return String(p.productId) === select.value; });
        if (chosen) {
            cost.value = chosen.costPrice;
        }
        updateTotal();
    });
    qty.addEventListener('input', updateTotal);
    cost.addEventListener('input', updateTotal);

    row.appendChild(select);
    row.appendChild(qty);
    row.appendChild(cost);
    row.appendChild(expiry);
    row.appendChild(removeBtn);
    linesBox.appendChild(row);
}

function resetForm() {
    supplierField.value = '';
    linesBox.innerHTML = '';
    addLine();
    updateTotal();
}

function formatDate(value) {
    return value ? value.replace('T', ' ').substring(0, 16) : '';
}

async function loadPurchases() {
    purchases = await request(API);
    tableBody.innerHTML = '';
    if (purchases.length === 0) {
        const row = tableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 6;
        cell.textContent = 'No purchases yet';
        return;
    }
    purchases.forEach(function (p) {
        const row = tableBody.insertRow();
        row.insertCell().textContent = p.purchaseId;
        row.insertCell().textContent = formatDate(p.purchaseDate);
        row.insertCell().textContent = p.supplierName;
        row.insertCell().textContent = p.items.length;
        row.insertCell().textContent = Number(p.totalAmount).toFixed(2);

        const viewBtn = document.createElement('button');
        viewBtn.textContent = 'View';
        viewBtn.className = 'edit';
        viewBtn.addEventListener('click', function () { showDetails(p); });
        row.insertCell().appendChild(viewBtn);
    });
}

function showDetails(p) {
    detailsBox.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'details';

    const title = document.createElement('h3');
    title.textContent = 'Purchase #' + p.purchaseId + ' - ' + p.supplierName;
    box.appendChild(title);

    const table = document.createElement('table');
    const head = table.insertRow();
    ['Product', 'Quantity', 'Unit Cost', 'Line Total'].forEach(function (text) {
        const th = document.createElement('th');
        th.textContent = text;
        head.appendChild(th);
    });
    p.items.forEach(function (item) {
        const row = table.insertRow();
        row.insertCell().textContent = item.productName;
        row.insertCell().textContent = item.quantity;
        row.insertCell().textContent = Number(item.unitCost).toFixed(2);
        row.insertCell().textContent = Number(item.lineTotal).toFixed(2);
    });
    box.appendChild(table);

    const total = document.createElement('div');
    total.className = 'total';
    total.textContent = 'Total: ' + Number(p.totalAmount).toFixed(2);
    box.appendChild(total);

    detailsBox.appendChild(box);
}

addLineBtn.addEventListener('click', addLine);

saveBtn.addEventListener('click', async function () {
    clearMessage();

    if (supplierField.value === '') {
        showMessage('Select a supplier', 'error');
        return;
    }

    const rows = linesBox.querySelectorAll('.line');
    if (rows.length === 0) {
        showMessage('Add at least one product', 'error');
        return;
    }

    const items = [];
    const used = new Set();
    for (const row of rows) {
        const productId = row.querySelector('.l-product').value;
        const qty = parseInt(row.querySelector('.l-qty').value, 10);
        const cost = parseFloat(row.querySelector('.l-cost').value);
        const expiry = row.querySelector('.l-expiry').value;

        if (productId === '') {
            showMessage('Select a product on every line', 'error');
            return;
        }
        if (used.has(productId)) {
            showMessage('A product is added twice. Combine it into one line.', 'error');
            return;
        }
        used.add(productId);
        if (isNaN(qty) || qty < 1) {
            showMessage('Quantity must be at least 1 on every line', 'error');
            return;
        }
        if (isNaN(cost) || cost < 0) {
            showMessage('Enter a valid unit cost on every line', 'error');
            return;
        }
        items.push({
            productId: parseInt(productId, 10),
            quantity: qty,
            unitCost: cost,
            expiryDate: expiry === '' ? null : expiry
        });
    }

    // Disable the button so a double click cannot save the purchase twice
    saveBtn.disabled = true;
    try {
        const saved = await request(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ supplierId: parseInt(supplierField.value, 10), items: items })
        });
        showMessage('Purchase #' + saved.purchaseId + ' saved. Stock updated.', 'success');
        await loadProducts();
        resetForm();
        await loadPurchases();
        showDetails(saved);
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        saveBtn.disabled = false;
    }
});

(async function init() {
    try {
        await loadSuppliers();
        await loadProducts();
        addLine();
        await loadPurchases();
    } catch (error) {
        showMessage(error.message, 'error');
    }
})();