package com.example.pfe.repository;

import com.example.pfe.entity.DocumentFile;
import com.example.pfe.entity.DocumentType;

import java.util.Optional;

public interface DocumentFileRepository {
    Optional<DocumentFile> findByDemandeIdAndDocumentType(Long demandeId, DocumentType documentType);

}
