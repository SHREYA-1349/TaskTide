package com.tasktide.backend.service;

import com.tasktide.backend.achievement.AchievementDtos;
import com.tasktide.backend.achievement.AchievementUnlock;
import com.tasktide.backend.achievement.XpLedgerEntry;
import com.tasktide.backend.achievement.XpSourceType;
import com.tasktide.backend.repository.AchievementUnlockRepository;
import com.tasktide.backend.repository.XpLedgerRepository;
import com.tasktide.backend.user.AppUser;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AchievementService {
    private static final int TASK_XP = 10;
    private static final int HABIT_XP = 5;
    private static final int GOAL_XP = 25;

    private final XpLedgerRepository ledger;
    private final AchievementUnlockRepository unlocks;
    private final CurrentUserService currentUser;
    private final NotificationService notifications;

    public AchievementService(XpLedgerRepository ledger, AchievementUnlockRepository unlocks,
                              CurrentUserService currentUser, NotificationService notifications) {
        this.ledger = ledger;
        this.unlocks = unlocks;
        this.currentUser = currentUser;
        this.notifications = notifications;
    }

    @Transactional
    public void awardTaskCompletion(AppUser owner, Long taskId, LocalDate activityDate) {
        award(owner, XpSourceType.TASK_COMPLETION, taskId, TASK_XP, activityDate, "Task completed");
    }

    @Transactional
    public void awardHabitCompletion(AppUser owner, Long completionId, LocalDate activityDate) {
        award(owner, XpSourceType.HABIT_COMPLETION, completionId, HABIT_XP, activityDate, "Habit completed");
    }

    @Transactional
    public void awardGoalCompletion(AppUser owner, Long goalId, LocalDate activityDate) {
        award(owner, XpSourceType.GOAL_COMPLETION, goalId, GOAL_XP, activityDate, "Goal completed");
    }

    private void award(AppUser owner, XpSourceType type, Long sourceId, int amount, LocalDate date, String description) {
        if (sourceId == null || ledger.existsByOwner_IdAndSourceTypeAndSourceId(owner.getId(), type, sourceId)) return;
        ledger.save(new XpLedgerEntry(owner, type, sourceId, amount, date, description));
        evaluateUnlocks(owner);
    }

    @Transactional(readOnly = true)
    public AchievementDtos.Overview overview() {
        AppUser owner = currentUser.getUser();
        List<XpLedgerEntry> entries = ledger.findByOwner_IdOrderByAwardedAtAsc(owner.getId());
        Map<String, AchievementUnlock> earned = unlocks.findByOwner_Id(owner.getId()).stream()
                .collect(Collectors.toMap(AchievementUnlock::getAchievementCode, item -> item));
        int xp = entries.stream().mapToInt(XpLedgerEntry::getXpAmount).sum();
        int taskAwards = count(entries, XpSourceType.TASK_COMPLETION);
        int habitAwards = count(entries, XpSourceType.HABIT_COMPLETION);
        int goalAwards = count(entries, XpSourceType.GOAL_COMPLETION);
        int streak = currentStreak(entries);
        List<AchievementDtos.Milestone> milestones = List.of(
                milestone("FIRST_STEP", "First Step", "Complete your first task.", taskAwards, 1, earned),
                milestone("WEEK_WARRIOR", "Week Warrior", "Earn XP on seven consecutive days.", streak, 7, earned),
                milestone("TASK_MASTER", "Task Master", "Earn XP from 25 completed tasks.", taskAwards, 25, earned),
                milestone("GOAL_CRUSHER", "Goal Crusher", "Complete your first goal.", goalAwards, 1, earned),
                milestone("CENTURY_CLUB", "Century Club", "Earn 100 XP.", xp, 100, earned),
                unavailable("DEEP_WORK_PIONEER", "Deep Work Pioneer", "Track 25 hours of focused work."),
                unavailable("TIMETABLE_VIRTUOSO", "Timetable Virtuoso", "Generate 30 saved timetables."),
                unavailable("SPRINT_FINISHER", "Sprint Finisher", "Complete a sprint."),
                unavailable("MORNING_ANCHOR", "Morning Anchor Routine", "Complete a habit before 9 AM for seven days."),
                unavailable("ZERO_OVERDUE_WEEK", "Zero Overdue Week", "Complete a week with no overdue tasks."));
        List<AchievementDtos.LedgerEntry> recent = entries.stream().sorted(Comparator.comparing(XpLedgerEntry::getAwardedAt).reversed())
                .limit(50).map(entry -> new AchievementDtos.LedgerEntry(entry.getId(), entry.getAwardedAt(), entry.getActivityDate(),
                        entry.getSourceType().name(), entry.getDescription(), entry.getXpAmount())).toList();
        return new AchievementDtos.Overview(xp, xp / 100 + 1, xp % 100, 100 - xp % 100, streak,
                taskAwards, habitAwards, goalAwards, milestones, recent);
    }

    private void evaluateUnlocks(AppUser owner) {
        List<XpLedgerEntry> entries = ledger.findByOwner_IdOrderByAwardedAtAsc(owner.getId());
        unlock(owner, "FIRST_STEP", firstDate(entries, XpSourceType.TASK_COMPLETION, 1));
        unlock(owner, "TASK_MASTER", firstDate(entries, XpSourceType.TASK_COMPLETION, 25));
        unlock(owner, "GOAL_CRUSHER", firstDate(entries, XpSourceType.GOAL_COMPLETION, 1));
        unlock(owner, "CENTURY_CLUB", firstXpDate(entries, 100));
        unlock(owner, "WEEK_WARRIOR", seventhStreakDate(entries));
    }

    private void unlock(AppUser owner, String code, LocalDate date) {
        if (date != null && unlocks.findByOwner_IdAndAchievementCode(owner.getId(), code).isEmpty()) {
            unlocks.save(new AchievementUnlock(owner, code, date));
            notifications.create(owner, "ACHIEVEMENT_UNLOCKED", "Achievement unlocked",
                    "You unlocked “" + achievementTitle(code) + "”.", "/achievements");
        }
    }

    private String achievementTitle(String code) {
        return switch (code) {
            case "FIRST_STEP" -> "First Step";
            case "TASK_MASTER" -> "Task Master";
            case "GOAL_CRUSHER" -> "Goal Crusher";
            case "CENTURY_CLUB" -> "Century Club";
            case "WEEK_WARRIOR" -> "Week Warrior";
            default -> code.replace('_', ' ');
        };
    }

    private AchievementDtos.Milestone milestone(String code, String title, String description, int progress, int target,
                                                 Map<String, AchievementUnlock> earned) {
        AchievementUnlock unlock = earned.get(code);
        return new AchievementDtos.Milestone(code, title, description, Math.min(progress, target), target,
                unlock != null, unlock == null ? null : unlock.getUnlockedOn(), true, null);
    }

    private AchievementDtos.Milestone unavailable(String code, String title, String description) {
        return new AchievementDtos.Milestone(code, title, description, 0, 1, false, null, false,
                "This activity is not tracked by the application yet.");
    }

    private int count(List<XpLedgerEntry> entries, XpSourceType type) {
        return (int) entries.stream().filter(entry -> entry.getSourceType() == type).count();
    }

    private LocalDate firstDate(List<XpLedgerEntry> entries, XpSourceType type, int threshold) {
        List<XpLedgerEntry> matching = entries.stream().filter(entry -> entry.getSourceType() == type).toList();
        return matching.size() >= threshold ? matching.get(threshold - 1).getActivityDate() : null;
    }

    private LocalDate firstXpDate(List<XpLedgerEntry> entries, int target) {
        int sum = 0;
        for (XpLedgerEntry entry : entries) {
            sum += entry.getXpAmount();
            if (sum >= target) return entry.getActivityDate();
        }
        return null;
    }

    private int currentStreak(List<XpLedgerEntry> entries) {
        LocalDate today = LocalDate.now();
        List<LocalDate> days = entries.stream().map(XpLedgerEntry::getActivityDate)
                .filter(day -> !day.isAfter(today)).distinct().sorted(Comparator.reverseOrder()).toList();
        if (days.isEmpty()) return 0;
        if (days.get(0).isBefore(today.minusDays(1))) return 0;
        int streak = 0;
        LocalDate expected = days.get(0);
        for (LocalDate day : days) {
            if (!day.equals(expected)) break;
            streak++;
            expected = expected.minusDays(1);
        }
        return streak;
    }

    private LocalDate seventhStreakDate(List<XpLedgerEntry> entries) {
        Map<LocalDate, Boolean> days = new HashMap<>();
        LocalDate today = LocalDate.now();
        entries.stream().map(XpLedgerEntry::getActivityDate).filter(day -> !day.isAfter(today))
                .forEach(day -> days.put(day, true));
        List<LocalDate> sorted = new ArrayList<>(days.keySet());
        sorted.sort(Comparator.naturalOrder());
        int run = 0;
        LocalDate previous = null;
        for (LocalDate day : sorted) {
            run = previous != null && day.equals(previous.plusDays(1)) ? run + 1 : 1;
            if (run == 7) return day;
            previous = day;
        }
        return null;
    }
}
