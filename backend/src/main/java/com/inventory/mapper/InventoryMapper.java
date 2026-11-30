package com.inventory.mapper;

import com.inventory.dto.*;
import com.inventory.entity.*;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class InventoryMapper {

    public AuthDtos.UserProfileResponse toUserProfile(User user) {
        return new AuthDtos.UserProfileResponse(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getFullName(),
            user.getPhone(),
            user.isActive(),
            extractRoleNames(user),
            user.getCreatedAt()
        );
    }

    public UserDtos.UserSummaryResponse toUserSummary(User user) {
        return new UserDtos.UserSummaryResponse(
            user.getId(),
            user.getUsername(),
            user.getEmail(),
            user.getFullName(),
            user.getPhone(),
            user.isActive(),
            extractRoleNames(user),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }

    public CategoryDtos.CategoryResponse toCategoryResponse(Category category) {
        return new CategoryDtos.CategoryResponse(
            category.getId(),
            category.getName(),
            category.getDescription(),
            category.getCreatedAt(),
            category.getUpdatedAt()
        );
    }

    public SupplierDtos.SupplierResponse toSupplierResponse(Supplier supplier) {
        return new SupplierDtos.SupplierResponse(
            supplier.getId(),
            supplier.getSupplierName(),
            supplier.getCompanyName(),
            supplier.getEmail(),
            supplier.getPhone(),
            supplier.getAddress(),
            supplier.getGstNumber(),
            supplier.getCreatedAt(),
            supplier.getUpdatedAt()
        );
    }

    public CustomerDtos.CustomerResponse toCustomerResponse(Customer customer) {
        return new CustomerDtos.CustomerResponse(
            customer.getId(),
            customer.getName(),
            customer.getEmail(),
            customer.getPhone(),
            customer.getAddress(),
            customer.getCreatedAt(),
            customer.getUpdatedAt()
        );
    }

    public ProductDtos.ProductResponse toProductResponse(Product product) {
        return new ProductDtos.ProductResponse(
            product.getId(),
            product.getName(),
            product.getSku(),
            product.getBarcode(),
            product.getCategory().getId(),
            product.getCategory().getName(),
            product.getSupplier().getId(),
            product.getSupplier().getCompanyName(),
            product.getPurchasePrice(),
            product.getSellingPrice(),
            product.getQuantity(),
            product.getMinStockLevel(),
            resolveStockStatus(product.getQuantity(), product.getMinStockLevel()),
            product.getDescription(),
            product.getImageUrl(),
            product.isActive(),
            product.getCreatedAt(),
            product.getUpdatedAt()
        );
    }

    public InventoryDtos.InventoryItemResponse toInventoryItem(Product product) {
        BigDecimal qty = BigDecimal.valueOf(product.getQuantity());
        return new InventoryDtos.InventoryItemResponse(
            product.getId(),
            product.getName(),
            product.getSku(),
            product.getCategory().getName(),
            product.getSupplier().getCompanyName(),
            product.getQuantity(),
            product.getMinStockLevel(),
            resolveStockStatus(product.getQuantity(), product.getMinStockLevel()),
            product.getPurchasePrice(),
            product.getSellingPrice(),
            product.getPurchasePrice().multiply(qty),
            product.getSellingPrice().multiply(qty)
        );
    }

    public PurchaseDtos.PurchaseResponse toPurchaseResponse(Purchase purchase, boolean includeItems) {
        List<PurchaseDtos.PurchaseItemResponse> items = includeItems
            ? purchase.getItems().stream()
                .map(i -> new PurchaseDtos.PurchaseItemResponse(
                    i.getId(),
                    i.getProduct().getId(),
                    i.getProduct().getName(),
                    i.getProduct().getSku(),
                    i.getQuantity(),
                    i.getUnitPrice(),
                    i.getSubtotal()
                ))
                .toList()
            : List.of();

        return new PurchaseDtos.PurchaseResponse(
            purchase.getId(),
            purchase.getPurchaseNumber(),
            purchase.getSupplier().getId(),
            purchase.getSupplier().getSupplierName(),
            purchase.getSupplier().getCompanyName(),
            purchase.getUser() != null ? purchase.getUser().getUsername() : "system",
            purchase.getPurchaseDate(),
            purchase.getTotalAmount(),
            purchase.getStatus(),
            purchase.getNotes(),
            items,
            purchase.getCreatedAt()
        );
    }

    public SaleDtos.SaleResponse toSaleResponse(Sale sale, boolean includeItems) {
        List<SaleDtos.SaleItemResponse> items = includeItems
            ? sale.getItems().stream()
                .map(i -> new SaleDtos.SaleItemResponse(
                    i.getId(),
                    i.getProduct().getId(),
                    i.getProduct().getName(),
                    i.getProduct().getSku(),
                    i.getQuantity(),
                    i.getUnitPrice(),
                    i.getSubtotal()
                ))
                .toList()
            : List.of();

        return new SaleDtos.SaleResponse(
            sale.getId(),
            sale.getInvoiceNumber(),
            sale.getCustomer().getId(),
            sale.getCustomer().getName(),
            sale.getCustomer().getPhone(),
            sale.getCustomer().getEmail(),
            sale.getCustomer().getAddress(),
            sale.getUser() != null ? sale.getUser().getUsername() : "system",
            sale.getSaleDate(),
            sale.getSubtotal(),
            sale.getDiscountPercent(),
            sale.getDiscountAmount(),
            sale.getTaxPercent(),
            sale.getTaxAmount(),
            sale.getGrandTotal(),
            sale.getPaymentMethod(),
            sale.getStatus(),
            sale.getNotes(),
            items,
            sale.getCreatedAt()
        );
    }

    public InventoryDtos.StockMovementResponse toStockMovementResponse(StockMovement sm) {
        return new InventoryDtos.StockMovementResponse(
            sm.getId(),
            sm.getProduct().getId(),
            sm.getProduct().getName(),
            sm.getProduct().getSku(),
            sm.getMovementType(),
            sm.getQuantityChange(),
            sm.getPreviousStock(),
            sm.getNewStock(),
            sm.getReferenceType() != null ? sm.getReferenceType().name() : null,
            sm.getReferenceId(),
            sm.getReason(),
            sm.getPerformedBy() != null ? sm.getPerformedBy().getUsername() : "system",
            sm.getCreatedAt()
        );
    }

    public String resolveStockStatus(int quantity, int minStockLevel) {
        if (quantity <= 0) {
            return "OUT_OF_STOCK";
        }
        if (quantity <= minStockLevel) {
            return "LOW_STOCK";
        }
        return "IN_STOCK";
    }

    private Set<String> extractRoleNames(User user) {
        return user.getRoles().stream()
            .map(Role::getName)
            .collect(Collectors.toSet());
    }
}
