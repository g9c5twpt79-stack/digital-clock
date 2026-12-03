package com.company.digitalclock.pomodoro;

public enum PomodoroPhase {
    FOCUS("Focus", 25 * 60),
    SHORT_BREAK("Pausa Breve", 5 * 60),
    LONG_BREAK("Pausa Lunga", 15 * 60);

    private final String label;
    private final long defaultDurationSeconds;

    PomodoroPhase(String label, long defaultDurationSeconds) {
        this.label = label;
        this.defaultDurationSeconds = defaultDurationSeconds;
    }

    public String getLabel() {
        return label;
    }

    public long getDefaultDurationSeconds() {
        return defaultDurationSeconds;
    }
}

