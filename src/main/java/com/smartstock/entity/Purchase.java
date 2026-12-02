package com.smartstock.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "purchases")
public class Purchase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "purchase_id")
    private Integer purchaseId;

    @ManyToOne
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @Column(name = "user_id", nullable = false)
    private Integer userId;

    // Set by the database default
    @Column(name = "purchase_date", insertable = false, updatable = false)
    private LocalDateTime purchaseDate;

    // Calculated by the MySQL trigger, never by Java
    @Column(name = "total_amount", insertable = false, updatable = false)
    private BigDecimal totalAmount;

    @OneToMany(mappedBy = "purchase", cascade = CascadeType.ALL)
    private List<PurchaseItem> items = new ArrayList<>();

    public Purchase() {}

    public Integer getPurchaseId() { return purchaseId; }

    public Supplier getSupplier() { return supplier; }
    public void setSupplier(Supplier supplier) { this.supplier = supplier; }

    public Integer getUserId() { return userId; }
    public void setUserId(Integer userId) { this.userId = userId; }

    public LocalDateTime getPurchaseDate() { return purchaseDate; }

    public BigDecimal getTotalAmount() { return totalAmount; }

    public List<PurchaseItem> getItems() { return items; }
}