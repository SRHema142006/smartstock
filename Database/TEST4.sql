USE smartstock_db;
START TRANSACTION;
INSERT INTO bills (customer_id, user_id) VALUES (1, 1);
INSERT INTO bill_items (bill_id, product_id, quantity, unit_price) VALUES (LAST_INSERT_ID(), 2, 5, 140.00);
ROLLBACK;