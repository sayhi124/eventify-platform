package com.example.pfe.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor

public class DemandeSponsoring {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private float montant;

    @Enumerated(EnumType.STRING)
    private PackSponsoring pack;

    @Column(length = 1000)
    private String sponsorBenefits;

    @Temporal(TemporalType.DATE)
    private Date date = new Date();

    @Enumerated(EnumType.STRING)
    private DemandeStatus statut = DemandeStatus.PENDING;


    @OneToMany(mappedBy = "demande", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DocumentFile> documents = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "sponsor_id")
    private Sponsor sponsor;

    @ManyToOne
    @JoinColumn(name = "evenement_id")
    private Event evenement;
}