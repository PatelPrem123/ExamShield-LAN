# 🛡️ ExamShield LAN — Enterprise Hardened Edition (v2.5.16)

> **High-Performance 100% Offline Campus Examination Platform & Anti-Cheat Proctoring Engine**  
> *Engineered for Schools, Colleges, Universities, and Professional Certification Labs.*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform: Windows](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6.svg?logo=windows)](https://microsoft.com)
[![Version: 2.5.16](https://img.shields.io/badge/Version-2.5.16-success.svg)](https://github.com/PatelPrem123/ExamShield-LAN)
[![Offline: Air-Gapped](https://img.shields.io/badge/Operation-100%25%20Offline%20Air--Gapped-darkgreen.svg)](#)
[![Database: SQLite WAL](https://img.shields.io/badge/Database-SQLite%20WAL%20(Zero--Deadlock)-blueviolet.svg)](#)

---

## 📖 Overview

**ExamShield LAN** is an enterprise-grade Computer-Based Testing (CBT) and proctoring engine designed to run completely inside an isolated Local Area Network (LAN). 

Unlike cloud-based assessment software that demands continuous high-speed internet, recurring per-student subscription fees, and third-party data uploads, ExamShield LAN runs **100% offline**:
- **Zero Internet Requirement:** All static assets, fonts, icons, JavaScript, and styles are bundled locally.
- **Ultra-Low Latency:** High-speed real-time Socket.IO bidirectional events for live student status and timer synchronization.
- **Zero Deadlocks:** SQLite Write-Ahead Logging (WAL) concurrency handles 100–200+ concurrent students with sub-millisecond answer saves.

---

## 🌟 Key Architecture & Features

### 1. Dual Access Modes (Simultaneous)
* **Zero-Install Web Access:** Students simply open Chrome or Edge on any connected device and navigate to `http://<Teacher-IP>:3000`.
* **Kiosk Desktop App (.exe):** Standalone fullscreen Electron kiosk lock with taskbar suppression.
* Both web and desktop clients participate in the exact same live examination batch simultaneously.

### 2. Microsoft Word (.docx) Importer with Embedded Diagrams
* Auto-parses standard `.docx` question banks with topic headers.
* Extracts embedded diagram images and compresses them into high-resolution Base64 (`data:image/png;base64,...`).
* Supports single-choice `Answer: C (single)` and multi-select `Answer: B, C (multiple)` questions.
* Teacher explanation sections are automatically stripped to guarantee answer key confidentiality.

### 3. Real-Time Anti-Cheat & Active Proctoring
* **Window Focus & Tab Detection:** Tracks `window.blur`, `document.visibilitychange`, and `Alt+Tab`.
* **Instant Lockout:** Switching tabs or minimizing immediately freezes the student's screen with an alarm modal.
* **Teacher Invigilation Dashboard:** Real-time red violation alert with student name, violation reason, and counter.
* **1-Click Live Unfreeze:** Teachers can inspect the student's workstation and click *Unfreeze* to restore their session with all previously saved answers intact.

### 4. 📊 Live Real-Time Answer Heatmap & Class Bottleneck Radar
* **Live Question Friction Matrix:** Color-coded difficulty tiles (Emerald = Easy $\ge 70\%$, Amber = Moderate $40-69\%$, Rose = Hard $<40\%$).
* **"Kahan Atke Hain" Active Focus Telemetry:** Real-time badge showing how many students are currently viewing or stuck on each question in the cohort.
* **Misconception & Trap Option Radar:** Instant detection of which wrong options students are selecting most often, pinpointing concept gaps during the exam.
* **Air-Gapped Telemetry Sync:** Zero external cloud dependencies; lightweight Socket.IO events (`question_view`, `save_answer`, `heartbeat`) with automatic reconciliation.

### 5. Flexible Marking Schemes & Custom Question Weightage
* **Custom Marks & Difficulty Tags:** Assign custom marks (`1`, `2`, `4`, `5`, etc.) and difficulty tags (`Easy`, `Medium`, `Hard`) per question in Standard Mode for mixed-weightage assessments.
* **Standard Marking Scheme:** Per-question custom marks (default +1) for correct answers, 0 for wrong, 0 for unattempted.
* **Competitive Negative Marking (JEE / NEET / GATE Pattern):** +4 marks for correct answers, -1 mark penalty for wrong answers, and 0 for skipped questions (total percentage clamped at minimum 0%).
* **Mutual Exclusivity:** Competitive Mode automatically adjusts timer rules to avoid conflicting timer conditions.

### 5. Multi-Batch Examination Management
* Organize exams by shifts or dates (e.g. `BATCH-01`, `BATCH-02`, Morning Shift, Afternoon Shift).
* Isolated student sessions — students with identical names across different batches will never collide.
* Unified batch filter across Live Monitor and Results scorecards.

### 6. Results, Leaderboard & Reports
* **Instant Sub-4ms Server Grading:** Submissions graded immediately against server-side keys.
* **Tie-Breaking Leaderboard Ranking:** Sorts by `Score -> Percentage -> Earlier Submission Timestamp`.
* **Master Excel (.xlsx) Export:** Full multi-column workbooks with colored headers, individual topic scores, and rank order.
* **Universal CSV Export:** UTF-8 BOM CSV files compatible with Excel, LibreOffice, and Google Sheets.
* **Certificate Marksheet:** Institutional marksheet with header logo, topic scores breakdown, pass/fail status, and 1-click Print/PDF.

### 7. 💾 1-Click Data Portability & 10-Minute Live Auto-Backup
* **Automatic Live Exam Backup:** Every 10 minutes while any student session is `in_progress` or `waiting`, SQLite writes an online snapshot (`auto_backup_YYYY-MM-DD_HH-mm-ss.db`) with automatic 10-file rotation—protecting against power cuts with zero student lag.
* **1-Click Snapshot Backup (.db):** Checkpoints SQLite WAL and downloads a timestamped backup snapshot (`ExamShield_Backup_YYYY-MM-DD.db`).
* **1-Click Hot-Swap Restore:** Upload any snapshot `.db` file onto any computer running ExamShield. The engine validates table schemas with `PRAGMA integrity_check` and atomic rollback protection.
* **Home Grading Workflow:** Teachers take the backup on a USB pen drive to grade papers, review solutions, or export reports from home without staying late in the school lab.

### 8. ⚡ Dual-Channel Answer Persistence (WebSocket + HTTP REST Fallback)
* **Zero-Drop Resilience:** Every option selection broadcasts simultaneously over WebSocket (`submit_answer`) and HTTP REST (`POST /api/student/answer`) in the background.
* **Network Jitter Immunity:** If a school Wi-Fi router drops a packet or experiences micro-disconnections, the HTTP REST fallback guarantees immediate persistence to SQLite WAL storage.
* **Submission Merging Fail-Safe:** Final exam submission automatically validates and merges the full client-side answer dictionary on the server, guaranteeing zero answer loss.
* **Seamless Session Recovery:** If a device battery dies or browser crashes, re-entering the candidate's name instantly restores the exact paper, saved choices, and elapsed timer.

### 9. 📊 Interactive Candidate Scorecard & Celebration Engine
* **Animated Radial Progress Meter:** Circular score ring with ease-out countup animation from 0% to the target percentage.
* **Automatic Celebration Confetti:** Full-screen physics confetti particle cannon triggers automatically as soon as the score animation completes.
* **Proportional 4-Stat Metric Grid:** Balanced, uniform cards for *Total Score*, *Correct*, *Time Spent*, and *Violations* with clean baseline alignment and dynamic alerts.
* **Printable A4 PDF Scorecard:** 1-click **Print / Save PDF Scorecard** button generates a crisp white A4 report card (safe in Dark Mode) with Candidate Name, Batch, Exam Set, Score, Right/Wrong/Skipped, Topic-Wise Mastery Table, and Integrity Audit.
* **Instructor Answer Key Review Lock:** Detailed question-by-question explanations remain securely locked until the instructor enables review globally or individually.

### 10. 📱 Multi-Platform Navigation & Responsive Touch Controls
* **Smooth Horizontal Tab Navigation:** Touch-drag, mouse-wheel swipe, and navigation arrows with boundary snapping and scroll-padding for tablets and mobile devices.
* **Ambient Lighting Themes:** Dynamic Dark and Light modes with subtle glowing accents and zero UI clipping.

### 11. 🔤 Accessibility: Question Font Size Zoomer (`A / A+ / A++`)
* **Multi-Display Lab Compatibility:** Designed for institutional labs with mixed monitor sizes (from compact 14" screens to large 24" displays).
* **3-Pill Segmented Adjuster:** Students can toggle between **Standard (100% / `1rem`)**, **Large (118% / `1.18rem`)**, and **Extra Large (138% / `1.38rem`)** directly from the top navigation bar.
* **Persistent & Offline:** Preferences are stored in `localStorage` (`examshield_font_size`) and persist across page refreshes or device reboots.

### 12. 🎨 Hallmark Modern-Minimal Design & Custom UI Overlays
* **Custom Glassmorphic Modals:** Replaced native browser `alert()` and `confirm()` dialogs with sleek modern modals featuring backdrop-blur, dynamic action badges (`BATCH-01`), status-specific icons (Success / Warning / Danger), and keyboard `Esc` / `Enter` support.
* **Custom Dropdown Menus:** Replaced rigid OS-native `<select>` dropdowns with animated, rounded, theme-aware menus with checkmarks and active batch badges.

### 13. 🔌 100% Offline-First Bundling (Local Tailwind Runtime)
* **Air-Gapped LAN Autonomy:** Completely bundles `tailwind.cdn.js` directly within the local Express server (`src/public/tailwind.cdn.js` and `src/teacher-ui/tailwind.cdn.js`).
* **Zero CDN Hangs:** Eliminates external internet lookups to `cdn.tailwindcss.com`, preventing layout breaks or rendering freezes when operating on an isolated, non-internet lab network switch.

---

## 🛠️ Technology Stack

| Layer | Technology | Role |
|---|---|---|
| **Runtime** | Node.js (v20+ / Portable Embedded) | Host server execution engine |
| **Backend** | Express 5.x, CORS | REST API & static file delivery |
| **Database** | Better-SQLite3 (WAL Mode) | High-throughput ACID storage & concurrency |
| **Transport** | Socket.IO (v4.x) | Real-time bi-directional WebSocket events |
| **Packaging** | Windows Forms (.NET 4.8 / C#) | Native Setup Installer with Desktop Shortcut & Start Menu |
| **Documents** | Mammoth, Docx (v9.x) | Word `.docx` parsing & Base64 diagram extraction |
| **Spreadsheets**| ExcelJS | Multi-column styled Excel workbook generation |
| **Frontend** | HTML5, Bundled Tailwind CSS, Vanilla JS | Zero-dependency dark/light responsive UI |

---

## 🚀 Getting Started

### Option 1: Windows Setup Installer (Recommended)
1. Run **`ExamShield_LAN_v2.5.16_Setup.exe`**.
2. Select destination directory (Default: `C:\ExamShield LAN`).
3. The installer creates a Desktop shortcut (`ExamShield LAN - Teacher Control Center`) with custom shield icon and Start Menu program entries.
4. Launch and start testing!

### Option 2: Portable Zero-Install (USB Plug-and-Play)
1. Extract **`ExamShield LAN 🛡️ - Teacher Control Center.zip`** to any folder or USB drive.
2. Double-click **`ExamShield_Teacher_Server.exe`** (or `ExamShield_Teacher_Server.bat`).
3. The server starts in under 2 seconds. The URL (e.g. `http://192.168.1.15:3000`) is displayed on screen for students.

---

## 📁 Repository Structure

```
ExamShield-LAN/
├── scripts/
│   ├── build-distribution.ps1        # Automated build & packaging pipeline
│   ├── Installer.cs                  # C# Native Windows Setup installer source
│   └── Uninstaller.cs                # C# Native GUI uninstaller source
├── sample-papers/                    # Ready-to-import sample DOCX exams
│   ├── Hardware.docx
│   ├── Networking.docx
│   ├── Operating_Systems.docx
│   └── Service_Desk.docx
├── student-client-app/               # Standalone Electron student kiosk app
│   ├── main.js
│   └── package.json
├── teacher-server-app/               # Main Backend & Teacher Control Center
│   ├── package.json
│   ├── unitTests.js                  # 22 automated unit test suites
│   └── src/
│       ├── server.js                 # Express server & security headers
│       ├── database.js               # SQLite WAL schema & snapshot backup/restore
│       ├── examEngine.js             # Randomization, grading & competitive marking
│       ├── parser.js                 # Word DOCX & Base64 image extractor
│       ├── exporter.js               # Excel (.xlsx) & CSV generation
│       ├── routes/
│       │   ├── studentRoutes.js      # Student login, auto-save & submission APIs
│       │   └── teacherRoutes.js      # Admin control, batch manager & backup APIs
│       ├── teacher-ui/index.html     # Teacher dashboard (light/dark mode)
│       └── public/index.html         # Candidate exam portal (VCE style)
├── app.ico                           # Application shield icon
├── build.ps1                         # Root build helper
├── ExamShield_LAN_Documentation.docx # Technical Architecture specifications
├── Teacher_Instructions.txt          # Teacher & Invigilator Operations Guide
└── README.md                         # Product Documentation
```

---

## 🧪 Testing & Verification

ExamShield LAN includes an extensive test suite verifying mathematical grading accuracy, SQLite WAL transactions, session security, and regression defenses:

```bash
cd teacher-server-app
npm test
```

All 22 test suites pass with 100% success rate:
- Standard & Competitive (+4 / -1) Negative Marking
- SQLite WAL Concurrency & Safe Migrations
- Leaderboard Ranking & UTF-8 BOM CSV / Styled Excel Export
- Anti-Cheat & Student State Restoration
- Defensive Input Validation & DoS Protection

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
