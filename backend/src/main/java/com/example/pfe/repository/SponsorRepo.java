package com.example.pfe.repository;

import com.example.pfe.entity.Sponsor;
import com.example.pfe.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SponsorRepo extends JpaRepository<Sponsor, Long> {

    // Alternative with @Query annotation
    @Query("SELECT s FROM Sponsor s WHERE s.verified = false")
    List<Sponsor> findUnverifiedSponsors();


    Optional<Sponsor> findByUserId(Integer userId);


    Sponsor findByUser(User user);

}


