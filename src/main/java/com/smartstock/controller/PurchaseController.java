package com.smartstock.controller;

import com.smartstock.dto.PurchaseRequest;
import com.smartstock.dto.PurchaseResponse;
import com.smartstock.service.PurchaseService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @GetMapping
    public List<PurchaseResponse> getAll() {
        return purchaseService.getAll();
    }

    @GetMapping("/{id}")
    public PurchaseResponse getOne(@PathVariable Integer id) {
        return purchaseService.getById(id);
    }

    @PostMapping
    public ResponseEntity<PurchaseResponse> create(@Valid @RequestBody PurchaseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(purchaseService.create(request));
    }
}