package com.smartstock.service;

import com.smartstock.dto.BillItemRequest;
import com.smartstock.dto.BillRequest;
import com.smartstock.dto.BillResponse;
import com.smartstock.entity.Bill;
import com.smartstock.entity.BillItem;
import com.smartstock.entity.Customer;
import com.smartstock.entity.Product;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.BillRepository;
import com.smartstock.repository.CustomerRepository;
import com.smartstock.repository.ProductRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class BillService {

    private final BillRepository billRepository;
    private final CustomerRepository customerRepository;
    private final ProductRepository productRepository;
    private final CurrentUserService currentUserService;

    @PersistenceContext
    private EntityManager entityManager;

    public BillService(BillRepository billRepository,
                       CustomerRepository customerRepository,
                       ProductRepository productRepository,
                       CurrentUserService currentUserService) {
        this.billRepository = billRepository;
        this.customerRepository = customerRepository;
        this.productRepository = productRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<BillResponse> getAll() {
        List<BillResponse> result = new ArrayList<>();
        for (Bill bill : billRepository.findAllByOrderByBillDateDescBillIdDesc()) {
            result.add(toResponse(bill));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public BillResponse getById(Integer id) {
        Bill bill = billRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found"));
        return toResponse(bill);
    }

    // One transaction: if any item fails, the bill, its items and every stock change are undone.
    @Transactional
    public BillResponse create(BillRequest request) {
        Customer customer = null;
        if (request.customerId() != null) {
            customer = customerRepository.findById(request.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        }

        Bill bill = new Bill();
        bill.setCustomer(customer);
        // The bill is recorded under the user who is logged in right now
        bill.setUserId(currentUserService.getCurrentUserId());
        bill.setPaymentMode(request.paymentMode());

        BigDecimal subtotal = BigDecimal.ZERO;
        Set<Integer> seenProducts = new HashSet<>();
        LocalDate today = LocalDate.now();

        for (BillItemRequest line : request.items()) {
            Product product = productRepository.findById(line.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            String name = product.getProductName();

            if (!seenProducts.add(product.getProductId())) {
                throw new ConflictException("'" + name + "' is added more than once. Combine it into one line.");
            }
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new ConflictException("'" + name + "' is inactive and cannot be sold");
            }
            if (product.getExpiryDate() != null && product.getExpiryDate().isBefore(today)) {
                throw new ConflictException("'" + name + "' is expired and cannot be sold");
            }
            if (product.getStockQuantity() < line.quantity()) {
                throw new ConflictException("Not enough stock for '" + name
                        + "'. Available: " + product.getStockQuantity());
            }

            // The price always comes from the database, never from the browser
            BigDecimal unitPrice = product.getSellingPrice();
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(line.quantity())));

            BillItem item = new BillItem();
            item.setBill(bill);
            item.setProduct(product);
            item.setQuantity(line.quantity());
            item.setUnitPrice(unitPrice);
            bill.getItems().add(item);
        }

        BigDecimal discount = request.discount().setScale(2, RoundingMode.HALF_UP);
        if (discount.compareTo(subtotal) > 0) {
            throw new ConflictException("Discount cannot be more than the bill subtotal (" + subtotal + ")");
        }
        BigDecimal tax = subtotal.subtract(discount)
                .multiply(request.taxPercent())
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        bill.setDiscount(discount);
        bill.setTax(tax);

        try {
            // Saves the bill and its items. The MySQL triggers then check and lower the stock.
            billRepository.saveAndFlush(bill);
        } catch (RuntimeException ex) {
            throw translate(ex);
        }
        // Re-read the row to get the totals the database calculated
        entityManager.refresh(bill);
        return toResponse(bill);
    }

    // Turns a MySQL trigger error (SQLSTATE 45000) into a friendly message
    private RuntimeException translate(RuntimeException ex) {
        Throwable cause = ex;
        while (cause != null) {
            if (cause instanceof SQLException sql && "45000".equals(sql.getSQLState())) {
                return new ConflictException(sql.getMessage());
            }
            cause = cause.getCause();
        }
        return ex;
    }

    private BillResponse toResponse(Bill bill) {
        List<BillResponse.Item> items = new ArrayList<>();
        for (BillItem item : bill.getItems()) {
            items.add(new BillResponse.Item(
                    item.getProduct().getProductName(),
                    item.getQuantity(),
                    item.getUnitPrice(),
                    item.getLineTotal()));
        }
        String customerName = bill.getCustomer() == null
                ? "Walk-in customer" : bill.getCustomer().getCustomerName();
        return new BillResponse(
                bill.getBillId(),
                customerName,
                bill.getBillDate(),
                bill.getPaymentMode(),
                bill.getSubtotal(),
                bill.getDiscount(),
                bill.getTax(),
                bill.getTotalAmount(),
                items);
    }
}