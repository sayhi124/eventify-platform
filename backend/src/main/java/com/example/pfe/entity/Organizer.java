package com.example.pfe.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "organizers")
@Data
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Organizer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Let JPA generate the ID for Sponsor
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", referencedColumnName = "id", nullable = false)
    @JsonUnwrapped(prefix = "user_")  // Adds prefix to user fields
    @JsonIgnoreProperties({"password", "role", "events","authorities","creationDate","resetPasswordToken","id"}) // Hide sensitive/unwanted fields
    private User user;


    private String organizationName;
    private String phoneNumber;
    private boolean isPrimary;

    @ManyToMany(mappedBy = "organizers")
    @JsonIgnore
    private Set<Event> events = new HashSet<>();


    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Organizer)) return false;
        Organizer organizer = (Organizer) o;
        return id != null && id.equals(organizer.id);
    }

}
