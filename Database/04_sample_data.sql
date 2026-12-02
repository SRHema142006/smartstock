USE smartstock_db;

INSERT INTO users (username, password_hash, full_name, role)
VALUES ('admin', 'TEMP_CHANGE_IN_AUTH_PHASE', 'Shop Admin', 'ADMIN');

INSERT INTO categories (category_name) VALUES
('Grocery'), ('Oils'), ('Dairy'), ('Snacks'), ('Bakery'), ('Household');

INSERT INTO suppliers (supplier_name, phone) VALUES
('Sri Ganesh Traders', '9876543210'),
('Fresh Dairy Agency', '9876501234');

INSERT INTO customers (customer_name, phone) VALUES
('Ramesh Kumar', '9000000001');

INSERT INTO products
(product_name, category_id, cost_price, selling_price, reorder_level, expiry_date) VALUES
('Basmati Rice 1kg', 1,  80.00,  95.00, 10, DATE_ADD(CURDATE(), INTERVAL 300 DAY)),
('Sunflower Oil 1L',  2, 120.00, 140.00, 10, DATE_ADD(CURDATE(), INTERVAL 200 DAY)),
('Milk 500ml',        3,  22.00,  26.00, 20, DATE_ADD(CURDATE(), INTERVAL 3 DAY)),
('Biscuits Pack',     4,   8.00,  10.00, 20, DATE_ADD(CURDATE(), INTERVAL 90 DAY)),
('Bread Loaf',        5,  25.00,  30.00,  5, DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
('Steel Plate',       6,  60.00,  80.00,  5, NULL),
('Curd 400g',         3,  30.00,  38.00, 10, DATE_ADD(CURDATE(), INTERVAL 10 DAY));

INSERT INTO purchases (supplier_id, user_id) VALUES (1, 1);

INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost) VALUES
(1, 1, 50,  80.00),
(1, 2, 30, 120.00),
(1, 3, 40,  22.00),
(1, 4, 100,  8.00),
(1, 5,  3,  25.00),
(1, 6, 20,  60.00),
(1, 7,  8,  30.00);