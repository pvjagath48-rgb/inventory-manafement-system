package com.inventory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inventory.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class InventoryIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void unauthenticatedAccessIsRejected() throws Exception {
        mockMvc.perform(get("/api/products"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void fullInventoryPurchaseSaleAndSecurityFlow() throws Exception {
        // 1. Login as seeded ADMIN
        String loginBody = """
            {"usernameOrEmail": "admin", "password": "TestAdminPassword123!"}
            """;
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginBody))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.token").isNotEmpty())
            .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String adminToken = loginJson.path("data").path("token").asText();

        // 2. Register a STAFF user and verify STAFF cannot access /api/users
        String registerBody = """
            {
              "username": "staff1",
              "email": "staff1@inventory.local",
              "fullName": "Staff One",
              "password": "StaffPassword123!"
            }
            """;
        MvcResult staffResult = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerBody))
            .andExpect(status().isCreated())
            .andReturn();
        String staffToken = objectMapper.readTree(staffResult.getResponse().getContentAsString())
            .path("data").path("token").asText();

        mockMvc.perform(get("/api/users")
                .header("Authorization", "Bearer " + staffToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalElements").value(2));

        // 3. Create Category, Supplier, Customer
        long categoryId = extractId(mockMvc.perform(post("/api/categories")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name": "Monitors", "description": "Display panels"}
                    """))
            .andExpect(status().isCreated())
            .andReturn());

        long supplierId = extractId(mockMvc.perform(post("/api/suppliers")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "supplierName": "Vikram Rao",
                      "companyName": "DisplayHub",
                      "email": "vikram@displayhub.test",
                      "phone": "+91-9800000001",
                      "address": "12 Tech Park"
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn());

        long customerId = extractId(mockMvc.perform(post("/api/customers")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "Acme Corp",
                      "email": "orders@acme.test",
                      "phone": "+91-9900000002",
                      "address": "99 Main Street"
                    }
                    """))
            .andExpect(status().isCreated())
            .andReturn());

        // 4. Create Product with initial stock = 10
        long productId = extractId(mockMvc.perform(post("/api/products")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "name": "27-inch IPS Monitor",
                      "sku": "MON-27-IPS",
                      "categoryId": %d,
                      "supplierId": %d,
                      "purchasePrice": 15000.00,
                      "sellingPrice": 20000.00,
                      "quantity": 10,
                      "minStockLevel": 5
                    }
                    """.formatted(categoryId, supplierId)))
            .andExpect(status().isCreated())
            .andReturn());

        // 5. Create Purchase (+5 units -> stock becomes 15)
        mockMvc.perform(post("/api/purchases")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "supplierId": %d,
                      "notes": "Restock batch",
                      "items": [{"productId": %d, "quantity": 5, "unitPrice": 14500.00}]
                    }
                    """.formatted(supplierId, productId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.totalAmount").value(72500.00));

        assertThat(productRepository.findById(productId).orElseThrow().getQuantity()).isEqualTo(15);

        // 6. Create Sale (-3 units -> stock becomes 12, discount 10%, tax 18%)
        // Subtotal: 3 * 20000 = 60000; Discount 10% = 6000; Taxable = 54000; Tax 18% = 9720; Grand Total = 63720
        mockMvc.perform(post("/api/sales")
                .header("Authorization", "Bearer " + staffToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "customerId": %d,
                      "discountPercent": 10.00,
                      "taxPercent": 18.00,
                      "paymentMethod": "CARD",
                      "items": [{"productId": %d, "quantity": 3}]
                    }
                    """.formatted(customerId, productId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.subtotal").value(60000.00))
            .andExpect(jsonPath("$.data.grandTotal").value(63720.00));

        assertThat(productRepository.findById(productId).orElseThrow().getQuantity()).isEqualTo(12);

        // 7. Oversell attempt must fail and roll back (stock remains 12)
        mockMvc.perform(post("/api/sales")
                .header("Authorization", "Bearer " + staffToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "customerId": %d,
                      "items": [{"productId": %d, "quantity": 25}]
                    }
                    """.formatted(customerId, productId)))
            .andExpect(status().isBadRequest());

        assertThat(productRepository.findById(productId).orElseThrow().getQuantity()).isEqualTo(12);

        // 8. Dashboard & Reports reflect live DB state
        mockMvc.perform(get("/api/dashboard/summary")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalProducts").value(1))
            .andExpect(jsonPath("$.data.totalSales").value(1))
            .andExpect(jsonPath("$.data.totalPurchases").value(1))
            .andExpect(jsonPath("$.data.totalRevenue").value(63720.00));

        mockMvc.perform(get("/api/inventory/movements")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalElements").value(2));
    }

    private long extractId(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString())
            .path("data").path("id").asLong();
    }
}
