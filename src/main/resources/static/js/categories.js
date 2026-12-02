const API = '/api/categories';

const form = document.getElementById('categoryForm');
const idField = document.getElementById('categoryId');
const nameField = document.getElementById('categoryName');
const descField = document.getElementById('description');
const formTitle = document.getElementById('formTitle');
const cancelBtn = document.getElementById('cancelBtn');
const tableBody = document.getElementById('categoryTable');
const messageBox = document.getElementById('message');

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

async function loadCategories() {
    try {
        const categories = await request(API);
        tableBody.innerHTML = '';
        if (categories.length === 0) {
            const row = tableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 4;
            cell.textContent = 'No categories yet';
            return;
        }
        categories.forEach(function (c) {
            const row = tableBody.insertRow();
            row.insertCell().textContent = c.categoryId;
            row.insertCell().textContent = c.categoryName;
            row.insertCell().textContent = c.description || '';

            const actionCell = row.insertCell();
            const editBtn = document.createElement('button');
            editBtn.textContent = 'Edit';
            editBtn.className = 'edit';
            editBtn.addEventListener('click', function () { startEdit(c); });

            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.className = 'danger';
            deleteBtn.style.marginLeft = '6px';
            deleteBtn.addEventListener('click', function () { removeCategory(c); });

            actionCell.appendChild(editBtn);
            actionCell.appendChild(deleteBtn);
        });
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

function startEdit(category) {
    clearMessage();
    idField.value = category.categoryId;
    nameField.value = category.categoryName;
    descField.value = category.description || '';
    formTitle.textContent = 'Edit Category';
    cancelBtn.style.display = 'inline-block';
    nameField.focus();
}

function resetForm() {
    form.reset();
    idField.value = '';
    formTitle.textContent = 'Add Category';
    cancelBtn.style.display = 'none';
}

async function removeCategory(category) {
    if (!confirm('Delete category "' + category.categoryName + '"?')) {
        return;
    }
    try {
        await request(API + '/' + category.categoryId, { method: 'DELETE' });
        showMessage('Category deleted', 'success');
        loadCategories();
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

form.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearMessage();

    const name = nameField.value.trim();
    if (name === '') {
        showMessage('Category name is required', 'error');
        return;
    }

    const body = JSON.stringify({
        categoryName: name,
        description: descField.value.trim()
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
        showMessage(isEdit ? 'Category updated' : 'Category added', 'success');
        resetForm();
        loadCategories();
    } catch (error) {
        showMessage(error.message, 'error');
    }
});

cancelBtn.addEventListener('click', function () {
    resetForm();
    clearMessage();
});

loadCategories();