package com.example.pfe.service;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Notification;
import com.example.pfe.entity.User;
import com.example.pfe.repository.EventRepo;
import com.example.pfe.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Calendar;
import java.util.Date;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {
    @Autowired
    private NotificationRepository notificationRepository;
    @Autowired
    private final EventRepo eventRepository;

    @Override
    public Notification sendNotificationToUser(User user, String contenu, String type) {
        Notification notif = new Notification();
        notif.setContenu(contenu);
        notif.setType(type);
        notif.setDate(new Date());
        notif.setUser(user);
        return notificationRepository.save(notif);
    }

    @Override
    public List<Notification> getNotificationsForUser(User user) {
        return notificationRepository.findByUser(user);
    }

    @Override
    public void sendReminderNotifications() {
        Date now = new Date();
        Calendar calendar = Calendar.getInstance();
        calendar.setTime(now);
        calendar.add(Calendar.DAY_OF_YEAR, 1);
        Date tomorrow = calendar.getTime();

        List<Event> events = eventRepository.findAll();

        for (Event event : events) {
            if (event.getDate() != null &&
                    isSameDay(event.getDate(), tomorrow)) {

                for (User participant : event.getParticipants()) {
                    String message = "Reminder: Event '" + event.getTitre() + "' is happening tomorrow at " + event.getLieu();
                    sendNotificationToUser(participant, message, "REMINDER");
                }
            }
        }
    }

    private boolean isSameDay(Date d1, Date d2) {
        Calendar cal1 = Calendar.getInstance();
        cal1.setTime(d1);
        Calendar cal2 = Calendar.getInstance();
        cal2.setTime(d2);
        return cal1.get(Calendar.YEAR) == cal2.get(Calendar.YEAR) &&
                cal1.get(Calendar.DAY_OF_YEAR) == cal2.get(Calendar.DAY_OF_YEAR);
    }
}