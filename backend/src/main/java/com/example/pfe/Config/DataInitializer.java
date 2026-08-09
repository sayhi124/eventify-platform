package com.example.pfe.Config;

import com.example.pfe.entity.Role;
import com.example.pfe.entity.User;
import com.example.pfe.repository.UserRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Date;

@Configuration
public class DataInitializer {
    @Bean
    CommandLineRunner init(
            UserRepo userRepo,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword,
            @Value("${app.admin.name:Eventify Admin}") String adminName) {
        return args -> {
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                return;
            }

            if (userRepo.findByRole(Role.ADMIN).isEmpty()) {
                User admin = User.builder()
                        .email(adminEmail)
                        .name(adminName)
                        .password(passwordEncoder.encode(adminPassword))
                        .role(Role.ADMIN)
                        .creationDate(new Date())
                        .build();
                userRepo.save(admin);
            }
        };
    }
}
