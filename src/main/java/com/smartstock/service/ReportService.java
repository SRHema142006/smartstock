package com.smartstock.service;

import com.smartstock.exception.ConflictException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    private final JdbcTemplate jdbc;

    public ReportService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---------- Dashboard ----------

    public Map<String, Object> dashboard() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalProducts", jdbc.queryForObject(
                "SELECT COUNT(*) FROM products WHERE is_active = TRUE", Long.class));
        summary.put("lowStockCount", jdbc.queryForObject(
                "SELECT COUNT(*) FROM v_low_stock", Long.class));
        summary.put("expiringSoonCount", jdbc.queryForObject(
                "SELECT COUNT(*) FROM v_expiring_soon", Long.class));
        summary.put("expiredCount", jdbc.queryForObject(
                "SELECT COUNT(*) FROM v_expired_stock", Long.class));
        summary.put("todayBills", jdbc.queryForObject(
                "SELECT COUNT(*) FROM bills WHERE DATE(bill_date) = CURDATE()", Long.class));
        summary.put("todaySales", jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_amount), 0) FROM bills WHERE DATE(bill_date) = CURDATE()",
                BigDecimal.class));
        summary.put("monthSales", jdbc.queryForObject(
                "SELECT COALESCE(SUM(total_amount), 0) FROM bills "
                        + "WHERE YEAR(bill_date) = YEAR(CURDATE()) AND MONTH(bill_date) = MONTH(CURDATE())",
                BigDecimal.class));
        summary.put("inventoryValue", jdbc.queryForObject(
                "SELECT COALESCE(SUM(stock_quantity * cost_price), 0) FROM products WHERE is_active = TRUE",
                BigDecimal.class));

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("summary", summary);

        result.put("lowStock", jdbc.queryForList(
                "SELECT product_id AS productId, product_name AS productName, "
                        + "category_name AS categoryName, stock_quantity AS stockQuantity, "
                        + "reorder_level AS reorderLevel "
                        + "FROM v_low_stock ORDER BY stock_quantity ASC"));

        result.put("expiringSoon", jdbc.queryForList(
                "SELECT product_id AS productId, product_name AS productName, "
                        + "DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiryDate, "
                        + "stock_quantity AS stockQuantity, days_left AS daysLeft "
                        + "FROM v_expiring_soon ORDER BY expiry_date ASC"));

        result.put("expired", jdbc.queryForList(
                "SELECT product_id AS productId, product_name AS productName, "
                        + "DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiryDate, "
                        + "stock_quantity AS stockQuantity, days_expired AS daysExpired "
                        + "FROM v_expired_stock ORDER BY expiry_date ASC"));

        result.put("recentSales", jdbc.queryForList(
                "SELECT DATE_FORMAT(sale_date, '%Y-%m-%d') AS saleDate, "
                        + "total_bills AS totalBills, total_sales AS totalSales "
                        + "FROM v_daily_sales "
                        + "WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) "
                        + "ORDER BY sale_date ASC"));

        result.put("topProducts", jdbc.queryForList(
                "SELECT product_name AS productName, units_sold AS unitsSold, revenue "
                        + "FROM v_top_selling_products ORDER BY units_sold DESC LIMIT 5"));

        return result;
    }

    // ---------- Reports ----------

    public List<Map<String, Object>> salesByDay(LocalDate from, LocalDate to) {
        Range r = range(from, to);
        return jdbc.queryForList(
                "SELECT DATE_FORMAT(sale_date, '%Y-%m-%d') AS saleDate, "
                        + "total_bills AS totalBills, total_sales AS totalSales "
                        + "FROM v_daily_sales WHERE sale_date BETWEEN ? AND ? "
                        + "ORDER BY sale_date DESC",
                r.from(), r.to());
    }

    public List<Map<String, Object>> productPerformance(LocalDate from, LocalDate to) {
        Range r = range(from, to);
        return jdbc.queryForList(
                "SELECT p.product_name AS productName, c.category_name AS categoryName, "
                        + "SUM(bi.quantity) AS unitsSold, SUM(bi.line_total) AS revenue, "
                        + "SUM(bi.line_total - bi.quantity * p.cost_price) AS estimatedProfit "
                        + "FROM bill_items bi "
                        + "JOIN bills b ON b.bill_id = bi.bill_id "
                        + "JOIN products p ON p.product_id = bi.product_id "
                        + "JOIN categories c ON c.category_id = p.category_id "
                        + "WHERE DATE(b.bill_date) BETWEEN ? AND ? "
                        + "GROUP BY p.product_id, p.product_name, c.category_name "
                        + "ORDER BY revenue DESC",
                r.from(), r.to());
    }

    public List<Map<String, Object>> salesByCategory(LocalDate from, LocalDate to) {
        Range r = range(from, to);
        return jdbc.queryForList(
                "SELECT c.category_name AS categoryName, "
                        + "COUNT(DISTINCT b.bill_id) AS bills, "
                        + "SUM(bi.quantity) AS unitsSold, SUM(bi.line_total) AS revenue "
                        + "FROM bill_items bi "
                        + "JOIN bills b ON b.bill_id = bi.bill_id "
                        + "JOIN products p ON p.product_id = bi.product_id "
                        + "JOIN categories c ON c.category_id = p.category_id "
                        + "WHERE DATE(b.bill_date) BETWEEN ? AND ? "
                        + "GROUP BY c.category_id, c.category_name "
                        + "ORDER BY revenue DESC",
                r.from(), r.to());
    }

    public List<Map<String, Object>> purchasesBySupplier(LocalDate from, LocalDate to) {
        Range r = range(from, to);
        return jdbc.queryForList(
                "SELECT s.supplier_name AS supplierName, "
                        + "COUNT(pu.purchase_id) AS purchases, "
                        + "COALESCE(SUM(pu.total_amount), 0) AS totalAmount "
                        + "FROM suppliers s "
                        + "LEFT JOIN purchases pu ON pu.supplier_id = s.supplier_id "
                        + "AND DATE(pu.purchase_date) BETWEEN ? AND ? "
                        + "GROUP BY s.supplier_id, s.supplier_name "
                        + "ORDER BY totalAmount DESC",
                r.from(), r.to());
    }

    public List<Map<String, Object>> inventoryValuation() {
        return jdbc.queryForList(
                "SELECT p.product_name AS productName, c.category_name AS categoryName, "
                        + "p.stock_quantity AS stockQuantity, p.cost_price AS costPrice, "
                        + "p.selling_price AS sellingPrice, "
                        + "(p.stock_quantity * p.cost_price) AS stockValue "
                        + "FROM products p "
                        + "JOIN categories c ON c.category_id = p.category_id "
                        + "WHERE p.is_active = TRUE "
                        + "ORDER BY stockValue DESC");
    }

    // ---------- Helper ----------

    private record Range(java.sql.Date from, java.sql.Date to) {}

    // If no dates are given, use the last 30 days
    private Range range(LocalDate from, LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now();
        LocalDate start = from != null ? from : end.minusDays(29);
        if (start.isAfter(end)) {
            throw new ConflictException("From date cannot be after To date");
        }
        return new Range(java.sql.Date.valueOf(start), java.sql.Date.valueOf(end));
    }
}