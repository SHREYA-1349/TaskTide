package com.tasktide.backend.controller;

import com.tasktide.backend.achievement.AchievementDtos;
import com.tasktide.backend.service.AchievementService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/achievements")
public class AchievementController {
    private final AchievementService achievements;

    public AchievementController(AchievementService achievements) { this.achievements = achievements; }

    @GetMapping
    public AchievementDtos.Overview overview() { return achievements.overview(); }
}
