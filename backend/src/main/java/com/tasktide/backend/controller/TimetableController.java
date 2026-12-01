package com.tasktide.backend.controller;

import com.tasktide.backend.service.TimetableService;
import com.tasktide.backend.timetable.TimetableDtos;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/timetable")
@CrossOrigin(origins = "http://localhost:5173")
public class TimetableController {
    private final TimetableService timetableService;

    public TimetableController(TimetableService timetableService) { this.timetableService = timetableService; }

    @GetMapping
    public TimetableDtos.DayResponse getDay(@RequestParam LocalDate date) { return timetableService.getDay(date); }

    @PostMapping("/generate")
    public TimetableDtos.DayResponse generate(@RequestParam LocalDate date) { return timetableService.generate(date); }

    @PostMapping("/commitments")
    public TimetableDtos.EntryResponse addCommitment(@Valid @RequestBody TimetableDtos.CommitmentRequest request) {
        return timetableService.addCommitment(request);
    }

    @DeleteMapping("/commitments/{id}")
    public ResponseEntity<Void> deleteCommitment(@PathVariable Long id) {
        timetableService.deleteCommitment(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/entries/{id}/time")
    public TimetableDtos.EntryResponse rescheduleTask(@PathVariable Long id,
                                                       @Valid @RequestBody TimetableDtos.TimeChangeRequest request) {
        return timetableService.rescheduleTask(id, request);
    }

    @GetMapping("/settings")
    public TimetableDtos.SettingsResponse getSettings() { return timetableService.getSettings(); }

    @PutMapping("/settings")
    public TimetableDtos.SettingsResponse updateSettings(@Valid @RequestBody TimetableDtos.SettingsRequest request) {
        return timetableService.updateSettings(request);
    }
}
