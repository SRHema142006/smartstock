package com.smartstock.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record BillRequest(

        Integer customerId,

        @NotEmpty(message = "Add at least one product")
        @Valid
        List<BillItemRequest> items,

        @NotNull(message = "Discount is required")
        @DecimalMin(value = "0.00", message = "Discount cannot be negative")
        @Digits(integer = 8, fraction = 2, message = "Discount can have at most 2 decimal places")
        BigDecimal discount,

        @NotNull(message = "GST percentage is required")
        @DecimalMin(value = "0.00", message = "GST cannot be negative")
        @DecimalMax(value = "100.00", message = "GST cannot be more than 100%")
        BigDecimal taxPercent,

        @NotBlank(message = "Select a payment mode")
        @Pattern(regexp = "CASH|UPI|CARD", message = "Payment mode must be CASH, UPI or CARD")
        String paymentMode
) {}