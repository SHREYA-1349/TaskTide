package com.tasktide.backend.repository;

import com.tasktide.backend.achievement.AchievementUnlock;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AchievementUnlockRepository extends JpaRepository<AchievementUnlock, Long> {
    List<AchievementUnlock> findByOwner_Id(Long ownerId);
    Optional<AchievementUnlock> findByOwner_IdAndAchievementCode(Long ownerId, String achievementCode);
}
