package com.tasktide.backend.repository;

import com.tasktide.backend.achievement.XpLedgerEntry;
import com.tasktide.backend.achievement.XpSourceType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface XpLedgerRepository extends JpaRepository<XpLedgerEntry, Long> {
    boolean existsByOwner_IdAndSourceTypeAndSourceId(Long ownerId, XpSourceType sourceType, Long sourceId);
    List<XpLedgerEntry> findByOwner_IdOrderByAwardedAtDesc(Long ownerId);
    List<XpLedgerEntry> findByOwner_IdOrderByAwardedAtAsc(Long ownerId);
}
