# 365 MODE

**YOUR LIFE. YOUR GOALS. YOUR 2027.**

A complete, modular, full-stack personal **Life Operating System** built with **Java 21 + Spring Boot 3.5.3 + Spring Security (JWT) + Flyway + PostgreSQL (with H2 PostgreSQL-compatible dev mode)** and a **zero-dependency panel-based Vanilla JS SPA** frontend.

---

## All 10 Phases Complete — All 26 Modules Live

| Group | Modules |
|---|---|
| **MAIN** | Dashboard (`/dashboard`), My Day (`/my-day`), Calendar (`/calendar`) |
| **PRODUCTIVITY** | Daily Routine (`/routine`), Task Manager (`/tasks`), Goals & Habits (`/goals-habits`), Journal (`/journal`) |
| **LEARNING** | Java Learning Studio (`/java-studio`), Coding Practice (`/coding-practice`), Learning Roadmap (`/learning-roadmap`) |
| **WELLNESS** | Health & Fitness (`/health`), Water Tracker (`/water`), Sleep Tracker (`/sleep`), Weight Tracker (`/weight`) |
| **FINANCE** | Finance Manager (`/finance`), Savings Tracker (`/savings`) |
| **GAMIFICATION** | Motivation Center (`/motivation`), Streaks & Rewards (`/streaks`), Stars & XP (`/rewards`), Achievements (`/achievements`), 3D Growth Tree (`/growth-tree`) |
| **INSIGHTS** | Analytics & Reports (`/analytics`) |
| **SYSTEM** | Settings (`/settings`), Profile (`/profile`), Theme Settings (`/theme-settings`), Backup & Export (`/backup-export`) |

---

## Highlights & Guarantees
- **Panel-based SPA:** Fixed/collapsible sidebar with expandable groups, mobile slide-out drawer, History API routing with back/forward support — only the selected module renders in the workspace.
- **No fabricated data:** Every task, topic, problem, water log, savings deposit, streak, reward, achievement, and Growth Tree stage starts strictly at zero and grows only from real logged entries.
- **Flexible Monthly Savings:** ₹500/month is a configurable baseline target — **never a cap**. Multiple deposits per month of any positive amount are supported; yearly total is always computed dynamically from actual deposits.
- **Full Theme Control:** Dark / Light / System Default, 7 curated accent palettes + custom color picker with live WCAG contrast ratio check, sidebar/background/card/border styles, density, reduced motion — persisted to the database.
- **Strict Security:** BCrypt (cost 12), stateless JWT (`jjwt 0.12.6`), owner-UUID data isolation across every endpoint, Bean Validation, password-confirmed account deletion, and zero hardcoded production credentials.
- **Offline PWA Support:** Service Worker app shell caching (`mode365-shell-v1`) + offline toast handling + network-first API safety.

---

## Quick Start (Local Windows Dev)

Option A — **One-click launcher:**
```powershell
.\start-dev.ps1
```

Option B — **Manual terminals:**
```powershell
# Backend (default dev profile uses persistent H2 MODE=PostgreSQL)
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.11"
$env:SERVER_PORT = "8081"
$mvn = "$env:USERPROFILE\.m2\wrapper\365mode\apache-maven-3.9.9\bin\mvn.cmd"
cd backend
& $mvn -o spring-boot:run

# Frontend SPA + /api/* proxy
$env:API_PORT = "8081"
cd frontend
node server.js
```
Open **http://localhost:3000**.

---

## Production Deployment (Docker + PostgreSQL 16)
```bash
cp .env.example .env
# Set strong DB_PASSWORD and JWT_SECRET (minimum 32 chars)
docker compose up -d --build
```
- Frontend (Nginx SPA + `/api` proxy): `http://localhost:3000`
- Backend API: `http://localhost:8080`
- PostgreSQL 16: `localhost:5432` (Flyway automatically applies migrations `V1`–`V7`)

---

## Testing & Packaging
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.11"
$mvn = "$env:USERPROFILE\.m2\wrapper\365mode\apache-maven-3.9.9\bin\mvn.cmd"
cd backend
& $mvn -o clean package
```
Runs all **9 test classes (11 integration tests)** across Phases 1–10 and produces the executable Spring Boot JAR under `backend/target/`.
