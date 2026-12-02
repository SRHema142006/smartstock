package com.smartstock.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseItemRequest(

        @NotNull(message = "Select a product on every line")
        Integer productId,

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 100000, message = "Quantity is too large")
        Integer quantity,

        @NotNull(message = "Unit cost is required")
        @DecimalMin(value = "0.00", message = "Unit cost cannot be negative")
        @Digits(integer = 8, fraction = 2, message = "Unit cost can have at most 2 decimal places")
        BigDecimal unitCost,

        LocalDate expiryDate
) {}