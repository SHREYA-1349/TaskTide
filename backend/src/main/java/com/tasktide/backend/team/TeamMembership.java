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
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;

@Entity
@Table(name = "team_memberships", uniqueConstraints =
        @UniqueConstraint(name = "uk_team_membership_team_user", columnNames = {"team_id", "user_id"}))
public class TeamMembership {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "team_id", nullable = false)
    private Team team;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 16)
    private String role;

    @Column(nullable = false, updatable = false)
    private LocalDateTime joinedAt;

    @Column(name = "weekly_capacity_minutes")
    private Integer weeklyCapacityMinutes;

    protected TeamMembership() { }

    public TeamMembership(Team team, AppUser user, String role) {
        this.team = team;
        this.user = user;
        this.role = role;
    }

    @PrePersist
    void onCreate() { joinedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Team getTeam() { return team; }
    public AppUser getUser() { return user; }
    public String getRole() { return role; }
    public LocalDateTime getJoinedAt() { return joinedAt; }
    public Integer getWeeklyCapacityMinutes() { return weeklyCapacityMinutes; }
    public void setWeeklyCapacityMinutes(Integer value) { weeklyCapacityMinutes = value; }
}
