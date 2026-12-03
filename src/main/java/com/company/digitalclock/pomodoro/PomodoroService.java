package com.company.digitalclock.pomodoro;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class PomodoroService {

    private static final int CYCLES_BEFORE_LONG_BREAK = 4;
    private static final long MIN_DURATION_SECONDS = 5 * 60;
    private static final long MAX_DURATION_SECONDS = 120 * 60;

    private long focusSeconds = PomodoroPhase.FOCUS.getDefaultDurationSeconds();
    private long shortBreakSeconds = PomodoroPhase.SHORT_BREAK.getDefaultDurationSeconds();
    private long longBreakSeconds = PomodoroPhase.LONG_BREAK.getDefaultDurationSeconds();

    private PomodoroPhase currentPhase = PomodoroPhase.FOCUS;
    private boolean running = false;
    private LocalDateTime endTime = null;
    private long remainingSeconds = focusSeconds;
    private int completedCycles = 0;

    public synchronized PomodoroStatus getStatus() {
        syncState();
        return buildStatus();
    }

    public synchronized PomodoroStatus start() {
        syncState();
        if (!running) {
            if (remainingSeconds <= 0) {
                remainingSeconds = getDurationForPhase(currentPhase);
            }
            endTime = LocalDateTime.now().plusSeconds(remainingSeconds);
            running = true;
        }
        return buildStatus();
    }

    public synchronized PomodoroStatus pause() {
        syncState();
        if (running) {
            remainingSeconds = computeRemainingSeconds();
            running = false;
            endTime = null;
        }
        return buildStatus();
    }

    public synchronized PomodoroStatus reset() {
        running = false;
        endTime = null;
        remainingSeconds = getDurationForPhase(currentPhase);
        return buildStatus();
    }

    public synchronized PomodoroStatus skip() {
        advancePhase(false);
        return buildStatus();
    }

    public synchronized PomodoroStatus resetAll() {
        currentPhase = PomodoroPhase.FOCUS;
        running = false;
        endTime = null;
        remainingSeconds = getDurationForPhase(currentPhase);
        completedCycles = 0;
        return buildStatus();
    }

    public synchronized PomodoroStatus adjustDuration(PomodoroPhase phase, int deltaMinutes) {
        syncState();
        if (running) {
            return buildStatus();
        }

        long deltaSeconds = deltaMinutes * 60L;
        long updated = Math.max(
                MIN_DURATION_SECONDS,
                Math.min(MAX_DURATION_SECONDS, getDurationForPhase(phase) + deltaSeconds)
        );

        switch (phase) {
            case FOCUS -> focusSeconds = updated;
            case SHORT_BREAK -> shortBreakSeconds = updated;
            case LONG_BREAK -> longBreakSeconds = updated;
        }

        if (currentPhase == phase) {
            remainingSeconds = updated;
        }

        return buildStatus();
    }

    private long getDurationForPhase(PomodoroPhase phase) {
        return switch (phase) {
            case FOCUS -> focusSeconds;
            case SHORT_BREAK -> shortBreakSeconds;
            case LONG_BREAK -> longBreakSeconds;
        };
    }

    private void syncState() {
        if (running && endTime != null && !LocalDateTime.now().isBefore(endTime)) {
            advancePhase(true);
        }
    }

    private void advancePhase(boolean completedNaturally) {
        running = false;
        endTime = null;

        if (currentPhase == PomodoroPhase.FOCUS) {
            if (completedNaturally) {
                completedCycles++;
            }
            if (completedCycles > 0 && completedCycles % CYCLES_BEFORE_LONG_BREAK == 0) {
                currentPhase = PomodoroPhase.LONG_BREAK;
            } else {
                currentPhase = PomodoroPhase.SHORT_BREAK;
            }
        } else {
            if (currentPhase == PomodoroPhase.LONG_BREAK) {
                completedCycles = 0;
            }
            currentPhase = PomodoroPhase.FOCUS;
        }

        remainingSeconds = getDurationForPhase(currentPhase);
    }

    private long computeRemainingSeconds() {
        if (endTime == null) {
            return remainingSeconds;
        }
        long millisLeft = Duration.between(LocalDateTime.now(), endTime).toMillis();
        return Math.max(0, (millisLeft + 999) / 1000);
    }

    private PomodoroStatus buildStatus() {
        long currentRemaining = running ? computeRemainingSeconds() : remainingSeconds;
        return new PomodoroStatus(
                currentPhase,
                currentPhase.getLabel(),
                running,
                currentRemaining,
                getDurationForPhase(currentPhase),
                completedCycles,
                CYCLES_BEFORE_LONG_BREAK,
                focusSeconds,
                shortBreakSeconds,
                longBreakSeconds
        );
    }
}
