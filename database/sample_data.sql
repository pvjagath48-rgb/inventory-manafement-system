-- ============================================================================
-- Inventory Management System - Sample Seed Data
-- Database: inventory_management
-- Note: Default admin/staff users are created securely with BCrypt hashing by
--       the Spring Boot DataInitializer on application startup.
-- ============================================================================

USE inventory_management;

-- ----------------------------------------------------------------------------
-- Roles
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO roles (id, name, description) VALUES
(1, 'ADMIN', 'Full system administrator with user management and reporting access'),
(2, 'STAFF', 'Inventory and sales staff with product, purchase, and billing access');

-- ----------------------------------------------------------------------------
-- Categories
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Electronics', 'Laptops, monitors, networking gear, and smart devices'),
(2, 'Office Supplies', 'Printers, paper, stationery, and desk organizers'),
(3, 'Computer Peripherals', 'Keyboards, mice, webcams, headsets, and docking stations'),
(4, 'Furniture', 'Ergonomic chairs, standing desks, and storage cabinets'),
(5, 'Networking', 'Routers, switches, access points, and Cat6 cabling');

-- ----------------------------------------------------------------------------
-- Suppliers
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO suppliers (id, supplier_name, company_name, email, phone, address, gst_number) VALUES
(1, 'Arjun Mehta', 'TechSource Distributors Pvt Ltd', 'orders@techsource.example.com', '+91-9876543210', '42 Electronics City Phase 1, Bengaluru, KA 560100', '29AABCT1234F1Z5'),
(2, 'Priya Nair', 'Apex Peripherals & Gear', 'supply@apexgear.example.com', '+91-9811223344', '18 Nehru Place Commercial Complex, New Delhi 110019', '07AABCA5678K1Z2'),
(3, 'Rohan Kulkarni', 'WorkSpace Ergo Solutions', 'sales@workspaceergo.example.com', '+91-9822334455', '104 Hinjewadi IT Park, Pune, MH 411057', '27AABCW9012M1Z8'),
(4, 'Sneha Iyer', 'NetLink Enterprise Systems', 'procurement@netlink.example.com', '+91-9845011223', '77 Tidel Park Road, Chennai, TN 600113', '33AABCN3456R1Z1');

-- ----------------------------------------------------------------------------
-- Customers
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO customers (id, name, email, phone, address) VALUES
(1, 'Walk-in Retail Customer', 'walkin@store.example.com', '+91-9000000000', 'Counter Sales - Main Branch'),
(2, 'NovaTech Solutions', 'purchasing@novatech.example.com', '+91-9900112233', '210 Cyber Towers, Hyderabad, TS 500081'),
(3, 'BrightFuture Academy', 'admin@brightfuture.example.com', '+91-9911223344', '15 MG Road, Bengaluru, KA 560001'),
(4, 'CloudNine Studio', 'ops@cloudnine.example.com', '+91-9922334455', '88 Indiranagar 100ft Road, Bengaluru, KA 560038');

-- ----------------------------------------------------------------------------
-- Products (Initial stock aligned with sample purchases/sales below)
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO products (id, name, sku, barcode, category_id, supplier_id, purchase_price, selling_price, quantity, min_stock_level, description, image_url, active) VALUES
(1, 'ProBook 15 Business Laptop', 'ELEC-LAP-001', '8901001000011', 1, 1, 52000.00, 64999.00, 18, 5, '15.6-inch FHD IPS, 16GB RAM, 512GB NVMe SSD', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400', TRUE),
(2, 'UltraSharp 27" 4K Monitor', 'ELEC-MON-002', '8901001000028', 1, 1, 24500.00, 31999.00, 12, 5, '27-inch UHD 4K IPS monitor with USB-C hub', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400', TRUE),
(3, 'Mechanical Tactile Keyboard', 'PERI-KBD-003', '8901001000035', 3, 2, 2800.00, 4299.00, 35, 10, 'Hot-swappable wireless mechanical keyboard', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400', TRUE),
(4, 'Precision Wireless Mouse', 'PERI-MOU-004', '8901001000042', 3, 2, 1200.00, 1999.00, 6, 10, 'Ergonomic 4000 DPI multi-device wireless mouse (Low Stock)', 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400', TRUE),
(5, 'ErgoMesh Executive Chair', 'FURN-CHR-005', '8901001000059', 4, 3, 9500.00, 14500.00, 8, 4, 'Breathable mesh lumbar-support office chair', 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=400', TRUE),
(6, 'AX3000 Dual-Band Wi-Fi 6 Router', 'NETW-RTR-006', '8901001000066', 5, 4, 4200.00, 6499.00, 0, 5, 'Gigabit Wi-Fi 6 enterprise router (Out of Stock)', 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400', TRUE),
(7, 'USB-C 11-in-1 Docking Station', 'PERI-DOC-007', '8901001000073', 3, 2, 3100.00, 4899.00, 22, 8, 'Dual HDMI 4K, Gigabit Ethernet, 100W PD pass-through', 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=400', TRUE),
(8, 'A4 Premium Copy Paper (5-Ream Box)', 'OFFC-PPR-008', '8901001000080', 2, 1, 950.00, 1450.00, 4, 10, '80 GSM bright white laser & inkjet paper (Low Stock)', 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?w=400', TRUE);

-- ----------------------------------------------------------------------------
-- Sample Purchases
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO purchases (id, purchase_number, supplier_id, user_id, purchase_date, total_amount, status, notes) VALUES
(1, 'PUR-2026-1001', 1, NULL, DATE_SUB(NOW(), INTERVAL 12 DAY), 1285000.00, 'COMPLETED', 'Initial Q4 laptop and monitor replenishment'),
(2, 'PUR-2026-1002', 2, NULL, DATE_SUB(NOW(), INTERVAL 7 DAY), 182200.00, 'COMPLETED', 'Peripherals batch restock');

INSERT IGNORE INTO purchase_items (id, purchase_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 20, 52000.00, 1040000.00),
(2, 1, 2, 10, 24500.00, 245000.00),
(3, 2, 3, 35, 2800.00, 98000.00),
(4, 2, 4, 10, 1200.00, 12000.00),
(5, 2, 7, 22, 3100.00, 68200.00),
(6, 2, 8, 4, 1000.00, 4000.00);

-- ----------------------------------------------------------------------------
-- Sample Sales
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO sales (id, invoice_number, customer_id, user_id, sale_date, subtotal, discount_percent, discount_amount, tax_percent, tax_amount, grand_total, payment_method, status, notes) VALUES
(1, 'INV-2026-2001', 2, NULL, DATE_SUB(NOW(), INTERVAL 5 DAY), 137994.00, 5.00, 6899.70, 18.00, 23596.97, 154691.27, 'BANK_TRANSFER', 'COMPLETED', 'NovaTech workstation setup'),
(2, 'INV-2026-2002', 3, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY), 67996.00, 0.00, 0.00, 18.00, 12239.28, 80235.28, 'CARD', 'COMPLETED', 'Faculty lab upgrade');

INSERT IGNORE INTO sale_items (id, sale_id, product_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 2, 64999.00, 129998.00),
(2, 1, 4, 4, 1999.00, 7996.00),
(3, 2, 2, 2, 31999.00, 63998.00),
(4, 2, 4, 2, 1999.00, 3998.00);

-- ----------------------------------------------------------------------------
-- Sample Stock Movements
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO stock_movements (id, product_id, movement_type, quantity_change, previous_stock, new_stock, reference_type, reference_id, reason, performed_by) VALUES
(1, 1, 'PURCHASE_IN', 20, 0, 20, 'PURCHASE', 1, 'Purchase PUR-2026-1001', NULL),
(2, 1, 'SALE_OUT', -2, 20, 18, 'SALE', 1, 'Sale INV-2026-2001', NULL),
(3, 4, 'PURCHASE_IN', 10, 0, 10, 'PURCHASE', 2, 'Purchase PUR-2026-1002', NULL),
(4, 4, 'SALE_OUT', -4, 10, 6, 'SALE', 1, 'Sale INV-2026-2001', NULL);
