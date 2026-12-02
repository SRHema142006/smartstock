SELECT * FROM v_low_stock;       -- Bread Loaf, Curd 400g
SELECT * FROM v_expiring_soon;   -- Milk 500ml, Curd 400g
SELECT * FROM v_expired_stock;   -- Bread Loaf
SELECT * FROM stock_movements;   -- 7 rows, all IN
INSERT INTO bills (customer_id, user_id, discount, tax) VALUES (1, 1, 0, 0);
INSERT INTO bill_items (bill_id, product_id, quantity, unit_price) VALUES (1, 1, 2, 95.00);
SELECT product_name, stock_quantity FROM products WHERE product_id = 1;
SELECT bill_id, subtotal, total_amount FROM bills;
SELECT * FROM stock_movements WHERE reference_type = 'BILL';
SELECT COUNT(*)FROM bills;
SELECT * FROM bill_items;
SELECT p.product_name, p.stock_quantity,
       COALESCE(SUM(CASE WHEN m.movement_type='IN'  THEN m.quantity END),0) -
       COALESCE(SUM(CASE WHEN m.movement_type='OUT' THEN m.quantity END),0) AS from_log
FROM products p
LEFT JOIN stock_movements m ON m.product_id = p.product_id
WHERE p.product_id = 1
USE smartstock_db;

DELETE FROM bills WHERE bill_id > 0;
DELETE FROM stock_movements WHERE movement_type = 'OUT' AND movement_id > 0;

UPDATE products p
SET p.stock_quantity = (
    SELECT COALESCE(SUM(CASE WHEN m.movement_type='IN' THEN m.quantity ELSE -m.quantity END), 0)
    FROM stock_movements m
    WHERE m.product_id = p.product_id
)
WHERE p.product_id > 0;

ALTER TABLE bills AUTO_INCREMENT = 1;
ALTER TABLE bill_items AUTO_INCREMENT = 1;
SELECT product_id, product_name, stock_quantity FROM products;
SELECT COUNT(*) FROM bills;
SELECT COUNT(*) FROM stock_movements;
SELECT * FROM bills;
SELECT * FROM bill_items;
SELECT product_id, product_name, stock_quantity FROM products;
SELECT COUNT(*) FROM bills;
SELECT COUNT(*) FROM bill_items;
SELECT movement_type, COUNT(*), SUM(quantity) FROM stock_movements GROUP BY movement_type;
DELETE FROM bills WHERE bill_id > 0;
DELETE FROM stock_movements WHERE movement_type = 'OUT' AND movement_id > 0;
UPDATE products p
JOIN (
    SELECT product_id,
           SUM(CASE WHEN movement_type = 'IN' THEN quantity ELSE -quantity END) AS net
    FROM stock_movements
    GROUP BY product_id
) m ON m.product_id = p.product_id
SET p.stock_quantity = m.net
WHERE p.product_id > 0;
ALTER TABLE bills AUTO_INCREMENT = 1;
ALTER TABLE bill_items AUTO_INCREMENT = 1;
SELECT movement_type, COUNT(*), SUM(quantity) FROM stock_movements GROUP BY movement_type;
SELECT product_id, product_name, stock_quantity FROM products;
SELECT product_name, stock_quantity FROM products WHERE product_id = 1;
SELECT bill_id, subtotal, total_amount FROM bills;
SELECT movement_type, quantity, reference_type FROM stock_movements WHERE reference_type = 'BILL';
SELECT stock_quantity FROM products WHERE product_id = 2;
SELECT COUNT(*) FROM bills;
SELECT * FROM categories;
SELECT product_id, product_name, stock_quantity, selling_price FROM products;
SELECT * FROM suppliers
LIMIT 0, 1000;
SELECT * FROM stock_movements
 WHERE reference_type = 'PURCHASE' AND reference_id = 2;
 SELECT * FROM bills ORDER BY bill_id DESC LIMIT 3;
SELECT * FROM stock_movements WHERE reference_type = 'BILL' ORDER BY movement_id DESC;
SELECT p.product_name, p.stock_quantity,
       COALESCE(SUM(CASE WHEN m.movement_type='IN'  THEN m.quantity END),0) -
       COALESCE(SUM(CASE WHEN m.movement_type='OUT' THEN m.quantity END),0) AS from_log
FROM products p
LEFT JOIN stock_movements m ON m.product_id = p.product_id
GROUP BY p.product_id, p.product_name, p.stock_quantity;
SELECT * FROM v_daily_sales;
SELECT * FROM v_top_selling_products;
SELECT COUNT(*) FROM v_low_stock;
SELECT COUNT(*) FROM v_expiring_soon;
SELECT COUNT(*) FROM v_expired_stock;
SELECT * FROM v_daily_sales;
SELECT * FROM v_top_selling_products;
SELECT COALESCE(SUM(total_amount),0) FROM bills WHERE DATE(bill_date)=CURDATE();
SELECT * FROM v_low_stock;
USE smartstock_db;   -- use your actual database name
DESCRIBE users;
ALTER TABLE users ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

SELECT user_id, username, role, active, LENGTH(password_hash) AS len, LEFT(password_hash, 7) AS prefix FROM users;
SELECT user_id, username, role, active, LENGTH(password_hash) AS len, LEFT(password_hash, 7) AS prefix FROM users;
USE smartstock_db;
SELECT username, COUNT(*) FROM users GROUP BY username;
DESCRIBE bills;
DESCRIBE purchases;
UPDATE users SET active = 0 WHERE username='staff';
UPDATE users SET active = 1 WHERE username='staff';
SELECT bill_id, user_id, total_amount FROM bills ORDER BY bill_id DESC LIMIT 3;
SELECT purchase_id, user_id, total_amount FROM purchases ORDER BY purchase_id DESC LIMIT 3;
SELECT bill_id, user_id, total_amount FROM bills ORDER BY bill_id DESC LIMIT 3;
SELECT purchase_id, user_id, total_amount FROM purchases ORDER BY purchase_id DESC LIMIT 3;