package com.smartstock.service;

import com.smartstock.dto.CustomerRequest;
import com.smartstock.entity.Customer;
import com.smartstock.exception.ConflictException;
import com.smartstock.repository.CustomerRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    public List<Customer> getAll() {
        return customerRepository.findAll(Sort.by("customerName"));
    }

    public Customer create(CustomerRequest request) {
        String phone = request.phone() == null || request.phone().trim().isEmpty()
                ? null : request.phone().trim();
        if (phone != null && customerRepository.existsByPhone(phone)) {
            throw new ConflictException("A customer with phone " + phone + " already exists");
        }
        Customer customer = new Customer();
        customer.setCustomerName(request.customerName().trim());
        customer.setPhone(phone);
        return customerRepository.save(customer);
    }
}