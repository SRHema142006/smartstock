USE smartstock_db;
INSERT INTO bills (customer_id, user_id, discount, tax) VALUES (1, 1, 0, 0);
INSERT INTO bill_items (bill_id, product_id, quantity, unit_price) VALUES (1, 1, 2, 95.00);