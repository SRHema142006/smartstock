const API = '/api/bills';

const customerField = document.getElementById('customerId');
const newCustName = document.getElementById('newCustName');
const newCustPhone = document.getElementById('newCustPhone');
const addCustBtn = document.getElementById('addCustBtn');
const linesBox = document.getElementById('lines');
const addLineBtn = document.getElementById('addLineBtn');
const discountField = document.getElementById('discount');
const taxField = document.getElementById('taxPercent');
const paymentField = document.getElementById('paymentMode');
const sumSubtotal = document.getElementById('sumSubtotal');
const sumDiscount = document.getElementById('sumDiscount');
const sumTax = document.getElementById('sumTax');
const sumTotal = document.getElementById('sumTotal');
const saveBtn = document.getElementById('saveBtn');
const tableBody = document.getElementById('billTable');
const invoiceBox = document.getElementById('invoice');
const messageBox = document.getElementById('message');

let products = [];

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

function money(value) {
    return Number(value).toFixed(2);
}

function todayString() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
}

function formatDate(value) {
    return value ? value.replace('T', ' ').substring(0, 16) : '';
}

function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) {
        node.textContent = text;
    }
    if (className) {
        node.className = className;
    }
    return node;
}

function findProduct(id) {
    return products.find(function (p) { return String(p.productId) === String(id); });
}

async function loadCustomers(selectId) {
    const customers = await request('/api/customers');
    customerField.innerHTML = '';
    customerField.add(new Option('Walk-in customer', ''));
    customers.forEach(function (c) {
        const label = c.customerName + (c.phone ? ' (' + c.phone + ')' : '');
        customerField.add(new Option(label, c.customerId));
    });
    if (selectId) {
        customerField.value = selectId;
    }
}

// Only products that can actually be sold: active, in stock and not expired
async function loadProducts() {
    const all = await request('/api/products');
    const today = todayString();
    products = all.filter(function (p) {
        return p.active && p.stockQuantity > 0 && (!p.expiryDate || p.expiryDate >= today);
    });
}

function refresh() {
    let subtotal = 0;
    linesBox.querySelectorAll('.bline').forEach(function (row) {
        const product = findProduct(row.querySelector('.l-product').value);
        const qty = parseInt(row.querySelector('.l-qty').value, 10);
        const priceCell = row.querySelector('.l-price');
        const totalCell = row.querySelector('.l-linetotal');
        if (product) {
            priceCell.textContent = money(product.sellingPrice);
            if (!isNaN(qty) && qty > 0) {
                const lineTotal = Number(product.sellingPrice) * qty;
                totalCell.textContent = money(lineTotal);
                subtotal += lineTotal;
            } else {
                totalCell.textContent = '0.00';
            }
        } else {
            priceCell.textContent = '-';
            totalCell.textContent = '-';
        }
    });

    const discount = parseFloat(discountField.value) || 0;
    const rate = parseFloat(taxField.value) || 0;
    const taxable = Math.max(subtotal - discount, 0);
    const tax = taxable * rate / 100;

    sumSubtotal.textContent = money(subtotal);
    sumDiscount.textContent = money(discount);
    sumTax.textContent = money(tax);
    sumTotal.textContent = money(taxable + tax);
    return subtotal;
}

function addLine() {
    const row = el('div', null, 'bline');

    const select = el('select', null, 'l-product');
    select.add(new Option('-- Select product --', ''));
    products.forEach(function (p) {
        select.add(new Option(p.productName + ' (stock ' + p.stockQuantity + ')', p.productId));
    });

    const qty = el('input', null, 'l-qty');
    qty.type = 'number';
    qty.min = '1';
    qty.step = '1';
    qty.value = '1';

    const price = el('div', '-', 'l-price');
    const lineTotal = el('div', '-', 'l-linetotal');

    const removeBtn = el('button', 'X', 'danger');
    removeBtn.type = 'button';
    removeBtn.addEventListener('click', function () {
        row.remove();
        refresh();
    });

    select.addEventListener('change', function () {
        const product = findProduct(select.value);
        qty.value = '1';
        qty.max = product ? product.stockQuantity : '';
        refresh();
    });
    qty.addEventListener('input', refresh);

    row.appendChild(select);
    row.appendChild(qty);
    row.appendChild(price);
    row.appendChild(lineTotal);
    row.appendChild(removeBtn);
    linesBox.appendChild(row);
}

function resetForm() {
    customerField.value = '';
    linesBox.innerHTML = '';
    discountField.value = '0';
    taxField.value = '0';
    paymentField.value = 'CASH';
    addLine();
    refresh();
}

async function loadBills() {
    const bills = await request(API);
    tableBody.innerHTML = '';
    if (bills.length === 0) {
        const row = tableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 6;
        cell.textContent = 'No bills yet';
        return;
    }
    bills.forEach(function (b) {
        const row = tableBody.insertRow();
        row.insertCell().textContent = b.billId;
        row.insertCell().textContent = formatDate(b.billDate);
        row.insertCell().textContent = b.customerName;
        row.insertCell().textContent = b.paymentMode;
        row.insertCell().textContent = money(b.totalAmount);

        const viewBtn = el('button', 'View / Print', 'edit');
        viewBtn.addEventListener('click', function () { showInvoice(b); });
        row.insertCell().appendChild(viewBtn);
    });
}

function showInvoice(b) {
    invoiceBox.innerHTML = '';
    invoiceBox.className = 'invoice';

    invoiceBox.appendChild(el('h2', 'SmartStock - Invoice'));
    invoiceBox.appendChild(el('div', 'Bill No: ' + b.billId));
    invoiceBox.appendChild(el('div', 'Date: ' + formatDate(b.billDate)));
    invoiceBox.appendChild(el('div', 'Customer: ' + b.customerName));
    invoiceBox.appendChild(el('div', 'Payment: ' + b.paymentMode));

    const table = document.createElement('table');
    table.style.marginTop = '12px';
    const head = table.insertRow();
    ['Product', 'Qty', 'Price', 'Amount'].forEach(function (text) {
        head.appendChild(el('th', text));
    });
    b.items.forEach(function (item) {
        const row = table.insertRow();
        row.insertCell().textContent = item.productName;
        row.insertCell().textContent = item.quantity;
        row.insertCell().textContent = money(item.unitPrice);
        row.insertCell().textContent = money(item.lineTotal);
    });
    invoiceBox.appendChild(table);

    const summary = el('div', null, 'summary');
    summary.appendChild(el('div', 'Subtotal: ' + money(b.subtotal)));
    summary.appendChild(el('div', 'Discount: ' + money(b.discount)));
    summary.appendChild(el('div', 'GST: ' + money(b.tax)));
    summary.appendChild(el('div', 'Total: ' + money(b.totalAmount), 'grand'));
    invoiceBox.appendChild(summary);

    const printBtn = el('button', 'Print Invoice', 'no-print');
    printBtn.type = 'button';
    printBtn.style.marginTop = '12px';
    printBtn.addEventListener('click', function () { window.print(); });
    invoiceBox.appendChild(printBtn);

    invoiceBox.scrollIntoView({ behavior: 'smooth' });
}

addCustBtn.addEventListener('click', async function () {
    clearMessage();
    const name = newCustName.value.trim();
    const phone = newCustPhone.value.trim();
    if (name === '') {
        showMessage('Enter the customer name', 'error');
        return;
    }
    if (phone !== '' && !/^[0-9]{10}$/.test(phone)) {
        showMessage('Phone must be exactly 10 digits', 'error');
        return;
    }
    try {
        const created = await request('/api/customers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customerName: name, phone: phone })
        });
        newCustName.value = '';
        newCustPhone.value = '';
        await loadCustomers(created.customerId);
        showMessage('Customer added and selected', 'success');
    } catch (error) {
        showMessage(error.message, 'error');
    }
});

addLineBtn.addEventListener('click', addLine);
discountField.addEventListener('input', refresh);
taxField.addEventListener('input', refresh);

saveBtn.addEventListener('click', async function () {
    clearMessage();

    const rows = linesBox.querySelectorAll('.bline');
    if (rows.length === 0) {
        showMessage('Add at least one product', 'error');
        return;
    }

    const items = [];
    const used = new Set();
    for (const row of rows) {
        const productId = row.querySelector('.l-product').value;
        const qty = parseInt(row.querySelector('.l-qty').value, 10);

        if (productId === '') {
            showMessage('Select a product on every line', 'error');
            return;
        }
        if (used.has(productId)) {
            showMessage('A product is added twice. Combine it into one line.', 'error');
            return;
        }
        used.add(productId);

        const product = findProduct(productId);
        if (isNaN(qty) || qty < 1) {
            showMessage('Quantity must be at least 1 on every line', 'error');
            return;
        }
        if (qty > product.stockQuantity) {
            showMessage('Quantity for "' + product.productName + '" cannot exceed the available stock (' +
                product.stockQuantity + ')', 'error');
            return;
        }
        items.push({ productId: parseInt(productId, 10), quantity: qty });
    }

    const subtotal = refresh();
    const discount = parseFloat(discountField.value);
    const rate = parseFloat(taxField.value);
    if (isNaN(discount) || discount < 0) {
        showMessage('Discount must be zero or more', 'error');
        return;
    }
    if (discount > subtotal) {
        showMessage('Discount cannot be more than the subtotal (' + money(subtotal) + ')', 'error');
        return;
    }
    if (isNaN(rate) || rate < 0 || rate > 100) {
        showMessage('GST must be between 0 and 100', 'error');
        return;
    }

    // Disable the button so a double click cannot save the bill twice
    saveBtn.disabled = true;
    try {
        const saved = await request(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerId: customerField.value === '' ? null : parseInt(customerField.value, 10),
                items: items,
                discount: discount,
                taxPercent: rate,
                paymentMode: paymentField.value
            })
        });
        showMessage('Bill #' + saved.billId + ' saved. Total: ' + money(saved.totalAmount), 'success');
        await loadProducts();
        resetForm();
        await loadBills();
        showInvoice(saved);
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        saveBtn.disabled = false;
    }
});

(async function init() {
    try {
        await loadCustomers();
        await loadProducts();
        addLine();
        refresh();
        await loadBills();
    } catch (error) {
        showMessage(error.message, 'error');
    }
})();