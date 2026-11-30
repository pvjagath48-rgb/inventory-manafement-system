package com.inventory.service;

import com.inventory.dto.PageResponse;
import com.inventory.dto.SupplierDtos.*;
import com.inventory.entity.Supplier;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseRepository;
import com.inventory.repository.SupplierRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class SupplierService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "supplierName", "companyName", "email", "createdAt");

    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final PurchaseRepository purchaseRepository;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public SupplierService(
        SupplierRepository supplierRepository,
        ProductRepository productRepository,
        PurchaseRepository purchaseRepository,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.purchaseRepository = purchaseRepository;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<SupplierResponse> getSuppliers(String search, int page, int size, String sortBy, String sortDir) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "companyName");
        return PageResponse.from(supplierRepository.searchSuppliers(search, pageable), mapper::toSupplierResponse);
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> getAllSuppliers() {
        return supplierRepository.findAll(Sort.by(Sort.Direction.ASC, "companyName")).stream()
            .map(mapper::toSupplierResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public SupplierResponse getSupplierById(Long id) {
        return mapper.toSupplierResponse(findSupplier(id));
    }

    @Transactional
    public SupplierResponse createSupplier(SupplierRequest request) {
        String email = request.email().trim().toLowerCase();
        if (supplierRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A supplier with email '" + email + "' already exists.");
        }
        Supplier supplier = new Supplier();
        applyFields(supplier, request, email);
        return mapper.toSupplierResponse(supplierRepository.save(supplier));
    }

    @Transactional
    public SupplierResponse updateSupplier(Long id, SupplierRequest request) {
        Supplier supplier = findSupplier(id);
        String email = request.email().trim().toLowerCase();
        if (supplierRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new DuplicateResourceException("A supplier with email '" + email + "' already exists.");
        }
        applyFields(supplier, request, email);
        return mapper.toSupplierResponse(supplierRepository.save(supplier));
    }

    @Transactional
    public void deleteSupplier(Long id) {
        Supplier supplier = findSupplier(id);
        if (productRepository.existsBySupplierId(id) || purchaseRepository.existsBySupplierId(id)) {
            throw new BadRequestException("Cannot delete supplier '" + supplier.getCompanyName() + "' because products or purchases reference it.");
        }
        supplierRepository.delete(supplier);
    }

    public Supplier findSupplier(Long id) {
        return supplierRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with ID: " + id));
    }

    private void applyFields(Supplier supplier, SupplierRequest request, String email) {
        supplier.setSupplierName(request.supplierName().trim());
        supplier.setCompanyName(request.companyName().trim());
        supplier.setEmail(email);
        supplier.setPhone(request.phone().trim());
        supplier.setAddress(request.address().trim());
        supplier.setGstNumber(validationHelper.blankToNull(request.gstNumber()));
    }
}
