const statsBox = document.getElementById('stats');
const barsBox = document.getElementById('bars');
const messageBox = document.getElementById('message');

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = 'message ' + type;
}

function money(value) {
    return Number(value).toFixed(2);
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

function dateString(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
}

function renderStats(s) {
    statsBox.innerHTML = '';
    const cards = [
        { label: 'Active Products', value: s.totalProducts, css: '' },
        { label: "Today's Sales", value: money(s.todaySales), css: 'good' },
        { label: "Today's Bills", value: s.todayBills, css: 'good' },
        { label: 'This Month Sales', value: money(s.monthSales), css: 'good' },
        { label: 'Inventory Value (at cost)', value: money(s.inventoryValue), css: '' },
        { label: 'Low Stock Items', value: s.lowStockCount, css: s.lowStockCount > 0 ? 'danger' : '' },
        { label: 'Expiring Soon', value: s.expiringSoonCount, css: s.expiringSoonCount > 0 ? 'warn' : '' },
        { label: 'Expired Items', value: s.expiredCount, css: s.expiredCount > 0 ? 'danger' : '' }
    ];
    cards.forEach(function (c) {
        const card = el('div', null, 'stat ' + c.css);
        card.appendChild(el('div', c.label, 'label'));
        card.appendChild(el('div', c.value, 'value'));
        statsBox.appendChild(card);
    });
}

function renderBars(recentSales) {
    barsBox.innerHTML = '';
    const byDate = {};
    recentSales.forEach(function (r) { byDate[r.saleDate] = Number(r.totalSales); });

    const days = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push({ key: dateString(d), label: String(d.getDate()).padStart(2, '0') + '/' +
                String(d.getMonth() + 1).padStart(2, '0') });
    }
    let max = 0;
    days.forEach(function (d) {
        d.amount = byDate[d.key] || 0;
        if (d.amount > max) { max = d.amount; }
    });

    days.forEach(function (d) {
        const col = el('div', null, 'bar-col');
        col.appendChild(el('div', d.amount > 0 ? money(d.amount) : '', 'bar-amount'));
        const bar = el('div', null, 'bar');
        bar.style.height = max > 0 ? Math.round((d.amount / max) * 130) + 'px' : '2px';
        col.appendChild(bar);
        col.appendChild(el('div', d.label, 'bar-label'));
        barsBox.appendChild(col);
    });
}

function renderTable(tbodyId, rows, columns, emptyText) {
    const tbody = document.getElementById(tbodyId);
    tbody.innerHTML = '';
    if (rows.length === 0) {
        const row = tbody.insertRow();
        row.className = 'ok-row';
        const cell = row.insertCell();
        cell.colSpan = columns.length;
        cell.textContent = emptyText;
        return;
    }
    rows.forEach(function (r) {
        const row = tbody.insertRow();
        columns.forEach(function (c) {
            const cell = row.insertCell();
            const value = c.format ? c.format(r) : r[c.key];
            if (value instanceof Node) {
                cell.appendChild(value);
            } else {
                cell.textContent = value;
            }
        });
    });
}

function badge(text, css) {
    return el('span', text, 'badge ' + css);
}

async function load() {
    try {
        const response = await fetch('/api/reports/dashboard');
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Could not load the dashboard');
        }

        renderStats(data.summary);
        renderBars(data.recentSales);

        renderTable('lowStockTable', data.lowStock, [
            { key: 'productName' },
            { key: 'categoryName' },
            { key: 'stockQuantity' },
            { key: 'reorderLevel' },
            { format: function (r) {
                    return r.stockQuantity === 0 ? badge('Out of stock', 'expired') : badge('Low', 'soon');
                } }
        ], 'No low stock items. All good.');

        renderTable('expiringTable', data.expiringSoon, [
            { key: 'productName' },
            { key: 'expiryDate' },
            { format: function (r) { return badge(r.daysLeft + ' days', 'soon'); } },
            { key: 'stockQuantity' }
        ], 'Nothing is expiring in the next 30 days.');

        renderTable('expiredTable', data.expired, [
            { key: 'productName' },
            { key: 'expiryDate' },
            { format: function (r) { return badge(r.daysExpired + ' days ago', 'expired'); } },
            { key: 'stockQuantity' }
        ], 'No expired stock.');

        renderTable('topTable', data.topProducts, [
            { key: 'productName' },
            { key: 'unitsSold' },
            { format: function (r) { return money(r.revenue); } }
        ], 'No sales yet.');
    } catch (error) {
        showMessage(error.message, 'error');
    }
}

load();