# Muscles Hub — Milestone 5 Visual Evidence Package

## Package Metadata
- **Milestone**: Milestone 5 — Admin Experience & Final System Integration
- **Capture Date & Time**: November 2, 2026 (2026-11-02T14:23:00+02:00) — Full Data Readiness Recapture
- **Environment**: Next.js 16 Web Application (`http://localhost:3000`) integrated with live .NET 10 Web API (`https://localhost:7185`) and SQL Server `MusclesHubDb`
- **Capture Mechanism**: Automated headless Microsoft Edge via Chrome DevTools Protocol (CDP) at 1280×900 viewport
- **Design System Confirmation**: Strictly adheres to the approved **Metallic Night** visual identity:
  - **Obsidian (`#090B10`)**: Application canvas and dark table headers
  - **Gunmetal (`#171B23`)**: Surface cards, side navigation, modal containers
  - **Elevated Surfaces (`#222833`)**: Active pills, hover states, stat containers
  - **Steel Borders (`#343B46`)**: Component borders and section dividers
  - **Primary Text (`#E5E9EF`)**: High-contrast headings and metrics
  - **Muted Text (`#929BA8`)**: Secondary labels, timestamps, placeholders
  - **Metallic Silver Accent (`#AEB7C2`)**: Technical metadata and secondary values
  - **Champagne Highlight (`#D6A85F`)**: Primary action buttons and target metrics
- **Security Confirmation**: No passwords, tokens, cookies, or secrets are exposed in any screenshot.

---

## 1. Admin Dashboard — English (LTR)

![Admin Dashboard — English](screenshots/admin-dashboard-en.png)

- **Page Name**: Admin Platform Dashboard
- **Language / Direction**: English (LTR)
- **Route**: `/admin`
- **Demonstration**:
  - Live platform statistics derived exclusively from real backend endpoints (`GET /api/admin/users`, `GET /api/admin/users/coaches`).
  - Real counts showing Total Trainees, Total Coaches, and Total System Users.
  - Recent Trainee directory with quick-action "Promote to Coach" triggers.
  - Platform Boundary and Security Audit panels confirming Admin authorization limits (read-only for nutrition calculations and plans; Coach ownership restrictions; Trainee self-isolation).

---

## 2. Admin Dashboard — Arabic (RTL)

![Admin Dashboard — Arabic](screenshots/admin-dashboard-ar.png)

- **Page Name**: لوحة تحكم المسؤول (Admin Dashboard)
- **Language / Direction**: Arabic (RTL)
- **Route**: `/admin?lang=ar`
- **Demonstration**:
  - Complete right-to-left layout alignment with Arabic typography.
  - Mirrored navigation sidebar, metric card hierarchy, and action buttons.
  - Exact data parity with the English dashboard powered by live backend queries.

---

## 3. Admin Users Management — English (LTR)

![Admin Users Management — English](screenshots/admin-users-en.png)

- **Page Name**: Admin User Directory & Role Management
- **Language / Direction**: English (LTR)
- **Route**: `/admin/users`
- **Demonstration**:
  - Live searchable user directory with real-time text query filtering.
  - Role filter pills (`ALL`, `TRAINEES`, `COACHES`) with active state indicator in Champagne highlight (`#D6A85F`).
  - User promotion workflow (`POST /api/admin/users/{id}/make-coach`) allowing instantaneous role elevation.
  - Protected account deletion (`DELETE /api/admin/users/{id}`) with HTTP 409 Conflict handling that safeguards accounts with active workout, coaching, or nutrition history.

---

## 4. Admin Users Management — Arabic (RTL)

![Admin Users Management — Arabic](screenshots/admin-users-ar.png)

- **Page Name**: إدارة المستخدمين (Admin User Management)
- **Language / Direction**: Arabic (RTL)
- **Route**: `/admin/users?lang=ar`
- **Demonstration**:
  - Arabic RTL user management directory with mirrored search inputs and table layout.
  - Role badges displaying `متدرب` (Trainee) and `مدرب` (Coach).
  - Promotion and deletion action triggers styled under Metallic Night elevated card surfaces.

---

## 5. Trainee Food Intake with Nullable Calories — English (LTR)

![Trainee Food Intake — English](screenshots/trainee-intake-en.png)

- **Page Name**: Trainee Food Intake Journal
- **Language / Direction**: English (LTR)
- **Route**: `/trainee/nutrition/intake`
- **Demonstration**:
  - Implementation of nullable calories backed by `FoodIntakeLogs.Calories decimal(18,2) NULL`.
  - Distinguishes **Explicit Zero** (`0 kcal` for items like Espresso with Filtered Water) from **Omitted/Null Calories** (`Calories: Unspecified` for items like Traditional Roasted Vegetable Stew) and **Positive Entered Values** (`330 kcal` for Grilled Lemon Herb Chicken).
  - Daily aggregate banner displays `⚠️ Partial total (unspecified items)` to clearly inform the trainee that daily totals are incomplete due to entries with unknown calories.

---

## 6. Trainee Food Intake with Nullable Calories — Arabic (RTL)

![Trainee Food Intake — Arabic](screenshots/trainee-intake-ar.png)

- **Page Name**: سجل الوجبات الغذائية (Trainee Food Intake)
- **Language / Direction**: Arabic (RTL)
- **Route**: `/trainee/nutrition/intake?lang=ar`
- **Demonstration**:
  - Arabic RTL food intake view with mirrored layout.
  - Renders `السعرات: غير محددة` for omitted/null calories and `0 kcal` for explicit zero.
  - Renders the partial total warning `⚠️ مجموع جزئي (سعرات غير محددة)`.

---

## 7. Trainee Food Intake — Add Food Modal

![Trainee Food Intake Modal](screenshots/trainee-intake-modal.png)

- **Page Name**: Log Food Item Modal
- **Language / Direction**: English (LTR)
- **Route**: `/trainee/nutrition/intake`
- **Demonstration**:
  - Modal form demonstrating optional calories and macronutrients:
    - `Calories (kcal) - Optional (leave blank if unavailable)`
    - `Protein (g) - Optional`
    - `Carbs (g) - Optional`
    - `Fat (g) - Optional`
  - Informational helper callout explaining that calories and macros can be left blank without blocking the log entry.
