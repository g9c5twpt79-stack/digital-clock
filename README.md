# Digital Clock & Pomodoro

A full-stack web application built with **Java (Spring Boot)** on the backend and **HTML, CSS, and Vanilla JavaScript** on the frontend, featuring a dark-mode interface inspired by classic digital displays.

> **Development Note:** I designed and implemented the backend architecture, state management, and REST APIs in Spring Boot myself, while getting a hand from AI on the **frontend** (UI layout, dark-mode styling, tab navigation, and client-side countdown synchronization).

---

## Features

The interface is organized into two main sections:

### 1. Control Panel
* **Real-Time Clock:** Displays the current server time (`HH:mm:ss`).
* **Stopwatch:** Start and stop tracking elapsed time with server-side duration calculation.
* **Custom Timer:** Countdown timer configurable in seconds.

### 2. Pomodoro
* **Complete Phase Management:** Automatically cycles through **Focus** (25 min), **Short Break** (5 min), and **Long Break** (15 min after every 4 completed cycles).
* **Session Controls:** Start, pause, reset the current phase, skip to the next phase, or reset all cycles.
* **Adjustable Durations:** Increase or decrease the duration of each phase in **5-minute increments** (`+5m` / `-5m`).
* **Server Synchronization & Alerts:** Timer state is stored on the backend—reloading the page preserves your active countdown and completed cycles—and a Web Audio API chime notifies you when a session ends.

---

## Tech Stack

* **Backend:** Java, Spring Boot (Spring Web)
* **Frontend:** HTML5, CSS3, Vanilla JavaScript (Fetch API, Web Audio API)
* **Build Tool:** Maven (Maven Wrapper included)

---

## Project Structure

```text
src/main/
├── java/com/company/digitalclock/
│   ├── DigitalClockApplication.java
│   ├── clock/
│   │   ├── ClockController.java
│   │   └── ClockService.java
│   └── pomodoro/
│       ├── PomodoroController.java
│       ├── PomodoroPhase.java
│       ├── PomodoroService.java
│       └── PomodoroStatus.java
└── resources/
    ├── application.properties
    └── static/
        ├── digital-clock.html
        ├── style.css
        └── script.js
