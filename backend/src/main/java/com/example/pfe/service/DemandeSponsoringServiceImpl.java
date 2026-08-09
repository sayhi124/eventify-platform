package com.example.pfe.service;

import com.example.pfe.entity.*;
import com.example.pfe.repository.*;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Service
public class DemandeSponsoringServiceImpl implements DemandeSponsoringService {

    @Autowired
    private DemandeSponsoringRepository demandeSponsoringRepository;

    @Autowired
    private SponsorRepo sponsorRepository;

    @Autowired
    private EventRepo eventRepository;

    @Autowired
    private GroupRepository groupRepository;

    @Autowired
    private NotificationRepository notificationRepository;
    @Autowired
    private UserRepo userRepository;

    @Autowired
    private NotificationService notificationService;


    private final String UPLOAD_DIR = "uploads/";

    @Override
    @Transactional
    public DemandeSponsoring createDemande(DemandeSponsoring demande, Long sponsorId, int eventId) {
        Sponsor sponsor = sponsorRepository.findById(sponsorId).orElseThrow();
        Event event = eventRepository.findById(eventId).orElseThrow();
        demande.setSponsor(sponsor);
        demande.setEvenement(event);
        demande.setStatut(DemandeStatus.PENDING);
        DemandeSponsoring savedDemande = demandeSponsoringRepository.save(demande);

        // 1. Create a new Group
        Group group = new Group();
        group.setName(sponsor.getUser().getName() + " - " + event.getTitre() + " - Sponsorship");
        group.setEvent(event);

        // 2. Add organizer and sponsor's user to the group
        Set<User> members = new HashSet<>();
        members.add(sponsor.getUser()); // Assuming sponsor has User field
        members.add(event.getOrganizer().getUser()); // Assuming organizer has User field
        group.setMembers(members);
        groupRepository.save(group);

        // 3. Notifications
        Notification notifSponsor = new Notification();
        notifSponsor.setUser(sponsor.getUser());
        notifSponsor.setDate(new Date());
        notifSponsor.setType("SPONSORING");
        notifSponsor.setContenu("🎉 You have a new sponsorship offer for \"" + event.getTitre() + "\"! Let's talk more in the chat 💬");

        Notification notifOrganizer = new Notification();
        notifOrganizer.setUser(event.getOrganizer().getUser());
        notifOrganizer.setDate(new Date());
        notifOrganizer.setType("SPONSORING");
        notifOrganizer.setContenu("🤝 You can now chat with " + sponsor.getUser().getName() + " about your pending sponsorship offer!");

        notificationRepository.save(notifSponsor);
        notificationRepository.save(notifOrganizer);

        return savedDemande;
    }






    @Override
    public DemandeSponsoring updateStatus(Long demandeId, DemandeStatus status) {
        DemandeSponsoring demande = demandeSponsoringRepository.findById(demandeId)
                .orElseThrow(() -> new RuntimeException("Demande not found"));

        demande.setStatut(status);
        demandeSponsoringRepository.save(demande);

        Sponsor sponsor = demande.getSponsor();
        Event event = demande.getEvenement();
        Organizer organizer = event.getOrganizer();

        String sponsorName = sponsor.getUser().getName(); // or sponsor.getName(), depending on your entity
        String message;

        if (status == DemandeStatus.APPROVED) {
            if (!event.getSponsors().contains(sponsor)) {
                event.getSponsors().add(sponsor);
            }
            eventRepository.save(event);

            message = "🎉 You have a deal with " + sponsorName + "! 📄 Wait for your contract to be uploaded.";
        } else if (status == DemandeStatus.REJECTED) {
            if (event.getSponsors().contains(sponsor)) {
                event.getSponsors().remove(sponsor);
                eventRepository.save(event);

                message = "😞 Sadly, " + sponsorName + " canceled your sponsorship.";
            } else {
                message = "😔 Sadly, your offer was declined. Don't worry, better opportunities await!";
            }
        } else {
            return demande;
        }

        // Send notification to organizer
        Notification notification = new Notification();
        notification.setUser(organizer.getUser()); // assuming Organizer has a linked User entity
        notification.setContenu(message);
        notification.setDate(new Date());
        notification.setType("SPONSOR_UPDATE");

        notificationService.sendNotificationToUser(notification.getUser(), notification.getContenu(), notification.getType());

        return demande;
    }


    @Override
    public List<DemandeSponsoring> getAll() {
        return demandeSponsoringRepository.findAll();
    }

    @Override
    public List<DemandeSponsoring> getDemandesBySponsor(Long sponsorId) {
        return demandeSponsoringRepository.findBySponsorId(sponsorId);
    }

    @Override
    public List<DemandeSponsoring> getDemandesByEventId(int eventId) {
        return demandeSponsoringRepository.findByEvenement_Id(eventId);
    }





    @Override
    public DemandeSponsoring uploadContract(Long demandeId, MultipartFile file) throws IOException {
        DemandeSponsoring demande = demandeSponsoringRepository.findById(demandeId)
                .orElseThrow(() -> new RuntimeException("Demande not found"));

        // Remove old contract if exists
        demande.getDocuments().removeIf(d -> d.getDocumentType() == DocumentType.CONTRACT);

        DocumentFile contract = DocumentFile.builder()
                .filename(file.getOriginalFilename())
                .contentType(file.getContentType())
                .documentType(DocumentType.CONTRACT)
                .data(file.getBytes())
                .demande(demande)
                .build();

        demande.getDocuments().add(contract);

        return demandeSponsoringRepository.save(demande);
    }

    @Override
    public DemandeSponsoring uploadReport(Long demandeId, MultipartFile file) throws IOException {
        DemandeSponsoring demande = demandeSponsoringRepository.findById(demandeId)
                .orElseThrow(() -> new RuntimeException("Demande not found"));

        // Remove old report if exists
        demande.getDocuments().removeIf(d -> d.getDocumentType() == DocumentType.REPORT);

        DocumentFile report = DocumentFile.builder()
                .filename(file.getOriginalFilename())
                .contentType(file.getContentType())
                .documentType(DocumentType.REPORT)
                .data(file.getBytes())
                .demande(demande)
                .build();

        demande.getDocuments().add(report);

        return demandeSponsoringRepository.save(demande);
    }

    @Override
    public DocumentFile getDocumentFile(Long demandeId, DocumentType type) {
        DemandeSponsoring demande = demandeSponsoringRepository.findById(demandeId)
                .orElseThrow(() -> new RuntimeException("Demande not found"));

        return demande.getDocuments().stream()
                .filter(d -> d.getDocumentType() == type)
                .findFirst()
                .orElseThrow(() -> new RuntimeException(type + " file not found"));
    }


}