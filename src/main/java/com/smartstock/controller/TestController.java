package com.smartstock.controller;

import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.repository.CategoryRepository;
import com.smartstock.repository.ProductRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// TEMPORARY: used only to verify Phase 4A. We delete this later.
@RestController
@RequestMapping("/api/test")
public class TestController {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public TestController(CategoryRepository categoryRepository,
                          ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return categoryRepository.findAll();
    }

    @GetMapping("/products")
    public List<Product> products() {
        return productRepository.findAll();
    }
}
