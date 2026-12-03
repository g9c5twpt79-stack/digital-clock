package com.company.digitalclock.pomodoro;

public record PomodoroStatus(
        PomodoroPhase phase,
        String phaseLabel,
        boolean running,
        long remainingSeconds,
        long totalPhaseSeconds,
        int completedCycles,
        int cyclesBeforeLongBreak,
        long focusSeconds,
        long shortBreakSeconds,
        long longBreakSeconds
) {
}
