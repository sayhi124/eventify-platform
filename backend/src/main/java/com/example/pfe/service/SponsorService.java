package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Image;
import com.example.pfe.entity.Sponsor;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface SponsorService {
    Sponsor registerSponsor(String email, String password, String name, String companyName, String industry);
    Sponsor verifySponsor(Long sponsorId);
    List<Sponsor> getUnverifiedSponsors();
    void rejectAndRemoveSponsor(Long sponsorId);
    Optional<Sponsor> getSponsorByUserId(Integer userId);



    List<Sponsor> getAllSponsors();
    Sponsor updateSponsorInfo(Long sponsorId, Sponsor sponsor);
    Set<Event> getSponsorEvents(Long sponsorId);


    // Save/update sponsor logo image (create or replace)
    Image saveSponsorLogo(Long sponsorId, MultipartFile file);

    // Get sponsor logo image by sponsorId
    Optional<Image> getSponsorLogo(Long sponsorId);

    // Delete sponsor logo image
    void deleteSponsorLogo(Long sponsorId);}
