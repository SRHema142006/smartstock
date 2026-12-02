package com.smartstock.service;

import com.smartstock.dto.PurchaseItemRequest;
import com.smartstock.dto.PurchaseRequest;
import com.smartstock.dto.PurchaseResponse;
import com.smartstock.entity.Product;
import com.smartstock.entity.Purchase;
import com.smartstock.entity.PurchaseItem;
import com.smartstock.entity.Supplier;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.ProductRepository;
import com.smartstock.repository.PurchaseRepository;
import com.smartstock.repository.SupplierRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final CurrentUserService currentUserService;

    @PersistenceContext
    private EntityManager entityManager;

    public PurchaseService(PurchaseRepository purchaseRepository,
                           SupplierRepository supplierRepository,
                           ProductRepository productRepository,
                           CurrentUserService currentUserService) {
        this.purchaseRepository = purchaseRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponse> getAll() {
        List<PurchaseResponse> result = new ArrayList<>();
        for (Purchase purchase : purchaseRepository.findAllByOrderByPurchaseDateDescPurchaseIdDesc()) {
            result.add(toResponse(purchase));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public PurchaseResponse getById(Integer id) {
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase not found"));
        return toResponse(purchase);
    }

    // One transaction: if anything fails, the purchase, its items and the stock changes are all undone.
    @Transactional
    public PurchaseResponse create(PurchaseRequest request) {
        Supplier supplier = supplierRepository.findById(request.supplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));

        Purchase purchase = new Purchase();
        purchase.setSupplier(supplier);
        // The purchase is recorded under the user who is logged in right now
        purchase.setUserId(currentUserService.getCurrentUserId());

        Set<Integer> seenProducts = new HashSet<>();
        for (PurchaseItemRequest line : request.items()) {
            Product product = productRepository.findById(line.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

            if (!seenProducts.add(product.getProductId())) {
                throw new ConflictException("'" + product.getProductName()
                        + "' is added more than once. Combine it into one line.");
            }
            if (!Boolean.TRUE.equals(product.getActive())) {
                throw new ConflictException("'" + product.getProductName() + "' is inactive");
            }
            if (line.expiryDate() != null) {
                if (line.expiryDate().isBefore(LocalDate.now())) {
                    throw new ConflictException("Expiry date for '" + product.getProductName()
                            + "' cannot be in the past");
                }
                product.setExpiryDate(line.expiryDate());
            }

            PurchaseItem item = new PurchaseItem();
            item.setPurchase(purchase);
            item.setProduct(product);
            item.setQuantity(line.quantity());
            item.setUnitCost(line.unitCost());
            purchase.getItems().add(item);
        }

        // Saves the purchase and its items. The MySQL trigger then updates stock and the total.
        purchaseRepository.saveAndFlush(purchase);
        // Re-read the row so we also get the total and line totals the database calculated
        entityManager.refresh(purchase);
        return toResponse(purchase);
    }

    private PurchaseResponse toResponse(Purchase purchase) {
        List<PurchaseResponse.Item> items = new ArrayList<>();
        for (PurchaseItem item : purchase.getItems()) {
            items.add(new PurchaseResponse.Item(
                    item.getProduct().getProductName(),
                    item.getQuantity(),
                    item.getUnitCost(),
                    item.getLineTotal()));
        }
        return new PurchaseResponse(
                purchase.getPurchaseId(),
                purchase.getSupplier().getSupplierName(),
                purchase.getPurchaseDate(),
                purchase.getTotalAmount(),
                items);
    }
}