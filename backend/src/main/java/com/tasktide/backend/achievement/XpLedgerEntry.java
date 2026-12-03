package com.tasktide.backend.achievement;

import com.tasktide.backend.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "xp_ledger_entries",
        uniqueConstraints = @UniqueConstraint(name = "uk_xp_ledger_source", columnNames = {"owner_id", "source_type", "source_id"}),
        indexes = @Index(name = "ix_xp_ledger_owner_awarded", columnList = "owner_id,awarded_at"))
public class XpLedgerEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 32)
    private XpSourceType sourceType;

    @Column(name = "source_id", nullable = false)
    private Long sourceId;

    @Column(name = "xp_amount", nullable = false)
    private int xpAmount;

    @Column(name = "activity_date", nullable = false)
    private LocalDate activityDate;

    @Column(nullable = false, length = 200)
    private String description;

    @Column(name = "awarded_at", nullable = false, updatable = false)
    private LocalDateTime awardedAt;

    protected XpLedgerEntry() { }

    public XpLedgerEntry(AppUser owner, XpSourceType sourceType, Long sourceId, int xpAmount,
                         LocalDate activityDate, String description) {
        this.owner = owner;
        this.sourceType = sourceType;
        this.sourceId = sourceId;
        this.xpAmount = xpAmount;
        this.activityDate = activityDate;
        this.description = description;
    }

    @PrePersist
    void onCreate() { awardedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public AppUser getOwner() { return owner; }
    public XpSourceType getSourceType() { return sourceType; }
    public Long getSourceId() { return sourceId; }
    public int getXpAmount() { return xpAmount; }
    public LocalDate getActivityDate() { return activityDate; }
    public String getDescription() { return description; }
    public LocalDateTime getAwardedAt() { return awardedAt; }
}
