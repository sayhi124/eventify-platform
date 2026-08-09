package com.example.pfe.repository;

import com.example.pfe.entity.Image;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ImageRepository extends JpaRepository<Image, Long> {
    List<Image> findByEventId(int eventId);
    List<Image> findByPostId(Long post_id);

}
