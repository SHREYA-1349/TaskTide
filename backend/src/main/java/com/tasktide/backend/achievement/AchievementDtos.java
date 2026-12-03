package com.tasktide.backend.achievement;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class AchievementDtos {
    private AchievementDtos() { }

    public record Overview(int totalXp, int level, int xpIntoLevel, int xpToNextLevel,
                           int currentActivityStreak, int completedTaskAwards,
                           int habitCompletionAwards, int completedGoalAwards,
                           List<Milestone> milestones, List<LedgerEntry> ledger) { }

    public record Milestone(String code, String title, String description, int progress, int target,
                            boolean unlocked, LocalDate unlockedOn, boolean trackingAvailable,
                            String unavailableReason) { }

    public record LedgerEntry(Long id, LocalDateTime awardedAt, LocalDate activityDate,
                              String sourceType, String description, int xpAmount) { }
}
