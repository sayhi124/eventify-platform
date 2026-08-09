package com.example.pfe.service;

import com.example.pfe.entity.Organizer;
import com.example.pfe.entity.Role;
import com.example.pfe.entity.User;
import com.example.pfe.repository.OrganizerRepo;
import com.example.pfe.repository.UserRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
@Transactional
public class OrganizerServiceImpl implements OrganizerService {
    @Autowired
    private UserRepo userRepository;

    @Autowired
    private OrganizerRepo organizerRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public Organizer registerPrincipalOrganizer(String email, String password, String name,
                                                String organizationName, String phoneNumber) {
        // Validate email doesn't exist
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already exists");
        }

        // Create principal user
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setName(name);
        user.setCreationDate(new Date());
        user.setRole(Role.PRINCIPAL);
        User savedUser = userRepository.save(user);

        // Create principal organizer
        Organizer organizer = new Organizer();
        organizer.setUser(savedUser);
        organizer.setOrganizationName(organizationName);
        organizer.setPhoneNumber(phoneNumber);
        organizer.setPrimary(true);
        return organizerRepository.save(organizer);
    }

    @Override
    public Organizer registerCoOrganizer(String email, String password, String name,
                                         String organizationName, String phoneNumber) {
        // Validate email doesn't exist
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already exists");
        }

        // Validate organization exists
        if (!organizerRepository.existsByOrganizationName(organizationName)) {
            throw new RuntimeException("Organization doesn't exist");
        }

        // Create co-organizer user
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setName(name);
        user.setCreationDate(new Date());
        user.setRole(Role.ORGANIZER_PENDING);
        User savedUser = userRepository.save(user);

        // Create co-organizer
        Organizer organizer = new Organizer();
        organizer.setUser(savedUser);
        organizer.setOrganizationName(organizationName);
        organizer.setPhoneNumber(phoneNumber);
        organizer.setPrimary(false);
        return organizerRepository.save(organizer);
    }

    @Override
    public List<Organizer> getPendingOrganizersForOrganization(String organizationName) {
        return organizerRepository.findByOrganizationNameAndUser_Role(
                organizationName, Role.ORGANIZER_PENDING);
    }

    @Override
    public Organizer approveOrganizer(Long principalOrganizerId, Long organizerIdToApprove) {
        Organizer principal = organizerRepository.findById(principalOrganizerId)
                .orElseThrow(() -> new RuntimeException("Principal organizer not found"));

        if (!principal.isPrimary() || principal.getUser().getRole() != Role.PRINCIPAL) {
            throw new RuntimeException("Only principal organizers can approve others");
        }

        Organizer toApprove = organizerRepository.findById(organizerIdToApprove)
                .orElseThrow(() -> new RuntimeException("Organizer to approve not found"));

        if (!toApprove.getOrganizationName().equals(principal.getOrganizationName())) {
            throw new RuntimeException("Can only approve organizers from the same organization");
        }

        if (toApprove.getUser().getRole() != Role.ORGANIZER_PENDING) {
            throw new RuntimeException("Only pending organizers can be approved");
        }

        toApprove.getUser().setRole(Role.ORGANIZER);
        return organizerRepository.save(toApprove);
    }

    @Override
    @Transactional
    public void rejectOrganizer(Long principalOrganizerId, Long organizerIdToReject) {
        Organizer principal = organizerRepository.findById(principalOrganizerId)
                .orElseThrow(() -> new RuntimeException("Principal organizer not found"));

        Organizer toReject = organizerRepository.findById(organizerIdToReject)
                .orElseThrow(() -> new RuntimeException("Organizer to reject not found"));

        if (!toReject.getOrganizationName().equals(principal.getOrganizationName())) {
            throw new RuntimeException("Can only reject organizers from the same organization");
        }

        // Downgrade to normal user
        toReject.getUser().setRole(Role.USER);
        userRepository.save(toReject.getUser());

        // Remove from organizers
        organizerRepository.delete(toReject);
    }

    @Override
    public Organizer getOrganizerByUserId(int userId) {
        return organizerRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Organizer not found for user id: " + userId));
    }

    @Override
    public List<Organizer> getNonPrimaryOrganizers(String organizationName) {
        return organizerRepository.findByOrganizationNameAndUser_RoleAndIsPrimaryFalse(
                organizationName, Role.ORGANIZER
        );
    }


}
