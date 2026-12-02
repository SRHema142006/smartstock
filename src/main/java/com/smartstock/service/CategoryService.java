package com.smartstock.service;

import com.smartstock.dto.CategoryRequest;
import com.smartstock.entity.Category;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.CategoryRepository;
import com.smartstock.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository categoryRepository,
                           ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    public List<Category> getAll() {
        return categoryRepository.findAll(Sort.by("categoryName"));
    }

    public Category getById(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    @Transactional
    public Category create(CategoryRequest request) {
        String name = request.getCategoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCase(name)) {
            throw new ConflictException("Category '" + name + "' already exists");
        }
        Category category = new Category();
        category.setCategoryName(name);
        category.setDescription(clean(request.getDescription()));
        return categoryRepository.save(category);
    }

    @Transactional
    public Category update(Integer id, CategoryRequest request) {
        Category category = getById(id);
        String name = request.getCategoryName().trim();
        if (categoryRepository.existsByCategoryNameIgnoreCaseAndCategoryIdNot(name, id)) {
            throw new ConflictException("Category '" + name + "' already exists");
        }
        category.setCategoryName(name);
        category.setDescription(clean(request.getDescription()));
        return categoryRepository.save(category);
    }

    @Transactional
    public void delete(Integer id) {
        Category category = getById(id);
        if (productRepository.existsByCategory_CategoryId(id)) {
            throw new ConflictException("Cannot delete: this category still has products");
        }
        categoryRepository.delete(category);
    }

    private String clean(String text) {
        if (text == null || text.trim().isEmpty()) {
            return null;
        }
        return text.trim();
    }
}
