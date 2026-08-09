package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Organizer;
import com.example.pfe.entity.User;

import java.util.List;

public interface EventService {
    Event addEvent(Event event, Long principalOrganizerId);
    void deleteEvent(int id);
    Event updateEvent(Event event);
    List<Event> getAllEvents();

    Event addParticipantToEvent(int eventId, long userId);
    Event removeParticipantFromEvent(int eventId, long userId);
    List<User> getEventParticipants(int eventId);

    Event addOrganizerToEvent(int eventId, int organizerId);
    Event removeOrganizerFromEvent(int eventId, int organizerId);
    List<Organizer> getEventOrganizers(int eventId);

    List<Event> getEventsByOrganizer(Long organizerId);

    Event getEventById(int id);

}
