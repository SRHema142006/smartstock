USE smartstock_db;

CREATE OR REPLACE VIEW v_low_stock AS
SELECT p.product_id, p.product_name, c.category_name,
       p.stock_quantity, p.reorder_level
FROM products p
JOIN categories c ON c.category_id = p.category_id
WHERE p.is_active = TRUE AND p.stock_quantity <= p.reorder_level;

CREATE OR REPLACE VIEW v_expiring_soon AS
SELECT p.product_id, p.product_name, p.expiry_date, p.stock_quantity,
       DATEDIFF(p.expiry_date, CURDATE()) AS days_left
FROM products p
WHERE p.expiry_date IS NOT NULL
  AND p.stock_quantity > 0
  AND p.expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY);

CREATE OR REPLACE VIEW v_expired_stock AS
SELECT p.product_id, p.product_name, p.expiry_date, p.stock_quantity,
       DATEDIFF(CURDATE(), p.expiry_date) AS days_expired
FROM products p
WHERE p.expiry_date IS NOT NULL
  AND p.stock_quantity > 0
  AND p.expiry_date < CURDATE();

CREATE OR REPLACE VIEW v_daily_sales AS
SELECT DATE(bill_date) AS sale_date,
       COUNT(*)          AS total_bills,
       SUM(total_amount) AS total_sales
FROM bills
GROUP BY DATE(bill_date);

CREATE OR REPLACE VIEW v_top_selling_products AS
SELECT p.product_id, p.product_name,
       SUM(bi.quantity)   AS units_sold,
       SUM(bi.line_total) AS revenue
FROM bill_items bi
JOIN products p ON p.product_id = bi.product_id
GROUP BY p.product_id, p.product_name
ORDER BY units_sold DESC;