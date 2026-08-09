package com.example.pfe.controller;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Organizer;
import com.example.pfe.entity.User;
import com.example.pfe.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    @PostMapping("/add")
    public ResponseEntity<Event> addEvent(
            @RequestBody Event event,
            @RequestParam Long principalOrganizerId) {  // Add organizer ID as request param

        Event createdEvent = eventService.addEvent(event, principalOrganizerId);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdEvent);
    }

    @PutMapping("/update")
    public Event updateEvent(@RequestBody Event event) {
        return eventService.updateEvent(event);
    }

    @DeleteMapping("/delete/{id}")
    public void deleteEvent(@PathVariable int id) {
        eventService.deleteEvent(id);
    }

    @GetMapping("/all")
    public List<Event> getAllEvents() {
        return eventService.getAllEvents();
    }

    @PostMapping("/{eventId}/participants/{userId}")
    public ResponseEntity<Event> addParticipant(@PathVariable int eventId, @PathVariable int userId) {
        return ResponseEntity.ok(eventService.addParticipantToEvent(eventId, userId));
    }

    @DeleteMapping("/{eventId}/participants/{userId}")
    public ResponseEntity<Event> removeParticipant(@PathVariable int eventId, @PathVariable long userId) {
        return ResponseEntity.ok(eventService.removeParticipantFromEvent(eventId, userId));

    }

    @GetMapping("/{eventId}/participants")
    public ResponseEntity<List<User>> getParticipants(@PathVariable int eventId) {
        try {
            List<User> participants = eventService.getEventParticipants(eventId);
            return ResponseEntity.ok(participants);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }
    }


    // Organizer endpoints
    @PostMapping("/{eventId}/organizers/{organizerId}")
    public ResponseEntity<Event> addOrganizer(@PathVariable int eventId, @PathVariable int organizerId) {
        return ResponseEntity.ok(eventService.addOrganizerToEvent(eventId, organizerId));
    }

    @DeleteMapping("/{eventId}/organizers/{organizerId}")
    public ResponseEntity<Event> removeOrganizer(@PathVariable int eventId, @PathVariable int organizerId) {
        return ResponseEntity.ok(eventService.removeOrganizerFromEvent(eventId, organizerId));
    }

    @GetMapping("/{eventId}/organizers")
    public ResponseEntity<List<Organizer>> getOrganizers(@PathVariable int eventId) {
        return ResponseEntity.ok(eventService.getEventOrganizers(eventId));
    }

    @GetMapping("/by-organizer/{organizerId}")
    public ResponseEntity<List<Event>> getEventsByOrganizer(@PathVariable Long organizerId) {
        return ResponseEntity.ok(eventService.getEventsByOrganizer(organizerId));
    }

    @GetMapping("/event/{id}")
    public ResponseEntity<Event> getEventById(@PathVariable int id) {
        return ResponseEntity.ok(eventService.getEventById(id));
    }

}
