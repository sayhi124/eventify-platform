package com.example.pfe.service;

import com.example.pfe.entity.Image;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface ImageService {

    void uploadImagesToPost(Long postId, MultipartFile[] files);
    void deleteImagesByPostId(Long postId);



    Image saveImage(MultipartFile file) throws IOException;
    Image getImage(Long id);
    void deleteImage(Long id);
    Image updateImage(Long id, MultipartFile file) throws IOException;

    Image saveEventImage(MultipartFile file, int eventId) throws IOException;
    void deleteEventImage(Long imageId);
    List<Image> getImagesByEventId(int eventId);
    Image getEventImage(Long id);
}
