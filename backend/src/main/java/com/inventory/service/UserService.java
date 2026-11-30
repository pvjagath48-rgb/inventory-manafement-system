package com.inventory.service;

import com.inventory.dto.PageResponse;
import com.inventory.dto.UserDtos.*;
import com.inventory.entity.Role;
import com.inventory.entity.User;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.RoleRepository;
import com.inventory.repository.UserRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;

@Service
public class UserService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "username", "fullName", "email", "active", "createdAt");

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public UserService(
        UserRepository userRepository,
        RoleRepository roleRepository,
        PasswordEncoder passwordEncoder,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserSummaryResponse> getUsers(String search, int page, int size, String sortBy, String sortDir) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "id");
        return PageResponse.from(userRepository.searchUsers(search, pageable), mapper::toUserSummary);
    }

    @Transactional(readOnly = true)
    public UserSummaryResponse getUserById(Long id) {
        return mapper.toUserSummary(findUser(id));
    }

    @Transactional
    public UserSummaryResponse createUser(CreateUserRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new DuplicateResourceException("Username '" + username + "' already exists.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email '" + email + "' already exists.");
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPhone(validationHelper.blankToNull(request.phone()));
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setActive(request.active() == null || request.active());
        user.setRoles(resolveRoles(request.roles()));

        return mapper.toUserSummary(userRepository.save(user));
    }

    @Transactional
    public UserSummaryResponse updateUser(Long id, UpdateUserRequest request, String currentUsername) {
        User user = findUser(id);
        String newEmail = request.email().trim().toLowerCase();

        if (!user.getEmail().equalsIgnoreCase(newEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw new DuplicateResourceException("Email '" + newEmail + "' is already in use.");
        }

        if (user.getUsername().equalsIgnoreCase(currentUsername) && Boolean.FALSE.equals(request.active())) {
            throw new BadRequestException("You cannot deactivate your own account.");
        }

        user.setEmail(newEmail);
        user.setFullName(request.fullName().trim());
        user.setPhone(validationHelper.blankToNull(request.phone()));
        if (request.password() != null && !request.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }
        user.setRoles(resolveRoles(request.roles()));

        return mapper.toUserSummary(userRepository.save(user));
    }

    @Transactional
    public UserSummaryResponse updateUserStatus(Long id, boolean active, String currentUsername) {
        User user = findUser(id);
        if (user.getUsername().equalsIgnoreCase(currentUsername) && !active) {
            throw new BadRequestException("You cannot deactivate your own account.");
        }
        user.setActive(active);
        return mapper.toUserSummary(userRepository.save(user));
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
    }

    private Set<Role> resolveRoles(Set<String> roleNames) {
        Set<Role> roles = new HashSet<>();
        for (String name : roleNames) {
            String normalized = name.trim().toUpperCase().replace("ROLE_", "");
            Role role = roleRepository.findByName(normalized)
                .orElseThrow(() -> new BadRequestException("Invalid role: " + name + ". Allowed roles: ADMIN, STAFF"));
            roles.add(role);
        }
        return roles;
    }
}
