package com.inventory.config;

import com.inventory.entity.Role;
import com.inventory.entity.User;
import com.inventory.repository.RoleRepository;
import com.inventory.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final String TEMP_PW_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminUsername;
    private final String adminEmail;
    private final String adminPassword;

    public DataInitializer(
        RoleRepository roleRepository,
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.admin-username:admin}") String adminUsername,
        @Value("${app.seed.admin-email:admin@inventory.local}") String adminEmail,
        @Value("${app.seed.admin-password:}") String adminPassword
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminUsername = adminUsername;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role adminRole = ensureRole("ADMIN", "Full system administrator with user management and reporting access");
        ensureRole("STAFF", "Inventory and sales staff with product, purchase, and billing access");

        String normalizedEmail = adminEmail.trim().toLowerCase();
        boolean hasConfiguredPassword = adminPassword != null && !adminPassword.isBlank();

        if (userRepository.count() == 0 || (hasConfiguredPassword && !userRepository.existsByEmailIgnoreCase(normalizedEmail))) {
            String rawPassword = hasConfiguredPassword ? adminPassword : generateSecurePassword(14);
            String desiredUsername = adminUsername.trim();
            if (userRepository.existsByUsernameIgnoreCase(desiredUsername)) {
                desiredUsername = normalizedEmail.split("@")[0];
                if (userRepository.existsByUsernameIgnoreCase(desiredUsername)) {
                    desiredUsername = desiredUsername + "_" + System.currentTimeMillis() % 10000;
                }
            }

            User admin = new User();
            admin.setUsername(desiredUsername);
            admin.setEmail(normalizedEmail);
            admin.setFullName("System Administrator");
            admin.setPassword(passwordEncoder.encode(rawPassword));
            admin.setActive(true);
            admin.setRoles(Set.of(adminRole));
            userRepository.save(admin);

            if (!hasConfiguredPassword) {
                log.warn("=================================================================");
                log.warn("INITIAL ADMIN ACCOUNT CREATED (no APP_ADMIN_PASSWORD provided)");
                log.warn("Email: {} | Username: {} | Temporary Password: {}", admin.getEmail(), admin.getUsername(), rawPassword);
                log.warn("Please log in and change this password immediately.");
                log.warn("=================================================================");
            } else {
                log.info("Initialized ADMIN account '{}' ({}) from configuration.", admin.getUsername(), admin.getEmail());
            }
        }
    }

    private Role ensureRole(String name, String description) {
        return roleRepository.findByName(name)
            .orElseGet(() -> roleRepository.save(new Role(name, description)));
    }

    private String generateSecurePassword(int length) {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(TEMP_PW_CHARS.charAt(random.nextInt(TEMP_PW_CHARS.length())));
        }
        return sb.toString();
    }
}
