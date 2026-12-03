package com.company.digitalclock.clock;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class ClockService {
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private boolean isActive = false;

    public synchronized void startStopwatch() {
        startTime = LocalDateTime.now();
        endTime = null;
        isActive = true;
    }

    public synchronized void stopStopwatch() {
        if (isActive) {
            endTime = LocalDateTime.now();
            isActive = false;
        }
    }

    public synchronized Duration getDuration() {
        if (startTime == null) {
            return Duration.ZERO;
        }
        if (isActive || endTime == null) {
            return Duration.between(startTime, LocalDateTime.now());
        }
        return Duration.between(startTime, endTime);
    }

    public synchronized LocalDateTime getStartTime() {
        return startTime;
    }

    public synchronized LocalDateTime startTimer(int seconds) {
        endTime = LocalDateTime.now().plusSeconds(seconds);
        isActive = true;
        return endTime;
    }

    public synchronized boolean isRunning() {
        return isActive && endTime != null && LocalDateTime.now().isBefore(endTime);
    }
}
