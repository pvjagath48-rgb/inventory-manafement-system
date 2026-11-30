package com.inventory.service;

import com.inventory.dto.CustomerDtos.*;
import com.inventory.dto.PageResponse;
import com.inventory.dto.SaleDtos.SaleResponse;
import com.inventory.entity.Customer;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.CustomerRepository;
import com.inventory.repository.SaleRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class CustomerService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "name", "email", "phone", "createdAt");

    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public CustomerService(
        CustomerRepository customerRepository,
        SaleRepository saleRepository,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerResponse> getCustomers(String search, int page, int size, String sortBy, String sortDir) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "name");
        return PageResponse.from(customerRepository.searchCustomers(search, pageable), mapper::toCustomerResponse);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getAllCustomers() {
        return customerRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
            .map(mapper::toCustomerResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(Long id) {
        return mapper.toCustomerResponse(findCustomer(id));
    }

    @Transactional(readOnly = true)
    public List<SaleResponse> getCustomerPurchaseHistory(Long id) {
        findCustomer(id);
        return saleRepository.findByCustomerIdOrderBySaleDateDesc(id).stream()
            .map(sale -> mapper.toSaleResponse(sale, false))
            .toList();
    }

    @Transactional
    public CustomerResponse createCustomer(CustomerRequest request) {
        String email = validationHelper.blankToNull(request.email());
        if (email != null) {
            email = email.toLowerCase();
            if (customerRepository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("A customer with email '" + email + "' already exists.");
            }
        }
        Customer customer = new Customer();
        applyFields(customer, request, email);
        return mapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Transactional
    public CustomerResponse updateCustomer(Long id, CustomerRequest request) {
        Customer customer = findCustomer(id);
        String email = validationHelper.blankToNull(request.email());
        if (email != null) {
            email = email.toLowerCase();
            if (customerRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
                throw new DuplicateResourceException("A customer with email '" + email + "' already exists.");
            }
        }
        applyFields(customer, request, email);
        return mapper.toCustomerResponse(customerRepository.save(customer));
    }

    @Transactional
    public void deleteCustomer(Long id) {
        Customer customer = findCustomer(id);
        if (saleRepository.existsByCustomerId(id)) {
            throw new BadRequestException("Cannot delete customer '" + customer.getName() + "' because sales invoices exist for them.");
        }
        customerRepository.delete(customer);
    }

    public Customer findCustomer(Long id) {
        return customerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
    }

    private void applyFields(Customer customer, CustomerRequest request, String email) {
        customer.setName(request.name().trim());
        customer.setEmail(email);
        customer.setPhone(request.phone().trim());
        customer.setAddress(validationHelper.blankToNull(request.address()));
    }
}
