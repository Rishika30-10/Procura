package com.example.enterpriseprocurement;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class EnterpriseProcurementApplication {

    public static void main(String[] args) {
        SpringApplication.run(EnterpriseProcurementApplication.class, args);
    }

}
