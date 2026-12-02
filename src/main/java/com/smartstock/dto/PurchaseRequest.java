package com.smartstock.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record PurchaseRequest(

        @NotNull(message = "Select a supplier")
        Integer supplierId,

        @NotEmpty(message = "Add at least one product")
        @Valid
        List<PurchaseItemRequest> items
) {}