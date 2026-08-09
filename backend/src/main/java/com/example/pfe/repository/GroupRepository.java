package com.example.pfe.repository;

import com.example.pfe.entity.Event;
import com.example.pfe.entity.Group;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GroupRepository extends JpaRepository<Group, Long> {
    @Query(value = "SELECT g.* FROM groups g JOIN group_members gm ON g.id = gm.group_id WHERE gm.user_id = :userId",
            nativeQuery = true)
    List<Group> findUserGroupsNative(@Param("userId") Integer userId);





    // Alternative exact match version
    @Query("SELECT g FROM Group g WHERE g.event.id = :eventId AND g.name = :groupName")
    Optional<Group> findByEventIdAndGroupName(@Param("eventId") Long eventId,
                                              @Param("groupName") String groupName);

    @Query("SELECT g FROM Group g WHERE g.event.id = :eventId AND g.name = :name")
    Optional<Group> findByEventIdAndName(@Param("eventId") Long eventId,
                                         @Param("name") String name);


}