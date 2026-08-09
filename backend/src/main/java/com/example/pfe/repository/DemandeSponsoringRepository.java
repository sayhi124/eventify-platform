package com.example.pfe.repository;

import com.example.pfe.entity.DemandeSponsoring;
import com.example.pfe.entity.DemandeStatus;
import com.example.pfe.entity.Event;
import com.example.pfe.entity.Sponsor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DemandeSponsoringRepository extends JpaRepository<DemandeSponsoring, Long> {
    List<DemandeSponsoring> findBySponsorId(Long sponsorId);
    List<DemandeSponsoring> findByEvenement_Id(int eventId);

    List<DemandeSponsoring> findBySponsor(Sponsor sponsor);
    List<DemandeSponsoring> findByEvenement(Event evenement);
}