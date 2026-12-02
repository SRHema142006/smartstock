package com.smartstock.repository;

import com.smartstock.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Integer> {

    boolean existsByPhone(String phone);
}