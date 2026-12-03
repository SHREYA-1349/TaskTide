package com.tasktide.backend.team;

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "team_work_items")
public class TeamWorkItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 1000)
    private String description;

    private LocalDate dueDate;
    private Integer estimatedDurationMinutes;

    @Column(nullable = false, length = 12)
    private String priority;

    @Column(nullable = false, length = 16)
    private String status;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignee_id", nullable = false)
    private AppUser assignee;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_id", nullable = false)
    private AppUser createdBy;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected TeamWorkItem() { }

    public TeamWorkItem(Team team, String title, String description, LocalDate dueDate,
                        Integer estimatedDurationMinutes, String priority, String status,
                        AppUser assignee, AppUser createdBy) {
        this.team = team;
        this.title = title.trim();
        this.description = description == null ? null : description.trim();
        this.dueDate = dueDate;
        this.estimatedDurationMinutes = estimatedDurationMinutes;
        this.priority = priority;
        this.status = status;
        this.assignee = assignee;
        this.createdBy = createdBy;
    }

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Team getTeam() { return team; }
    public String getTitle() { return title; }
    public void setTitle(String value) { title = value.trim(); }
    public String getDescription() { return description; }
    public void setDescription(String value) { description = value == null ? null : value.trim(); }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate value) { dueDate = value; }
    public Integer getEstimatedDurationMinutes() { return estimatedDurationMinutes; }
    public void setEstimatedDurationMinutes(Integer value) { estimatedDurationMinutes = value; }
    public String getPriority() { return priority; }
    public void setPriority(String value) { priority = value; }
    public String getStatus() { return status; }
    public void setStatus(String value) { status = value; }
    public AppUser getAssignee() { return assignee; }
    public void setAssignee(AppUser value) { assignee = value; }
    public AppUser getCreatedBy() { return createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
