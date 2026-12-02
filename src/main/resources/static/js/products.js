const API = '/api/products';
const CATEGORY_API = '/api/categories';

const form = document.getElementById('productForm');
const idField = document.getElementById('productId');
const nameField = document.getElementById('productName');
const barcodeField = document.getElementById('barcode');
const categoryField = document.getElementById('categoryId');
const expiryField = document.getElementById('expiryDate');
const costField = document.getElementById('costPrice');
const priceField = document.getElementById('sellingPrice');
const reorderField = document.getElementById('reorderLevel');
const formTitle = document.getElementById('formTitle');
const cancelBtn = document.getElementById('cancelBtn');
const tableBody = document.getElementById('productTable');
const searchField = document.getElementById('search');
const messageBox = document.getElementById('message');

let allProducts = [];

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

function daysUntil(dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(dateString + 'T00:00:00');
    return Math.round((expiry - today) / 86400000);
}

function makeBadge(text, cssClass) {
    const span = document.createElement('span');
    span.className = 'badge ' + cssClass;
    span.textContent = text;
    return span;
}

async function loadCategories() {
    const categories = await request(CATEGORY_API);
    categoryField.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '-- Select category --';
    categoryField.appendChild(placeholder);
    categories.forEach(function (c) {
        const option = document.createElement('option');
        option.value = c.categoryId;
        option.textContent = c.categoryName;
        categoryField.appendChild(option);
    });
}

async function loadProducts() {
    allProducts = await request(API);
    renderTable();
}

function renderTable() {
    const term = searchField.value.trim().toLowerCase();
    const products = allProducts.filter(function (p) {
        return p.productName.toLowerCase().includes(term) ||
            (p.barcode && p.barcode.toLowerCase().includes(term));
    });

    tableBody.innerHTML = '';
    if (products.length === 0) {
        const row = tableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 11;
        cell.textContent = 'No products found';
        return;
    }

    products.forEach(function (p) {
        const row = tableBody.insertRow();
        if (!p.active) {
            row.className = 'inactive-row';
        } else if (p.stockQuantity <= p.reorderLevel) {
            row.className = 'low';
        }

        row.insertCell().textContent = p.productId;
        row.insertCell().textContent = p.productName;
        row.insertCell().textContent = p.barcode || '';
        row.insertCell().textContent = p.category.categoryName;
        row.insertCell().textContent = Number(p.costPrice).toFixed(2);
        row.insertCell().textContent = Number(p.sellingPrice).toFixed(2);
        row.insertCell().textContent = p.stockQuantity;
        row.insertCell().textContent = p.reorderLevel;

        const expiryCell = row.insertCell();
        if (p.expiryDate) {
            const days = daysUntil(p.expiryDate);
            expiryCell.textContent = p.expiryDate + ' ';
            if (days < 0) {
                expiryCell.appendChild(makeBadge('Expired', 'expired'));
            } else if (days <= 30) {
                expiryCell.appendChild(makeBadge(days + ' days left', 'soon'));
            }
        } else {
            expiryCell.textContent = '-';
        }

        const statusCell = row.insertCell();
        statusCell.appendChild(p.active ? makeBadge('Active', 'ok') : makeBadge('Inactive', 'inactive'));

        const actionCell = row.insertCell();
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'edit';
        editBtn.addEventListener('click', function () { startEdit(p); });

        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = p.active ? 'Deactivate' : 'Activate';
        toggleBtn.className = p.active ? 'danger' : 'secondary';
        toggleBtn.style.marginLeft = '6px';
        toggleBtn.addEventListener('click', function () { toggleStatus(p); });

        actionCell.appendChild(editBtn);
        actionCell.appendChild(toggleBtn);
    });
}

function startEdit(p) {
    clearMessage();
    idField.value = p.productId;
    nameField.value = p.productName;
    barcodeField.value = p.barcode || '';
    categoryField.value = p.category.categoryId;
    expiryField.value = p.expiryDate || '';
    costField.value = p.costPrice;
    priceField.value = p.sellingPrice;
    reorderField.value = p.reorderLevel;
    formTitle.textContent = 'Edit Product';
    cancelBtn.style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    nameField.focus();
}

function resetForm() {
    form.reset();
    idField.value = '';
    reorderField.value = 10;
    formTitle.textContent = 'Add Product';
    cancelBtn.style.display = 'none';
}

async function toggleStatus(p) {
    const makeActive = !p.active;
    const question = makeActive
        ? 'Activate "' + p.productName + '"?'
        : 'Deactivate "' + p.productName + '"? It can no longer be billed.';
    if (!confirm(question)) {
        return;
    }
    try {
        await request(API + '/' + p.productId + '/status?active=' + makeActive, { method: 'PATCH' });
        showMessage(makeActive ? 'Product activated' : 'Product deactivated', 'success');
        await loadProducts();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

form.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearMessage();

    const name = nameField.value.trim();
    if (name === '') {
        showMessage('Product name is required', 'error');
        return;
    }
    if (categoryField.value === '') {
        showMessage('Please select a category', 'error');
        return;
    }
    const cost = parseFloat(costField.value);
    const price = parseFloat(priceField.value);
    const reorder = parseInt(reorderField.value, 10);
    if (isNaN(cost) || cost < 0 || isNaN(price) || price < 0) {
        showMessage('Prices must be zero or more', 'error');
        return;
    }
    if (isNaN(reorder) || reorder < 0) {
        showMessage('Reorder level must be zero or more', 'error');
        return;
    }

    const body = JSON.stringify({
        productName: name,
        barcode: barcodeField.value.trim(),
        categoryId: parseInt(categoryField.value, 10),
        costPrice: cost,
        sellingPrice: price,
        reorderLevel: reorder,
        expiryDate: expiryField.value === '' ? null : expiryField.value
    });

    const isEdit = idField.value !== '';
    const url = isEdit ? API + '/' + idField.value : API;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        await request(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: body
        });
        showMessage(isEdit ? 'Product updated' : 'Product added', 'success');
        resetForm();
        await loadProducts();
    } catch (error) {
        showMessage(error.message, 'error');
    }
});

cancelBtn.addEventListener('click', function () {
    resetForm();
    clearMessage();
});

searchField.addEventListener('input', renderTable);

(async function init() {
    try {
        await loadCategories();
        await loadProducts();
    } catch (error) {
        showMessage(error.message, 'error');
    }
})();