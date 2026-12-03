package com.tasktide.backend.achievement;

import com.tasktide.backend.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "achievement_unlocks",
        uniqueConstraints = @UniqueConstraint(name = "uk_achievement_unlock_owner_code", columnNames = {"owner_id", "achievement_code"}))
public class AchievementUnlock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    @Column(name = "achievement_code", nullable = false, length = 48)
    private String achievementCode;

    @Column(name = "unlocked_on", nullable = false)
    private LocalDate unlockedOn;

    @Column(name = "recorded_at", nullable = false, updatable = false)
    private LocalDateTime recordedAt;

    protected AchievementUnlock() { }

    public AchievementUnlock(AppUser owner, String achievementCode, LocalDate unlockedOn) {
        this.owner = owner;
        this.achievementCode = achievementCode;
        this.unlockedOn = unlockedOn;
    }

    @PrePersist
    void onCreate() { recordedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public AppUser getOwner() { return owner; }
    public String getAchievementCode() { return achievementCode; }
    public LocalDate getUnlockedOn() { return unlockedOn; }
    public LocalDateTime getRecordedAt() { return recordedAt; }
}
