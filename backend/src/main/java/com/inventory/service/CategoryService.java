package com.inventory.service;

import com.inventory.dto.CategoryDtos.*;
import com.inventory.dto.PageResponse;
import com.inventory.entity.Category;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CategoryRepository;
import com.inventory.repository.ProductRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class CategoryService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "name", "createdAt");

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public CategoryService(
        CategoryRepository categoryRepository,
        ProductRepository productRepository,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> getCategories(String search, int page, int size, String sortBy, String sortDir) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "name");
        return PageResponse.from(categoryRepository.searchCategories(search, pageable), mapper::toCategoryResponse);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
            .map(mapper::toCategoryResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(Long id) {
        return mapper.toCategoryResponse(findCategory(id));
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Category '" + name + "' already exists.");
        }
        Category category = new Category();
        category.setName(name);
        category.setDescription(validationHelper.blankToNull(request.description()));
        return mapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = findCategory(id);
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("Category '" + name + "' already exists.");
        }
        category.setName(name);
        category.setDescription(validationHelper.blankToNull(request.description()));
        return mapper.toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = findCategory(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Cannot delete category '" + category.getName() + "' because products are assigned to it.");
        }
        categoryRepository.delete(category);
    }

    public Category findCategory(Long id) {
        return categoryRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + id));
    }
}
