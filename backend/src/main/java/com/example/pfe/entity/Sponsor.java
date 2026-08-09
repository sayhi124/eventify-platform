package com.example.pfe.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "sponsors")
@Data
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Sponsor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Let JPA generate the ID for Sponsor
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "id", nullable = false)
    @JsonUnwrapped(prefix = "user_")  // Adds prefix to user fields
    @JsonIgnoreProperties({"password", "role", "events","authorities","creationDate","resetPasswordToken","id"})// Manually join user to sponsor
    private User user;

    private String companyName;
    private String industry;
    private String website;
    private String contactPhone;
    private boolean verified;

    @OneToOne(cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JoinColumn(name = "logo_id")
    private Image logo;


    @ManyToMany(mappedBy = "sponsors")
    @JsonIgnore
    private Set<Event> eventsSponsoring = new HashSet<>();

}

