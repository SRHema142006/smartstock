package com.smartstock.controller;

import com.smartstock.dto.BillRequest;
import com.smartstock.dto.BillResponse;
import com.smartstock.service.BillService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bills")
public class BillController {

    private final BillService billService;

    public BillController(BillService billService) {
        this.billService = billService;
    }

    @GetMapping
    public List<BillResponse> getAll() {
        return billService.getAll();
    }

    @GetMapping("/{id}")
    public BillResponse getOne(@PathVariable Integer id) {
        return billService.getById(id);
    }

    @PostMapping
    public ResponseEntity<BillResponse> create(@Valid @RequestBody BillRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billService.create(request));
    }
}