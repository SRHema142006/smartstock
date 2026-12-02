const API = '/api/suppliers';

const form = document.getElementById('supplierForm');
const idField = document.getElementById('supplierId');
const nameField = document.getElementById('supplierName');
const phoneField = document.getElementById('phone');
const emailField = document.getElementById('email');
const addressField = document.getElementById('address');
const formTitle = document.getElementById('formTitle');
const cancelBtn = document.getElementById('cancelBtn');
const tableBody = document.getElementById('supplierTable');
const searchField = document.getElementById('search');
const messageBox = document.getElementById('message');

let allSuppliers = [];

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
    allSuppliers = await request(API);
    renderTable();
}

function renderTable() {
    const term = searchField.value.trim().toLowerCase();
    const suppliers = allSuppliers.filter(function (s) {
        return s.supplierName.toLowerCase().includes(term) ||
            (s.phone && s.phone.includes(term));
    });

    tableBody.innerHTML = '';
    if (suppliers.length === 0) {
        const row = tableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 6;
        cell.textContent = 'No suppliers found';
        return;
    }

    suppliers.forEach(function (s) {
        const row = tableBody.insertRow();
        row.insertCell().textContent = s.supplierId;
        row.insertCell().textContent = s.supplierName;
        row.insertCell().textContent = s.phone || '';
        row.insertCell().textContent = s.email || '';
        row.insertCell().textContent = s.address || '';

        const actionCell = row.insertCell();
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'edit';
        editBtn.addEventListener('click', function () { startEdit(s); });

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'danger';
        deleteBtn.style.marginLeft = '6px';
        deleteBtn.addEventListener('click', function () { removeSupplier(s); });

        actionCell.appendChild(editBtn);
        actionCell.appendChild(deleteBtn);
    });
}

function startEdit(s) {
    clearMessage();
    idField.value = s.supplierId;
    nameField.value = s.supplierName;
    phoneField.value = s.phone || '';
    emailField.value = s.email || '';
    addressField.value = s.address || '';
    formTitle.textContent = 'Edit Supplier';
    cancelBtn.style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    nameField.focus();
}

function resetForm() {
    form.reset();
    idField.value = '';
    formTitle.textContent = 'Add Supplier';
    cancelBtn.style.display = 'none';
}

async function removeSupplier(s) {
    if (!confirm('Delete supplier "' + s.supplierName + '"?')) {
        return;
    }
    try {
        await request(API + '/' + s.supplierId, { method: 'DELETE' });
        showMessage('Supplier deleted', 'success');
        await loadSuppliers();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

form.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearMessage();

    const name = nameField.value.trim();
    const phone = phoneField.value.trim();
    if (name === '') {
        showMessage('Supplier name is required', 'error');
        return;
    }
    if (phone !== '' && !/^[0-9]{10}$/.test(phone)) {
        showMessage('Phone must be exactly 10 digits', 'error');
        return;
    }

    const body = JSON.stringify({
        supplierName: name,
        phone: phone,
        email: emailField.value.trim(),
        address: addressField.value.trim()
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
        showMessage(isEdit ? 'Supplier updated' : 'Supplier added', 'success');
        resetForm();
        await loadSuppliers();
    } catch (error) {
        showMessage(error.message, 'error');
    }
});

cancelBtn.addEventListener('click', function () {
    resetForm();
    clearMessage();
});

searchField.addEventListener('input', renderTable);

loadSuppliers().catch(function (error) {
    showMessage(error.message, 'error');
});