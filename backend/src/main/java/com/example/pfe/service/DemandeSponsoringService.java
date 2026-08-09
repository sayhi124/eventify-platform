package com.example.pfe.service;

import com.example.pfe.entity.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface DemandeSponsoringService {
    DemandeSponsoring createDemande(DemandeSponsoring demande, Long sponsorId, int eventId);
    DemandeSponsoring updateStatus(Long demandeId, DemandeStatus status);
    List<DemandeSponsoring> getAll();
    List<DemandeSponsoring> getDemandesBySponsor(Long sponsorId);
    List<DemandeSponsoring> getDemandesByEventId(int eventId);

    DemandeSponsoring uploadContract(Long demandeId, MultipartFile file) throws IOException;

    DemandeSponsoring uploadReport(Long demandeId, MultipartFile file) throws IOException;

    DocumentFile getDocumentFile(Long demandeId, DocumentType type);
}