package com.inventory.validation;

import com.inventory.exception.BadRequestException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Component
public class TransactionValidationHelper {

    public Pageable buildPageable(int page, int size, String sortBy, String sortDir, Set<String> allowedSortFields, String defaultSort) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 200);
        String field = (sortBy != null && allowedSortFields.contains(sortBy)) ? sortBy : defaultSort;
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(safePage, safeSize, Sort.by(direction, field));
    }

    public <T> void ensureNoDuplicateProductIds(List<T> items, Function<T, Long> productIdExtractor) {
        Set<Long> seen = new HashSet<>();
        for (T item : items) {
            Long id = productIdExtractor.apply(item);
            if (!seen.add(id)) {
                throw new BadRequestException("Duplicate product ID " + id + " in line items. Please combine quantities instead.");
            }
        }
    }

    public String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
