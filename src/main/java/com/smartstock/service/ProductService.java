package com.smartstock.service;

import com.smartstock.dto.ProductRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.CategoryRepository;
import com.smartstock.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository,
                          CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    public List<Product> getAll() {
        return productRepository.findAll(Sort.by("productName"));
    }

    public Product getById(Integer id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    @Transactional
    public Product create(ProductRequest request) {
        String barcode = clean(request.getBarcode());
        if (barcode != null && productRepository.existsByBarcode(barcode)) {
            throw new ConflictException("Barcode '" + barcode + "' already exists");
        }
        Product product = new Product();
        apply(product, request, barcode);
        product.setActive(true);
        return productRepository.save(product);
    }

    @Transactional
    public Product update(Integer id, ProductRequest request) {
        Product product = getById(id);
        String barcode = clean(request.getBarcode());
        if (barcode != null && productRepository.existsByBarcodeAndProductIdNot(barcode, id)) {
            throw new ConflictException("Barcode '" + barcode + "' already exists");
        }
        apply(product, request, barcode);
        return productRepository.save(product);
    }

    @Transactional
    public Product setActive(Integer id, boolean active) {
        Product product = getById(id);
        product.setActive(active);
        return productRepository.save(product);
    }

    // Copies request values onto the product. Stock is NEVER touched here.
    private void apply(Product product, ProductRequest request, String barcode) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        product.setProductName(request.getProductName().trim());
        product.setBarcode(barcode);
        product.setCategory(category);
        product.setCostPrice(request.getCostPrice());
        product.setSellingPrice(request.getSellingPrice());
        product.setReorderLevel(request.getReorderLevel());
        product.setExpiryDate(request.getExpiryDate());
    }

    private String clean(String text) {
        if (text == null || text.trim().isEmpty()) {
            return null;
        }
        return text.trim();
    }
}