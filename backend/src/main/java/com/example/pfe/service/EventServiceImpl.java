package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Group;
import com.example.pfe.entity.Organizer;
import com.example.pfe.entity.User;
import com.example.pfe.repository.EventRepo;
import com.example.pfe.repository.GroupRepository;
import com.example.pfe.repository.OrganizerRepo;
import com.example.pfe.repository.UserRepo;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
@Slf4j  // Add this annotation at the class level

@Service
@RequiredArgsConstructor
public class EventServiceImpl implements EventService {

    @Autowired
    private final EventRepo eventRepo;

    @Autowired
    private UserRepo UserRepo;

    @Autowired
    private OrganizerRepo OrganizerRepo;
    @Autowired
    private UserRepo userRepo;

    @Autowired
    private GroupRepository groupRepository;

    @Autowired
    private NotificationService notificationService;


    @Override
    public Event addEvent(Event event, Long principalOrganizerId) {
        // 1. Set principal organizer
        Organizer principal = OrganizerRepo.findById(principalOrganizerId)
                .orElseThrow(() -> new RuntimeException("Organizer not found"));
        event.setOrganizer(principal);
        event.getOrganizers().add(principal);

        // 2. Save the event first
        Event savedEvent = eventRepo.save(event);

        // 3. Create groups
        createEventGroups(savedEvent, principal.getUser());

        return savedEvent;
    }

    private void createEventGroups(Event event, User principalUser) {
        // 1. Create organizers group
        Group organizersGroup = new Group();
        organizersGroup.setName(event.getTitre() + " Organizers");
        organizersGroup.setEvent(event);
        organizersGroup.getMembers().add(principalUser); // Add principal organizer
        groupRepository.save(organizersGroup);

        // 2. Create participants group
        Group participantsGroup = new Group();
        participantsGroup.setName(event.getTitre() + " Participants");
        participantsGroup.setEvent(event);
        participantsGroup.getMembers().add(principalUser); // Add principal organizer initially
        groupRepository.save(participantsGroup);
    }



    @Override
    public void deleteEvent(int id) {
        eventRepo.deleteById(id);
    }

    @Override
    public Event updateEvent(Event event) {
        return eventRepo.save(event); // assumes event has a valid ID
    }

    @Override
    public List<Event> getAllEvents() {
        return eventRepo.findAll();
    }
    @Transactional
    public Event addParticipantToEvent(int eventId, long userId) {
        // 1. Find the event and user
        Event event = eventRepo.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 2. Check if user is already a participant
        if (event.getParticipants().contains(user)) {
            log.debug("User {} already a participant in event {}", userId, eventId);
            return event;
        }

        // 3. Add user to event participants
        event.getParticipants().add(user);
        Event savedEvent = eventRepo.save(event);
        log.debug("Added user {} to event {} participants", userId, eventId);

        // 4. Find or create participants group
        String participantsGroupName = savedEvent.getTitre() + " Participants";
        Group participantsGroup = groupRepository.findByEventIdAndName((long)eventId, participantsGroupName)
                .orElseGet(() -> {
                    Group newGroup = new Group();
                    newGroup.setName(participantsGroupName);
                    newGroup.setEvent(savedEvent);
                    newGroup.setCreationDate(new Date());
                    return groupRepository.save(newGroup);
                });

        // 5. Add user to group members if not already present
        if (!participantsGroup.getMembers().contains(user)) {
            participantsGroup.getMembers().add(user);
            groupRepository.save(participantsGroup);
            log.debug("Added user {} to participants group {}", userId, participantsGroup.getId());
        } else {
            log.debug("User {} already in participants group", userId);
        }

        String notifMessage = "🎉 You’ve successfully joined the event **" + savedEvent.getTitre() + "**! "
                + "We’re excited to have you with us — check your inbox for event updates and details.";
        notificationService.sendNotificationToUser(user, notifMessage, "EVENT_JOIN");

        return savedEvent;
    }

    @Transactional
    public Event removeParticipantFromEvent(int eventId, long userId) {
        // 1. Find the event and user
        Event event = eventRepo.findById(eventId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        // 2. Remove from participants
        eventRepo.removeParticipant(eventId, userId);

        // 3. Remove from participants group
        String participantsGroupName = event.getTitre() + " Participants";
        groupRepository.findByEventIdAndName((long)eventId, participantsGroupName)
                .ifPresent(group -> {
                    group.getMembers().remove(user);
                    groupRepository.save(group);
                    log.debug("Removed user {} from participants group {}", userId, group.getId());
                });

        // 4. Return refreshed event
        return eventRepo.findById(eventId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));
    }


    @Override
    public List<User> getEventParticipants(int eventId) {
        Event event = eventRepo.findById(eventId).orElseThrow(
                () -> new RuntimeException("Event not found with id: " + eventId));

        return List.copyOf(event.getParticipants());
    }
    @Transactional
    public Event addOrganizerToEvent(int eventId, int organizerId) {
        // 1. Find the event and organizer
        Event event = eventRepo.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        Organizer organizer = OrganizerRepo.findById((long) organizerId)
                .orElseThrow(() -> new RuntimeException("Organizer not found"));

        // 2. Check if organizer already exists in event
        if (event.getOrganizers().contains(organizer)) {
            return event;
        }

        // 3. Add organizer to event
        event.getOrganizers().add(organizer);
        Event savedEvent = eventRepo.save(event);

        // 4. Get the user from organizer
        User organizerUser = organizer.getUser();
        if (organizerUser == null) {
            throw new RuntimeException("Organizer has no associated user");
        }

        // 5. Handle organizers group
        String organizersGroupName = savedEvent.getTitre() + " Organizers";
        Group organizersGroup = groupRepository.findByEventIdAndGroupName((long) eventId, organizersGroupName)
                .orElseGet(() -> {
                    Group newGroup = new Group();
                    newGroup.setName(organizersGroupName);
                    newGroup.setEvent(savedEvent);
                    return groupRepository.save(newGroup);
                });

        if (!organizersGroup.getMembers().contains(organizerUser)) {
            organizersGroup.getMembers().add(organizerUser);
            groupRepository.save(organizersGroup);
        }

        // 6. Handle participants group
        String participantsGroupName = savedEvent.getTitre() + " Participants";
        Group participantsGroup = groupRepository.findByEventIdAndGroupName((long) eventId, participantsGroupName)
                .orElseGet(() -> {
                    Group newGroup = new Group();
                    newGroup.setName(participantsGroupName);
                    newGroup.setEvent(savedEvent);
                    return groupRepository.save(newGroup);
                });

        if (!participantsGroup.getMembers().contains(organizerUser)) {
            participantsGroup.getMembers().add(organizerUser);
            groupRepository.save(participantsGroup);
        }

        return savedEvent;
    }
    @Transactional
    public Event removeOrganizerFromEvent(int eventId, int organizerId) {
        // 1. Find the event and organizer
        Event event = eventRepo.findById(eventId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));
        Organizer organizer = OrganizerRepo.findById((long)organizerId)
                .orElseThrow(() -> new EntityNotFoundException("Organizer not found"));
        User user = organizer.getUser();

        // 2. Remove from organizers
        eventRepo.removeOrganizer(eventId, organizerId);

        // 3. Remove from organizers group
        String organizersGroupName = event.getTitre() + " Organizers";
        groupRepository.findByEventIdAndName((long)eventId, organizersGroupName)
                .ifPresent(group -> {
                    group.getMembers().remove(user);
                    groupRepository.save(group);
                    log.debug("Removed organizer {} from organizers group {}", organizerId, group.getId());
                });

        // 4. Remove from participants group (optional - depends on your business logic)
        String participantsGroupName = event.getTitre() + " Participants";
        groupRepository.findByEventIdAndName((long)eventId, participantsGroupName)
                .ifPresent(group -> {
                    group.getMembers().remove(user);
                    groupRepository.save(group);
                    log.debug("Removed organizer {} from participants group {}", organizerId, group.getId());
                });

        // 5. Return refreshed event
        return eventRepo.findById(eventId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));
    }


    @Override
    public List<Organizer> getEventOrganizers(int eventId) {
        Event event = eventRepo.findById(eventId).orElseThrow(
                () -> new RuntimeException("Event not found with id: " + eventId));

        return List.copyOf(event.getOrganizers());
    }

    @Override
    public List<Event> getEventsByOrganizer(Long organizerId) {
        return eventRepo.findByOrganizerId(organizerId);
    }

    @Override
    public Event getEventById(int id) {
        return eventRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found with id: " + id));
    }

}
