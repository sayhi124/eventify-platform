package com.example.pfe.repository;

import com.example.pfe.entity.Organizer;
import com.example.pfe.entity.Role;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrganizerRepo extends JpaRepository<Organizer, Long> {
    boolean existsByOrganizationName(String organizationName);
    List<Organizer> findByOrganizationNameAndUser_Role(String organizationName, Role role);

    Optional<Organizer> findByUserId(int userId);

    List<Organizer> findByOrganizationNameAndUser_RoleAndIsPrimaryFalse(String organizationName, Role role);

    Organizer findByUser(User user);


}
