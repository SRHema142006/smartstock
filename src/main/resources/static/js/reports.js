const REPORTS = {
    'sales-by-day': {
        title: 'Daily Sales',
        dates: true,
        note: 'Total bills and sales for each day (from the v_daily_sales view).',
        columns: [
            { key: 'saleDate', label: 'Date' },
            { key: 'totalBills', label: 'Bills', num: true, sum: true },
            { key: 'totalSales', label: 'Sales', num: true, money: true, sum: true }
        ]
    },
    'product-performance': {
        title: 'Product Performance',
        dates: true,
        note: 'Estimated profit uses the current cost price of each product.',
        columns: [
            { key: 'productName', label: 'Product' },
            { key: 'categoryName', label: 'Category' },
            { key: 'unitsSold', label: 'Units Sold', num: true, sum: true },
            { key: 'revenue', label: 'Revenue', num: true, money: true, sum: true },
            { key: 'estimatedProfit', label: 'Estimated Profit', num: true, money: true, sum: true }
        ]
    },
    'sales-by-category': {
        title: 'Sales by Category',
        dates: true,
        note: 'Revenue grouped by product category.',
        columns: [
            { key: 'categoryName', label: 'Category' },
            { key: 'bills', label: 'Bills', num: true },
            { key: 'unitsSold', label: 'Units Sold', num: true, sum: true },
            { key: 'revenue', label: 'Revenue', num: true, money: true, sum: true }
        ]
    },
    'purchases-by-supplier': {
        title: 'Purchases by Supplier',
        dates: true,
        note: 'Suppliers with no purchases in the period are shown with zero.',
        columns: [
            { key: 'supplierName', label: 'Supplier' },
            { key: 'purchases', label: 'Purchases', num: true, sum: true },
            { key: 'totalAmount', label: 'Total Amount', num: true, money: true, sum: true }
        ]
    },
    'inventory-valuation': {
        title: 'Inventory Valuation',
        dates: false,
        note: 'Current stock value of active products at cost price.',
        columns: [
            { key: 'productName', label: 'Product' },
            { key: 'categoryName', label: 'Category' },
            { key: 'stockQuantity', label: 'Stock', num: true, sum: true },
            { key: 'costPrice', label: 'Cost Price', num: true, money: true },
            { key: 'sellingPrice', label: 'Selling Price', num: true, money: true },
            { key: 'stockValue', label: 'Stock Value', num: true, money: true, sum: true }
        ]
    }
};

const typeField = document.getElementById('reportType');
const fromField = document.getElementById('fromDate');
const toField = document.getElementById('toDate');
const runBtn = document.getElementById('runBtn');
const csvBtn = document.getElementById('csvBtn');
const titleBox = document.getElementById('reportTitle');
const noteBox = document.getElementById('reportNote');
const headBox = document.getElementById('reportHead');
const bodyBox = document.getElementById('reportBody');
const footBox = document.getElementById('reportFoot');
const messageBox = document.getElementById('message');

let currentKey = null;
let currentRows = [];

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = 'message ' + type;
}

function clearMessage() {
    messageBox.className = 'message';
    messageBox.textContent = '';
}

function dateString(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
}

function formatCell(column, value) {
    if (value === null || value === undefined) {
        return '';
    }
    return column.money ? Number(value).toFixed(2) : value;
}

function updateControls() {
    const report = REPORTS[typeField.value];
    fromField.disabled = !report.dates;
    toField.disabled = !report.dates;
}

function renderReport(key, rows) {
    const report = REPORTS[key];
    titleBox.textContent = report.title;
    noteBox.textContent = report.note;
    headBox.innerHTML = '';
    bodyBox.innerHTML = '';
    footBox.innerHTML = '';

    const headRow = headBox.insertRow();
    report.columns.forEach(function (c) {
        const th = document.createElement('th');
        th.textContent = c.label;
        if (c.num) { th.className = 'num'; }
        headRow.appendChild(th);
    });

    if (rows.length === 0) {
        const row = bodyBox.insertRow();
        const cell = row.insertCell();
        cell.colSpan = report.columns.length;
        cell.textContent = 'No data for this period';
        return;
    }

    const totals = {};
    rows.forEach(function (r) {
        const row = bodyBox.insertRow();
        report.columns.forEach(function (c) {
            const cell = row.insertCell();
            cell.textContent = formatCell(c, r[c.key]);
            if (c.num) { cell.className = 'num'; }
            if (c.sum) { totals[c.key] = (totals[c.key] || 0) + Number(r[c.key] || 0); }
        });
    });

    if (report.columns.some(function (c) { return c.sum; })) {
        const footRow = footBox.insertRow();
        report.columns.forEach(function (c, index) {
            const cell = footRow.insertCell();
            if (index === 0) {
                cell.textContent = 'Total';
            } else if (c.sum) {
                cell.textContent = formatCell(c, totals[c.key]);
                cell.className = 'num';
            }
        });
    }
}

async function runReport() {
    clearMessage();
    const key = typeField.value;
    const report = REPORTS[key];

    let url = '/api/reports/' + key;
    if (report.dates) {
        if (fromField.value === '' || toField.value === '') {
            showMessage('Select both From and To dates', 'error');
            return;
        }
        if (fromField.value > toField.value) {
            showMessage('From date cannot be after To date', 'error');
            return;
        }
        url += '?from=' + fromField.value + '&to=' + toField.value;
    }

    runBtn.disabled = true;
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Could not load the report');
        }
        currentKey = key;
        currentRows = data;
        renderReport(key, data);
        csvBtn.disabled = data.length === 0;
    } catch (error) {
        showMessage(error.message, 'error');
    } finally {
        runBtn.disabled = false;
    }
}

function downloadCsv() {
    if (!currentKey || currentRows.length === 0) {
        return;
    }
    const report = REPORTS[currentKey];
    const escape = function (value) {
        return '"' + String(value === null || value === undefined ? '' : value).replace(/"/g, '""') + '"';
    };
    const lines = [report.columns.map(function (c) { return escape(c.label); }).join(',')];
    currentRows.forEach(function (r) {
        lines.push(report.columns.map(function (c) { return escape(formatCell(c, r[c.key])); }).join(','));
    });

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = currentKey + '.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}

Object.keys(REPORTS).forEach(function (key) {
    typeField.add(new Option(REPORTS[key].title, key));
});

const today = new Date();
const start = new Date();
start.setDate(today.getDate() - 29);
toField.value = dateString(today);
fromField.value = dateString(start);

typeField.addEventListener('change', updateControls);
runBtn.addEventListener('click', runReport);
csvBtn.addEventListener('click', downloadCsv);

updateControls();
runReport();