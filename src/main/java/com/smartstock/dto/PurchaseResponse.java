package com.smartstock.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PurchaseResponse(
        Integer purchaseId,
        String supplierName,
        LocalDateTime purchaseDate,
        BigDecimal totalAmount,
        List<Item> items
) {
    public record Item(
            String productName,
            Integer quantity,
            BigDecimal unitCost,
            BigDecimal lineTotal
    ) {}
}