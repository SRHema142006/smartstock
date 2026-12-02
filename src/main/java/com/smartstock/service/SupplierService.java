package com.smartstock.service;

import com.smartstock.dto.SupplierRequest;
import com.smartstock.entity.Supplier;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.SupplierRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;

    public SupplierService(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    public List<Supplier> getAll() {
        return supplierRepository.findAll(Sort.by("supplierName"));
    }

    public Supplier getById(Integer id) {
        return supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
    }

    public Supplier create(SupplierRequest request) {
        String name = request.getSupplierName().trim();
        if (supplierRepository.existsBySupplierNameIgnoreCase(name)) {
            throw new ConflictException("Supplier '" + name + "' already exists");
        }
        Supplier supplier = new Supplier();
        apply(supplier, request, name);
        return supplierRepository.save(supplier);
    }

    public Supplier update(Integer id, SupplierRequest request) {
        Supplier supplier = getById(id);
        String name = request.getSupplierName().trim();
        if (supplierRepository.existsBySupplierNameIgnoreCaseAndSupplierIdNot(name, id)) {
            throw new ConflictException("Supplier '" + name + "' already exists");
        }
        apply(supplier, request, name);
        return supplierRepository.save(supplier);
    }

    public void delete(Integer id) {
        Supplier supplier = getById(id);
        try {
            supplierRepository.delete(supplier);
            supplierRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Cannot delete: this supplier has purchase records");
        }
    }

    private void apply(Supplier supplier, SupplierRequest request, String name) {
        supplier.setSupplierName(name);
        supplier.setPhone(clean(request.getPhone()));
        supplier.setEmail(clean(request.getEmail()));
        supplier.setAddress(clean(request.getAddress()));
    }

    private String clean(String text) {
        if (text == null || text.trim().isEmpty()) {
            return null;
        }
        return text.trim();
    }
}