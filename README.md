# Global Class Offering Booking System Backend

A production-ready, highly robust backend service for a global live-learning platform where teachers conduct online classes for students across different countries and timezones. 

This system handles timezone conversions natively and employs strict database transaction pessimistic row-locking to enforce session overlap rules under high concurrency.

---

## 🚀 Tech Stack

* **Runtime:** Node.js (v18+)
* **Framework:** Express.js (ES Modules syntax)
* **Database:** PostgreSQL (via native `pg` connection pool)
* **Timezone Engine:** Luxon
* **Validation:** Express-Validator
* **Development Tooling:** Nodemon

---

## 📂 Layered Architecture & Directory Structure

The codebase is engineered with a strict **modular layered architecture** to isolate routes, controllers, and services.

```
src/
├── app.js                     # Express app setup & route bindings
├── server.js                  # HTTP server listener entrypoint
├── lib/
│   └── db.js                  # PostgreSQL pg Pool configuration
├── middlewares/
│   └── errorHandler.js        # Centralized HTTP & operational error handler
├── utils/
│   ├── timezone.js            # Luxon timezone parsing & conversion helpers
│   └── conflict.js            # Time interval overlap detection math
├── scripts/
│   ├── schema.sql             # Full DDL for tables, unique constraints, & indices
│   ├── migrate.js             # Self-healing auto-database creation & DDL runner
│   ├── seed.js                # Initial database content population script
│   └── verify.js              # Functional & parallel concurrency verification engine
└── modules/
    ├── teacher/               # Teacher offerings and session scheduling
    │   ├── teacher.routes.js
    │   ├── teacher.controller.js
    │   └── teacher.service.js
    ├── parent/                # Parent local timezone views and booked listings
    │   ├── parent.routes.js
    │   ├── parent.controller.js
    │   └── parent.service.js
    ├── offering/              # Course setup utilities
    │   ├── offering.routes.js
    │   ├── offering.controller.js
    │   └── offering.service.js
    ├── session/               # Symmetrical session module skeleton
    │   ├── session.routes.js
    │   ├── session.controller.js
    │   └── session.service.js
    └── booking/               # Core transactional booking engine
        ├── booking.routes.js
        ├── booking.controller.js
        └── booking.service.js
```

---

## 🔒 Concurrency Handling Strategy (Pessimistic Locking)

To prevent race conditions where a parent attempts overlapping bookings simultaneously through multiple parallel requests:

1. **Transaction Wrapping:** The entire booking process runs inside a database transaction (`BEGIN` and `COMMIT` / `ROLLBACK`).
2. **Pessimistic Row-Level Lock:** Immediately inside the transaction, the parent's row is locked using `FOR UPDATE`:
   ```sql
   SELECT id FROM parents WHERE id = $1 FOR UPDATE;
   ```
3. **Serialized Evaluation:** Since any other parallel connection attempting a booking for the *same parent* must wait to acquire this lock, requests are processed serially.
4. **Re-check Overlaps:** Within the transaction context, we fetch the parent's current booked sessions, evaluate overlap math against the new offering sessions, and insert the booking only if zero conflicts are present.

---

## 🌍 Timezone Handling Strategy

* **Storage (UTC):** All meeting start and end times are stored in PostgreSQL using the `TIMESTAMP WITH TIME ZONE` (`TIMESTAMPTZ`) data type. This stores the absolute UTC instant.
* **Teacher Offering Creation:** Local time inputs (e.g., `2026-06-13 18:00`) are parsed contextually in the teacher's timezone (or custom offering timezone) and converted to UTC dates using `Luxon`:
  ```javascript
  DateTime.fromFormat(localStr, "yyyy-MM-dd HH:mm", { zone: teacherZone }).toUTC().toJSDate();
  ```
* **Parent Schedules:** When parents fetch available offerings or booked sessions, we fetch their configured local timezone (e.g., `America/New_York`) and translate the UTC Date to their local string representation:
  ```javascript
  DateTime.fromJSDate(utcDate).setZone(parentZone).toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
  ```

---

## 🛠️ Setup & Local Execution

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and a **PostgreSQL** instance running locally.

### 2. Configure Environment
Create a `.env` file in the root directory (or edit the created `.env`):
```env
PORT=5000

DB_USER=postgres
DB_PASSWORD=YourPasswordHere
DB_HOST=localhost
DB_PORT=5432
DB_NAME=global_class_booking
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Create and Migrate Database
Run the self-healing migration runner. It will automatically check if the `global_class_booking` database exists, create it if missing, and run DDL commands to establish all tables, indexes, and cascades:
```bash
npm run db:migrate
```

### 5. Seed Database
Populate courses, teachers, and parents to prepare for local API execution:
```bash
npm run db:seed
```

### 6. Run Functional & Concurrency Verification
Run the pre-configured end-to-end verification script to automatically demonstrate timezone translations, booking rule enforcement, and concurrent race-condition prevention under raw parallel requests:
```bash
node src/scripts/verify.js
```

### 7. Run Server in Development Mode
```bash
npm run dev
```

---

## 📖 API Documentation

### 1. Teacher Module
* **Create Teacher Profile:** `POST /api/teachers`
  * Body: `{"name": "Anjali Sharma", "email": "anjali@undoschool.com", "timezone": "Asia/Kolkata"}`
* **Create Offering (with Sessions):** `POST /api/teachers/offerings`
  * Body:
    ```json
    {
      "courseId": "course-uuid",
      "teacherId": "teacher-uuid",
      "title": "Minecraft Saturday Batch",
      "timezone": "Asia/Kolkata",
      "sessions": [
        { "startTime": "2026-06-13 18:00", "endTime": "2026-06-13 19:00" }
      ]
    }
    ```
* **Add Sessions to Offering:** `POST /api/teachers/offerings/:offeringId/sessions`
  * Body:
    ```json
    {
      "sessions": [
        { "startTime": "2026-06-20 18:00", "endTime": "2026-06-20 19:00" }
      ]
    }
    ```
* **Get Teacher Offerings:** `GET /api/teachers/:teacherId/offerings`

### 2. Parent Module
* **Create Parent Profile:** `POST /api/parents`
  * Body: `{"name": "Michael Miller", "email": "michael@gmail.com", "timezone": "America/New_York"}`
* **Get Available Offerings (Local Timezone Translation):** `GET /api/parents/:parentId/offerings`
* **Get Bookings (Local Timezone Translation):** `GET /api/parents/:parentId/bookings`

### 3. Booking Module
* **Book Offering (Safe Lock & Overlap Check):** `POST /api/bookings`
  * Body: `{"parentId": "parent-uuid", "offeringId": "offering-uuid"}`

### 4. Course Setup (Convenience)
* **Create Course:** `POST /api/offerings/courses`
  * Body: `{"title": "Minecraft Coding"}`
