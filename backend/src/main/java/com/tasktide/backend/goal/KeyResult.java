package com.tasktide.backend.goal;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@Entity
@Table(name = "key_results")
public class KeyResult {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "goal_id", nullable = false)
    @JsonIgnore
    private Goal goal;

    @NotBlank(message = "Key result title is required")
    @Size(max = 180, message = "Key result title must be 180 characters or fewer")
    @Column(nullable = false, length = 180)
    private String title;

    @NotNull(message = "Current value is required")
    @DecimalMin(value = "0.0", message = "Current value cannot be negative")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal currentValue = BigDecimal.ZERO;

    @NotNull(message = "Target value is required")
    @DecimalMin(value = "0.01", message = "Target value must be greater than zero")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal targetValue;

    @NotBlank(message = "Key result unit is required")
    @Size(max = 30, message = "Unit must be 30 characters or fewer")
    @Column(nullable = false, length = 30)
    private String unit;

    public Long getId() { return id; }
    public Goal getGoal() { return goal; }
    public void setGoal(Goal goal) { this.goal = goal; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public BigDecimal getCurrentValue() { return currentValue; }
    public void setCurrentValue(BigDecimal currentValue) { this.currentValue = currentValue; }
    public BigDecimal getTargetValue() { return targetValue; }
    public void setTargetValue(BigDecimal targetValue) { this.targetValue = targetValue; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public Long getGoalId() { return goal == null ? null : goal.getId(); }
}
