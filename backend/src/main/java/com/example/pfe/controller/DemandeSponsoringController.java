package com.example.pfe.controller;

import com.example.pfe.entity.DemandeSponsoring;
import com.example.pfe.entity.DemandeStatus;
import com.example.pfe.entity.DocumentFile;
import com.example.pfe.entity.DocumentType;
import com.example.pfe.service.DemandeSponsoringService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/demandes-sponsoring")
public class DemandeSponsoringController {

    @Autowired
    private DemandeSponsoringService demandeSponsoringService;

    @PostMapping("/create")
    public ResponseEntity<DemandeSponsoring> create(@RequestBody DemandeSponsoring demande,
                                                    @RequestParam Long sponsorId,
                                                    @RequestParam int eventId) {
        return ResponseEntity.ok(demandeSponsoringService.createDemande(demande, sponsorId, eventId));
    }
    @PostMapping("/{id}/upload-contract")
    public ResponseEntity<DemandeSponsoring> uploadContract(@PathVariable Long id,
                                                            @RequestParam("file") MultipartFile file) throws IOException {
        DemandeSponsoring updated = demandeSponsoringService.uploadContract(id, file);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/upload-report")
    public ResponseEntity<DemandeSponsoring> uploadReport(@PathVariable Long id,
                                                          @RequestParam("file") MultipartFile file) throws IOException {
        DemandeSponsoring updated = demandeSponsoringService.uploadReport(id, file);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{id}/contract")
    public ResponseEntity<byte[]> getContract(@PathVariable Long id) {
        DocumentFile contract = demandeSponsoringService.getDocumentFile(id, DocumentType.CONTRACT);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + contract.getFilename() + "\"")
                .contentType(MediaType.parseMediaType(contract.getContentType()))
                .body(contract.getData());
    }

    @GetMapping("/{id}/report")
    public ResponseEntity<byte[]> getReport(@PathVariable Long id) {
        DocumentFile report = demandeSponsoringService.getDocumentFile(id, DocumentType.REPORT);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + report.getFilename() + "\"")
                .contentType(MediaType.parseMediaType(report.getContentType()))
                .body(report.getData());
    }
    @PutMapping("/{id}/status")
    public ResponseEntity<DemandeSponsoring> updateStatus(@PathVariable Long id,
                                                          @RequestParam DemandeStatus status) {
        return ResponseEntity.ok(demandeSponsoringService.updateStatus(id, status));
    }

    @GetMapping("/all")
    public ResponseEntity<List<DemandeSponsoring>> all() {
        return ResponseEntity.ok(demandeSponsoringService.getAll());
    }

    @GetMapping("/sponsor/{sponsorId}")
    public List<DemandeSponsoring> getBySponsor(@PathVariable Long sponsorId) {
        return demandeSponsoringService.getDemandesBySponsor(sponsorId);
    }

    @GetMapping("/by-event/{eventId}")
    public List<DemandeSponsoring> getByEvent(@PathVariable int eventId) {
        return demandeSponsoringService.getDemandesByEventId(eventId);
    }
}
