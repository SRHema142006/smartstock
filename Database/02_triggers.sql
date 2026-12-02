USE smartstock_db;

DROP TRIGGER IF EXISTS trg_purchase_items_after_insert;
DROP TRIGGER IF EXISTS trg_bill_items_before_insert;
DROP TRIGGER IF EXISTS trg_bill_items_after_insert;

DELIMITER $$

-- Stock IN: runs after a purchase item is saved
CREATE TRIGGER trg_purchase_items_after_insert
AFTER INSERT ON purchase_items
FOR EACH ROW
BEGIN
    UPDATE products
       SET stock_quantity = stock_quantity + NEW.quantity
     WHERE product_id = NEW.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id)
    VALUES (NEW.product_id, 'IN', NEW.quantity, 'PURCHASE', NEW.purchase_id);

    UPDATE purchases
       SET total_amount = (SELECT COALESCE(SUM(line_total), 0)
                             FROM purchase_items
                            WHERE purchase_id = NEW.purchase_id)
     WHERE purchase_id = NEW.purchase_id;
END$$

-- Validation: runs BEFORE a bill item is saved
CREATE TRIGGER trg_bill_items_before_insert
BEFORE INSERT ON bill_items
FOR EACH ROW
BEGIN
    DECLARE v_stock  INT;
    DECLARE v_expiry DATE;
    DECLARE v_active BOOLEAN;

    SELECT stock_quantity, expiry_date, is_active
      INTO v_stock, v_expiry, v_active
      FROM products
     WHERE product_id = NEW.product_id
       FOR UPDATE;

    IF v_stock IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Product not found';
    END IF;
    IF v_active = FALSE THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Product is inactive';
    END IF;
    IF v_expiry IS NOT NULL AND v_expiry < CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot sell expired product';
    END IF;
    IF v_stock < NEW.quantity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock';
    END IF;
END$$

-- Stock OUT: runs after a bill item is saved
CREATE TRIGGER trg_bill_items_after_insert
AFTER INSERT ON bill_items
FOR EACH ROW
BEGIN
    UPDATE products
       SET stock_quantity = stock_quantity - NEW.quantity
     WHERE product_id = NEW.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference_type, reference_id)
    VALUES (NEW.product_id, 'OUT', NEW.quantity, 'BILL', NEW.bill_id);

    UPDATE bills
       SET subtotal = (SELECT COALESCE(SUM(line_total), 0)
                         FROM bill_items
                        WHERE bill_id = NEW.bill_id),
           total_amount = subtotal - discount + tax
     WHERE bill_id = NEW.bill_id;
END$$

DELIMITER ;