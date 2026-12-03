package com.company.digitalclock.pomodoro;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pomodoro")
public class PomodoroController {

    private final PomodoroService pomodoroService;

    public PomodoroController(PomodoroService pomodoroService) {
        this.pomodoroService = pomodoroService;
    }

    @GetMapping("/status")
    public PomodoroStatus getStatus() {
        return pomodoroService.getStatus();
    }

    @PostMapping("/start")
    public PomodoroStatus start() {
        return pomodoroService.start();
    }

    @PostMapping("/pause")
    public PomodoroStatus pause() {
        return pomodoroService.pause();
    }

    @PostMapping("/reset")
    public PomodoroStatus reset() {
        return pomodoroService.reset();
    }

    @PostMapping("/skip")
    public PomodoroStatus skip() {
        return pomodoroService.skip();
    }

    @PostMapping("/reset-all")
    public PomodoroStatus resetAll() {
        return pomodoroService.resetAll();
    }

    @PostMapping("/adjust")
    public PomodoroStatus adjustDuration(
            @RequestParam PomodoroPhase phase,
            @RequestParam(defaultValue = "5") int deltaMinutes
    ) {
        return pomodoroService.adjustDuration(phase, deltaMinutes);
    }
}
