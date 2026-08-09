package com.example.pfe.repository;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Organizer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EventRepo extends JpaRepository<Event, Integer> {


    @Query("SELECT e FROM Event e LEFT JOIN FETCH e.participants WHERE e.id = :id")
    Optional<Event> findWithParticipantsById(@Param("id") int id);

    @Modifying
    @Query(value = "DELETE FROM event_participants WHERE event_id = ?1 AND user_id = ?2",
            nativeQuery = true)
    void removeParticipant(int eventId, long userId);

    @Modifying
    @Query(value = "DELETE FROM event_organizers WHERE event_id = :eventId AND organizer_id = :organizerId",
            nativeQuery = true)
    void removeOrganizer(@Param("eventId") int eventId, @Param("organizerId") int organizerId);

    List<Event> findByOrganizerId(Long organizerId);

    Optional<Event> findById(int id);


}
