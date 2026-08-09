package com.example.pfe.service;

import com.example.pfe.entity.Organizer;

import java.util.List;

public interface OrganizerService {
    Organizer registerPrincipalOrganizer(String email, String password, String name,
                                         String organizationName, String phoneNumber);

    Organizer registerCoOrganizer(String email, String password, String name,
                                  String organizationName, String phoneNumber);

    List<Organizer> getPendingOrganizersForOrganization(String organizationName);

    Organizer approveOrganizer(Long principalOrganizerId, Long organizerIdToApprove);

    void rejectOrganizer(Long principalOrganizerId, Long organizerIdToReject);
    Organizer getOrganizerByUserId(int userId);


    List<Organizer> getNonPrimaryOrganizers(String organizationName);



}
