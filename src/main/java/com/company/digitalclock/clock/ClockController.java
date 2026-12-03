package com.company.digitalclock.clock;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@RestController
@RequestMapping("/api/v1")
public class ClockController {
    private final ClockService clockService;

    public ClockController(ClockService clockService) {
        this.clockService = clockService;
    }

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");

    // CLOCK
    @GetMapping("/current-time")
    public String getCurrentTime() {
        return LocalDateTime.now().format(FORMATTER);
    }

    // STOPWATCH
    @PostMapping("/start-stopwatch")
    public ResponseEntity<String> start() {
        clockService.startStopwatch();
        return ResponseEntity.ok("Timer started at " + clockService.getStartTime().format(FORMATTER));
    }

    @PostMapping("/stop-stopwatch")
    public ResponseEntity<String> stop() {
        clockService.stopStopwatch();
        Duration duration = clockService.getDuration();
        return ResponseEntity.ok("Timer stopped. Total time: " + duration.toSeconds() + " seconds");
    }

    // TIMER
    @PostMapping("/start-timer")
    public ResponseEntity<String> startTimer(
            @RequestParam(defaultValue = "60") int seconds
    ) {
        if (!clockService.isRunning()) {
            LocalDateTime endTime = clockService.startTimer(seconds);
            return ResponseEntity.ok("Timer started. Will end at " + endTime.format(FORMATTER));
        } else
            return ResponseEntity.badRequest().body("Another timer is already running");
    }
}
