# Detail Design Document
## Project Tracking Application

**Document Version:** 1.0  
**Date:** December 2025  
**Status:** Final  

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Database Design](#4-database-design)
5. [API Design](#5-api-design)
6. [Frontend Architecture](#6-frontend-architecture)
7. [Security Design](#7-security-design)
8. [Deployment Architecture](#8-deployment-architecture)
9. [Integration Points](#9-integration-points)
10. [Error Handling](#10-error-handling)
11. [Testing Strategy](#11-testing-strategy)

---

## 1. Introduction

### 1.1 Purpose
This Detail Design Document (DDD) provides comprehensive technical specifications for the Project Tracking Application. It serves as a reference for developers, system administrators, and technical stakeholders.

### 1.2 Scope
This document covers:
- System architecture and component design
- Database schema and relationships
- API specifications and endpoints
- Frontend component structure
- Security implementation
- Deployment configurations

### 1.3 References
- Functional Specification Document v1.0
- MongoDB Documentation
- FastAPI Documentation
- React Documentation

---

## 2. System Architecture

### 2.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                     │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                │
│   │   Browser   │    │   Mobile    │    │   Tablet    │                │
│   │   (React)   │    │  (Browser)  │    │  (Browser)  │                │
│   └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                │
└──────────┼──────────────────┼──────────────────┼────────────────────────┘
           │                  │                  │
           └──────────────────┼──────────────────┘
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         PRESENTATION LAYER                               │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                      Nginx (Reverse Proxy)                       │   │
│   │                      - SSL Termination                           │   │
│   │                      - Static File Serving                       │   │
│   │                      - API Routing (/api → Backend)              │   │
│   └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         APPLICATION LAYER                                │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                    FastAPI Backend Server                        │   │
│   │   ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │   │
│   │   │    Auth     │ │   Routes    │ │   Models    │               │   │
│   │   │  Middleware │ │  (Handlers) │ │  (Pydantic) │               │   │
│   │   └─────────────┘ └─────────────┘ └─────────────┘               │   │
│   │   ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │   │
│   │   │   Utils     │ │   Services  │ │  Validators │               │   │
│   │   │  (Helpers)  │ │  (Business) │ │   (Input)   │               │   │
│   │   └─────────────┘ └─────────────┘ └─────────────┘               │   │
│   └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           DATA LAYER                                     │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                      MongoDB Database                            │   │
│   │   ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │   │
│   │   │  users  │ │ phases  │ │substns  │ │progress │ │  audit  │  │   │
│   │   └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │   │
│   │   ┌─────────┐ ┌─────────┐ ┌─────────┐                          │   │
│   │   │ stages  │ │activits │ │  locks  │                          │   │
│   │   └─────────┘ └─────────┘ └─────────┘                          │   │
│   └─────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Component Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                                 │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                         App.js                                  │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │    │
│  │  │ AuthProvider │  │ Router       │  │ ToastProvider│          │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘          │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  ┌─────────────────────────┐  ┌─────────────────────────┐             │
│  │        PAGES            │  │       COMPONENTS        │             │
│  │  ┌───────────────────┐  │  │  ┌───────────────────┐  │             │
│  │  │ PublicDashboard   │  │  │  │ Header            │  │             │
│  │  │ AdminDashboard    │  │  │  │ TimezoneSelector  │  │             │
│  │  │ DataEntry         │  │  │  │ AdminPageHeader   │  │             │
│  │  │ StageActivityConfig│ │  │  │ PhaseTimelineChart│  │             │
│  │  │ UserManagement    │  │  │  │ WeeklyActivityWidget│ │            │
│  │  │ AuditTrail        │  │  │  │ ProgressWidget    │  │             │
│  │  │ Login             │  │  │  └───────────────────┘  │             │
│  │  └───────────────────┘  │  └─────────────────────────┘             │
│  └─────────────────────────┘                                          │
│                                                                        │
│  ┌─────────────────────────┐  ┌─────────────────────────┐             │
│  │        CONTEXTS         │  │          LIB            │             │
│  │  ┌───────────────────┐  │  │  ┌───────────────────┐  │             │
│  │  │ AuthContext       │  │  │  │ api.js            │  │             │
│  │  │ - user            │  │  │  │ timezone.js       │  │             │
│  │  │ - token           │  │  │  │ utils.js          │  │             │
│  │  │ - timezone        │  │  │  └───────────────────┘  │             │
│  │  └───────────────────┘  │  └─────────────────────────┘             │
│  └─────────────────────────┘                                          │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│                        BACKEND (FastAPI)                                │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │                         server.py                               │    │
│  │  ┌──────────────────────────────────────────────────────────┐  │    │
│  │  │                     API Router                            │  │    │
│  │  │  /api/auth/*      - Authentication                        │  │    │
│  │  │  /api/users/*     - User Management                       │  │    │
│  │  │  /api/phases/*    - Phase CRUD                            │  │    │
│  │  │  /api/substations/*- Substation CRUD                      │  │    │
│  │  │  /api/stages/*    - Stage CRUD                            │  │    │
│  │  │  /api/activities/*- Activity CRUD                         │  │    │
│  │  │  /api/progress/*  - Progress Updates                      │  │    │
│  │  │  /api/dashboard/* - Analytics                             │  │    │
│  │  │  /api/audit-logs/*- Audit Trail                           │  │    │
│  │  │  /api/lock/*      - Row Locking                           │  │    │
│  │  │  /api/excel/*     - Import/Export                         │  │    │
│  │  └──────────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  ┌─────────────────────────┐  ┌─────────────────────────┐             │
│  │       MODELS            │  │       UTILITIES         │             │
│  │  ┌───────────────────┐  │  │  ┌───────────────────┐  │             │
│  │  │ User, UserCreate  │  │  │  │ hash_password     │  │             │
│  │  │ Phase, PhaseCreate│  │  │  │ verify_password   │  │             │
│  │  │ Substation        │  │  │  │ create_jwt_token  │  │             │
│  │  │ Progress          │  │  │  │ decode_jwt_token  │  │             │
│  │  │ Stage, Activity   │  │  │  │ get_current_user  │  │             │
│  │  │ AuditLog          │  │  │  │ log_audit         │  │             │
│  │  └───────────────────┘  │  │  └───────────────────┘  │             │
│  └─────────────────────────┘  └─────────────────────────┘             │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.3 Data Flow Diagram

```
┌─────────┐     HTTP Request      ┌─────────┐     Query      ┌─────────┐
│ Browser │ ───────────────────▶  │ FastAPI │ ─────────────▶ │ MongoDB │
│         │                       │         │                │         │
│         │ ◀─────────────────── │         │ ◀───────────── │         │
└─────────┘     HTTP Response     └─────────┘     Result     └─────────┘


Detailed Flow for Progress Update:

┌──────────┐    ┌───────────┐    ┌───────────┐    ┌───────────┐    ┌─────────┐
│  User    │    │  React    │    │  Axios    │    │  FastAPI  │    │ MongoDB │
│          │    │  Component│    │  (HTTP)   │    │  Handler  │    │         │
└────┬─────┘    └─────┬─────┘    └─────┬─────┘    └─────┬─────┘    └────┬────┘
     │                │                │                │               │
     │ Click Checkbox │                │                │               │
     │───────────────▶│                │                │               │
     │                │ Update State   │                │               │
     │                │───────┐        │                │               │
     │                │       │        │                │               │
     │                │◀──────┘        │                │               │
     │                │                │                │               │
     │ Click Save     │                │                │               │
     │───────────────▶│                │                │               │
     │                │ PUT /api/progress/{id}          │               │
     │                │───────────────▶│                │               │
     │                │                │ Validate Token │               │
     │                │                │───────────────▶│               │
     │                │                │                │ Find Progress │
     │                │                │                │──────────────▶│
     │                │                │                │               │
     │                │                │                │◀──────────────│
     │                │                │                │ Update Doc    │
     │                │                │                │──────────────▶│
     │                │                │                │               │
     │                │                │                │◀──────────────│
     │                │                │                │ Log Audit     │
     │                │                │                │──────────────▶│
     │                │                │                │               │
     │                │                │◀───────────────│               │
     │                │◀───────────────│                │               │
     │ Show Toast     │                │                │               │
     │◀───────────────│                │                │               │
     │                │                │                │               │
```

---

## 3. Technology Stack

### 3.1 Frontend Technologies

| Technology | Version | Purpose |
|------------|---------|----------|
| React | 18.x | UI Framework |
| Tailwind CSS | 3.x | Styling |
| Recharts | 2.x | Charts & Visualization |
| Axios | 1.x | HTTP Client |
| React Router | 6.x | Routing |
| Lucide React | Latest | Icons |
| Sonner | Latest | Toast Notifications |
| shadcn/ui | Latest | UI Components |

### 3.2 Backend Technologies

| Technology | Version | Purpose |
|------------|---------|----------|
| Python | 3.11+ | Runtime |
| FastAPI | 0.100+ | Web Framework |
| Motor | 3.x | Async MongoDB Driver |
| Pydantic | 2.x | Data Validation |
| PyJWT | 2.x | JWT Authentication |
| bcrypt | 4.x | Password Hashing |
| openpyxl | 3.x | Excel Processing |
| uvicorn | 0.23+ | ASGI Server |

### 3.3 Database

| Technology | Version | Purpose |
|------------|---------|----------|
| MongoDB | 7.0 | Primary Database |

### 3.4 Infrastructure

| Technology | Version | Purpose |
|------------|---------|----------|
| Docker | 24.x | Containerization |
| Docker Compose | 2.x | Multi-container Orchestration |
| Nginx | Alpine | Reverse Proxy / Static Serving |

---

## 4. Database Design

### 4.1 Collection Schemas

#### 4.1.1 users
```javascript
{
  "id": "uuid-string",           // Primary key
  "username": "string",          // Unique, indexed
  "password": "string",          // bcrypt hashed
  "full_name": "string",         // Optional
  "role": "string",              // "master_admin" | "project_manager"
  "assigned_phases": ["string"], // Array of phase IDs
  "timezone": "string",          // IANA timezone (e.g., "Asia/Riyadh")
  "is_active": true,             // Boolean
  "created_at": "ISO-8601"       // Timestamp
}

// Indexes
db.users.createIndex({ "username": 1 }, { unique: true })
db.users.createIndex({ "id": 1 }, { unique: true })
```

#### 4.1.2 phases
```javascript
{
  "id": "uuid-string",
  "name": "string",
  "substation_count": 0,          // Target count
  "start_date": "YYYY-MM-DD",     // Optional
  "target_end_date": "YYYY-MM-DD",// Optional
  "stage_durations": [            // Optional, for auto-scheduling
    {
      "stage_id": "string",
      "duration_days": 14
    }
  ],
  "created_at": "ISO-8601"
}
```

#### 4.1.3 substations
```javascript
{
  "id": "uuid-string",
  "name": "string",
  "phase_id": "string",           // Foreign key to phases
  "region": "string",             // "Central"|"Southern"|"Western"|"Eastern"
  "category": "string",           // Optional
  "planned_start_date": "YYYY-MM-DD", // Optional
  "code": "string",               // Short code (e.g., "ALNB")
  "created_at": "ISO-8601"
}

// Indexes
db.substations.createIndex({ "phase_id": 1 })
db.substations.createIndex({ "region": 1 })
db.substations.createIndex({ "id": 1 }, { unique: true })
```

#### 4.1.4 stages
```javascript
{
  "id": "uuid-string",
  "name": "string",
  "order": 1,                     // Display order
  "color": "#hexcode",            // UI color
  "created_at": "ISO-8601"
}
```

#### 4.1.5 activities
```javascript
{
  "id": "uuid-string",
  "name": "string",
  "stage_id": "string",           // Foreign key to stages
  "weightage": 10,                // Progress weight (0-100)
  "order": 1,                     // Display order within stage
  "is_last_step": false,          // Marks substation complete when true
  "created_at": "ISO-8601"
}

// Indexes
db.activities.createIndex({ "stage_id": 1 })
```

#### 4.1.6 progress
```javascript
{
  "id": "uuid-string",
  "substation_id": "string",      // Foreign key
  "activity_id": "string",        // Foreign key
  "completed": false,             // Boolean
  "completed_at": "YYYY-MM-DD",   // Completion date
  "planned_date": "YYYY-MM-DD",   // Planned completion
  "planning_notes": "string",     // Notes for planning
  "notes": "string",              // Progress notes
  "attachments": [                // File attachments
    {
      "id": "string",
      "filename": "string",
      "original_name": "string",
      "uploaded_at": "ISO-8601",
      "uploaded_by": "string"
    }
  ],
  "updated_at": "ISO-8601",
  "updated_by": "string"
}

// Indexes
db.progress.createIndex({ "substation_id": 1, "activity_id": 1 })
db.progress.createIndex({ "completed_at": 1 })
```

#### 4.1.7 audit_logs
```javascript
{
  "id": "uuid-string",
  "user_id": "string",
  "username": "string",
  "action": "string",             // "create"|"update"|"delete"
  "entity_type": "string",        // "progress"|"user"|"phase"|etc.
  "entity_id": "string",
  "entity_name": "string",
  "changes": {                    // For updates
    "field_name": {
      "old": "previous value",
      "new": "new value"
    }
  },
  "details": "string",            // Optional description
  "timestamp": "ISO-8601"         // UTC timestamp
}

// Indexes
db.audit_logs.createIndex({ "timestamp": -1 })
db.audit_logs.createIndex({ "user_id": 1 })
db.audit_logs.createIndex({ "entity_type": 1 })
```

#### 4.1.8 locks
```javascript
{
  "substation_id": "string",      // Primary key
  "user_id": "string",
  "username": "string",
  "locked_at": "ISO-8601",
  "version": 1                    // Optimistic locking version
}

// TTL Index - auto-expire after 5 minutes
db.locks.createIndex({ "locked_at": 1 }, { expireAfterSeconds: 300 })
```

### 4.2 Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     phases      │       │   substations   │       │    progress     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │──┐    │ id (PK)         │──┐    │ id (PK)         │
│ name            │  │    │ name            │  │    │ substation_id(FK│◀─┐
│ substation_count│  └───▶│ phase_id (FK)   │  └───▶│ activity_id (FK)│◀─┼─┐
│ start_date      │       │ region          │       │ completed       │  │ │
│ target_end_date │       │ category        │       │ completed_at    │  │ │
│ stage_durations │       │ planned_start   │       │ planned_date    │  │ │
│ created_at      │       │ code            │       │ notes           │  │ │
└─────────────────┘       │ created_at      │       │ attachments     │  │ │
                          └─────────────────┘       │ updated_at      │  │ │
                                                    │ updated_by      │  │ │
┌─────────────────┐       ┌─────────────────┐       └─────────────────┘  │ │
│     stages      │       │   activities    │                            │ │
├─────────────────┤       ├─────────────────┤                            │ │
│ id (PK)         │──┐    │ id (PK)         │────────────────────────────┘ │
│ name            │  │    │ name            │                              │
│ order           │  └───▶│ stage_id (FK)   │                              │
│ color           │       │ weightage       │                              │
│ created_at      │       │ order           │                              │
└─────────────────┘       │ is_last_step    │                              │
                          │ created_at      │                              │
                          └─────────────────┘                              │
                                                                           │
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐    │
│     users       │       │   audit_logs    │       │     locks       │    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤    │
│ id (PK)         │──┐    │ id (PK)         │       │ substation_id(FK│────┘
│ username        │  │    │ user_id (FK)    │◀──────│ user_id (FK)    │
│ password        │  │    │ username        │       │ username        │
│ full_name       │  └───▶│ action          │       │ locked_at       │
│ role            │       │ entity_type     │       │ version         │
│ assigned_phases │       │ entity_id       │       └─────────────────┘
│ timezone        │       │ entity_name     │
│ is_active       │       │ changes         │
│ created_at      │       │ timestamp       │
└─────────────────┘       └─────────────────┘
```

---

## 5. API Design

### 5.1 API Overview

**Base URL:** `/api`  
**Authentication:** Bearer Token (JWT)  
**Content-Type:** `application/json`

### 5.2 Authentication Endpoints

#### POST /api/auth/login
Authenticate user and receive JWT token.

**Request:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "username": "admin",
    "full_name": "Administrator",
    "role": "master_admin",
    "assigned_phases": [],
    "timezone": "Asia/Riyadh",
    "is_active": true,
    "created_at": "2025-01-01T00:00:00Z"
  }
}
```

**Error Responses:**
- `401` - Invalid credentials
- `403` - Account deactivated

#### POST /api/auth/register
Register new user (requires authentication).

**Request:**
```json
{
  "username": "string",
  "password": "string",
  "full_name": "string",
  "role": "project_manager",
  "assigned_phases": ["phase-id-1"]
}
```

### 5.3 Dashboard Endpoints

#### GET /api/dashboard/analytics
Get analytics data for dashboard.

**Query Parameters:**
- `phase_id` (optional): Filter by phase

**Response (200):**
```json
{
  "overall_progress": 45.5,
  "total_substations": 50,
  "completed_substations": [
    {
      "substation_id": "uuid",
      "substation_name": "Al Nabaj",
      "region": "Central",
      "completion_date": "2025-01-15"
    }
  ],
  "progress_by_stage": [
    {
      "stage_id": "uuid",
      "stage_name": "Survey",
      "completed": 25,
      "total": 50,
      "percentage": 50.0
    }
  ],
  "progress_by_region": [
    {
      "region": "Central",
      "completed": 10,
      "total": 20,
      "percentage": 50.0
    }
  ],
  "timeline_data": [
    {
      "date": "2025-01-01",
      "actual": 10.5,
      "planned": 12.0,
      "Central": 15.0,
      "Southern": 8.0
    }
  ]
}
```

#### GET /api/dashboard/weekly-activity
Get this week's activity summary.

**Response (200):**
```json
{
  "recently_completed": [
    {
      "substation_id": "uuid",
      "substation_name": "Al Nabaj",
      "completion_date": "2025-01-15",
      "activity_name": "Testing"
    }
  ],
  "recently_completed_count": 3,
  "in_progress": [
    {
      "substation_id": "uuid",
      "substation_name": "Riyadh South",
      "progress_percent": 65,
      "current_stage": "Installation"
    }
  ],
  "in_progress_count": 12,
  "coming_up": [
    {
      "substation_id": "uuid",
      "substation_name": "Jeddah West",
      "earliest_date": "2025-01-20",
      "activity_name": "Survey"
    }
  ],
  "coming_up_count": 5
}
```

### 5.4 Progress Endpoints

#### GET /api/progress
Get progress records with filtering.

**Query Parameters:**
- `substation_id` (optional)
- `activity_id` (optional)
- `phase_id` (optional)

#### PUT /api/progress/{substation_id}/{activity_id}
Update progress for a specific substation/activity.

**Request:**
```json
{
  "completed": true,
  "completed_at": "2025-01-15",
  "notes": "Completed successfully",
  "planned_date": "2025-01-10",
  "planning_notes": "Scheduled for Q1"
}
```

**Response (200):**
```json
{
  "id": "uuid",
  "substation_id": "uuid",
  "activity_id": "uuid",
  "completed": true,
  "completed_at": "2025-01-15",
  "notes": "Completed successfully",
  "updated_at": "2025-01-15T10:30:00Z",
  "updated_by": "admin"
}
```

### 5.5 User Management Endpoints

#### GET /api/users
List all users (Master Admin only).

#### GET /api/users/me
Get current user's profile.

#### PUT /api/users/me/timezone
Update current user's timezone.

**Request:**
```json
{
  "timezone": "Asia/Riyadh"
}
```

#### PUT /api/users/{user_id}
Update user details (Master Admin only).

### 5.6 Audit Log Endpoints

#### GET /api/audit-logs
Get audit log entries with pagination.

**Query Parameters:**
- `page` (default: 0)
- `limit` (default: 50)
- `action` (optional): create|update|delete
- `entity_type` (optional): progress|user|etc.
- `user_id` (optional)
- `start_date` (optional)
- `end_date` (optional)

**Response (200):**
```json
{
  "logs": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "username": "admin",
      "action": "update",
      "entity_type": "progress",
      "entity_id": "uuid",
      "entity_name": "Al Nabaj - Survey",
      "changes": {
        "completed": {
          "old": false,
          "new": true
        }
      },
      "timestamp": "2025-01-15T10:30:00Z"
    }
  ],
  "total": 150,
  "page": 0,
  "limit": 50
}
```

### 5.7 Health Check Endpoint

#### GET /api/health
Health check for monitoring.

**Response (200):**
```json
{
  "status": "healthy",
  "service": "project-tracker-backend",
  "database": "connected",
  "timestamp": "2025-01-15T10:30:00Z"
}
```

### 5.8 Error Response Format

All errors follow this format:

```json
{
  "detail": "Error message describing what went wrong"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (e.g., locked resource)
- `500` - Internal Server Error

---

## 6. Frontend Architecture

### 6.1 Directory Structure

```
frontend/
├── public/
│   ├── index.html
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── ui/                    # shadcn/ui components
│   │   │   ├── button.jsx
│   │   │   ├── input.jsx
│   │   │   ├── select.jsx
│   │   │   └── ...
│   │   ├── Header.js              # App headers
│   │   ├── AdminPageHeader.js     # Admin page header with nav
│   │   ├── TimezoneSelector.js    # Timezone picker
│   │   ├── PhaseTimelineChart.js  # Progress timeline
│   │   └── WeeklyActivityWidget.js# Activity summary
│   ├── contexts/
│   │   └── AuthContext.js         # Authentication state
│   ├── lib/
│   │   ├── api.js                 # API client functions
│   │   ├── timezone.js            # Timezone utilities
│   │   └── utils.js               # General utilities
│   ├── pages/
│   │   ├── PublicDashboard.js     # Main dashboard
│   │   ├── AdminDashboard.js      # Admin home
│   │   ├── DataEntry.js           # Progress updates
│   │   ├── StageActivityConfig.js # Configuration
│   │   ├── UserManagement.js      # User admin
│   │   ├── AuditTrail.js          # Audit logs
│   │   └── Login.js               # Authentication
│   ├── App.js                     # Root component
│   ├── index.js                   # Entry point
│   └── index.css                  # Global styles
├── package.json
├── tailwind.config.js
└── craco.config.js
```

### 6.2 State Management

#### AuthContext
```javascript
// State
{
  user: User | null,       // Current user object
  token: string | null,    // JWT token
  loading: boolean,        // Auth loading state
  timezone: string,        // User's timezone
}

// Actions
login(token, user)         // Set auth state
logout()                   // Clear auth state
setTimezone(tz)            // Update timezone
```

### 6.3 Component Specifications

#### PhaseTimelineChart
**Props:**
- `analytics`: Dashboard analytics data
- `substations`: Array of substations
- `progress`: Array of progress records
- `activities`: Array of activities

**Features:**
- Recharts ComposedChart
- Actual vs Planned lines
- Region-specific lines (toggleable)
- Milestone markers with counts
- Horizontal scrolling
- Auto-scroll to current date
- Custom tooltip

#### TimezoneSelector
**Props:**
- `compact`: boolean (header vs settings mode)

**Features:**
- Dropdown with common timezones
- Auto-detect button
- Persists to localStorage and server
- Real-time UI update

### 6.4 Routing Configuration

```javascript
<Routes>
  {/* Public Routes */}
  <Route path="/" element={<PublicDashboard />} />
  <Route path="/login" element={<Login />} />
  
  {/* Protected Routes */}
  <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
  <Route path="/admin/data-entry" element={<ProtectedRoute><DataEntry /></ProtectedRoute>} />
  <Route path="/admin/config" element={<ProtectedRoute><StageActivityConfig /></ProtectedRoute>} />
  
  {/* Master Admin Routes */}
  <Route path="/admin/users" element={<ProtectedRoute requireAdmin><UserManagement /></ProtectedRoute>} />
  <Route path="/admin/audit" element={<ProtectedRoute requireAdmin><AuditTrail /></ProtectedRoute>} />
</Routes>
```

---

## 7. Security Design

### 7.1 Authentication Flow

```
┌────────┐                    ┌────────┐                    ┌────────┐
│ Client │                    │ Server │                    │   DB   │
└───┬────┘                    └───┬────┘                    └───┬────┘
    │                             │                             │
    │ POST /auth/login            │                             │
    │ {username, password}        │                             │
    │────────────────────────────▶│                             │
    │                             │ Find user by username       │
    │                             │────────────────────────────▶│
    │                             │                             │
    │                             │◀────────────────────────────│
    │                             │                             │
    │                             │ bcrypt.verify(password)     │
    │                             │─────────┐                   │
    │                             │         │                   │
    │                             │◀────────┘                   │
    │                             │                             │
    │                             │ Generate JWT                │
    │                             │─────────┐                   │
    │                             │         │                   │
    │                             │◀────────┘                   │
    │                             │                             │
    │ {token, user}               │                             │
    │◀────────────────────────────│                             │
    │                             │                             │
    │ Store token in localStorage │                             │
    │─────────┐                   │                             │
    │         │                   │                             │
    │◀────────┘                   │                             │
```

### 7.2 JWT Token Structure

```json
// Header
{
  "alg": "HS256",
  "typ": "JWT"
}

// Payload
{
  "user_id": "uuid-string",
  "username": "admin",
  "exp": 1705401600    // Expiration timestamp
}

// Signature
HMACSHA256(
  base64UrlEncode(header) + "." + base64UrlEncode(payload),
  secret
)
```

### 7.3 Authorization Middleware

```python
async def get_current_user(credentials: HTTPAuthorizationCredentials):
    """
    1. Extract token from Authorization header
    2. Decode and validate JWT
    3. Check token expiration
    4. Fetch user from database
    5. Verify user is active
    6. Return user dict or raise HTTPException
    """

def require_master_admin(current_user: Dict):
    """
    Verify user has master_admin role
    Raise 403 if not authorized
    """
```

### 7.4 Security Measures

| Measure | Implementation |
|---------|----------------|
| Password Hashing | bcrypt with salt |
| Token Security | HS256 signed JWT, 24h expiry |
| CORS | Configured for allowed origins |
| Input Validation | Pydantic models |
| SQL Injection | N/A (MongoDB with parameterized queries) |
| XSS Protection | React auto-escaping, CSP headers |
| HTTPS | Nginx SSL termination |

---

## 8. Deployment Architecture

### 8.1 Docker Deployment

```
┌─────────────────────────────────────────────────────────────────┐
│                      Docker Host                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    Docker Network                          │  │
│  │                                                            │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐│  │
│  │  │  frontend   │  │   backend   │  │      mongodb        ││  │
│  │  │   (nginx)   │  │  (uvicorn)  │  │     (mongod)        ││  │
│  │  │             │  │             │  │                     ││  │
│  │  │  Port 80    │  │  Port 8001  │  │    Port 27017       ││  │
│  │  │  ────────   │  │  ──────────  │  │    ───────────      ││  │
│  │  │ /           │──│▶/api        │──│▶project_tracker     ││  │
│  │  │ /static     │  │             │  │                     ││  │
│  │  └─────────────┘  └─────────────┘  └─────────────────────┘│  │
│  │         │                                    │            │  │
│  │         │                                    │            │  │
│  │         ▼                                    ▼            │  │
│  │  ┌─────────────┐                    ┌─────────────────────┐│  │
│  │  │ Static Files│                    │   mongodb_data      ││  │
│  │  │  (volume)   │                    │     (volume)        ││  │
│  │  └─────────────┘                    └─────────────────────┘│  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
           │
           │ Port 80 (HTTP)
           ▼
    ┌──────────────┐
    │   Internet   │
    └──────────────┘
```

### 8.2 Container Specifications

#### Frontend Container
```dockerfile
FROM node:18-alpine AS builder
# Build React app

FROM nginx:alpine
# Serve static files
# Proxy /api to backend

EXPOSE 80
HEALTHCHECK --interval=30s CMD wget -q --spider http://localhost:80/health
```

#### Backend Container
```dockerfile
FROM python:3.11-slim

# Install dependencies
# Copy application
# Run as non-root user

EXPOSE 8001
HEALTHCHECK --interval=30s CMD curl -f http://localhost:8001/api/health
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
```

#### MongoDB Container
```yaml
image: mongo:7.0
volumes:
  - mongodb_data:/data/db
  - ./docker/mongo-init.js:/docker-entrypoint-initdb.d/
HEALTHCHECK: mongosh --eval 'db.runCommand("ping")'
```

### 8.3 Environment Configuration

| Variable | Service | Description |
|----------|---------|-------------|
| MONGO_URL | Backend | MongoDB connection string |
| DB_NAME | Backend | Database name |
| JWT_SECRET | Backend | JWT signing secret |
| REACT_APP_BACKEND_URL | Frontend | API base URL |
| MONGO_ROOT_USERNAME | MongoDB | Root username |
| MONGO_ROOT_PASSWORD | MongoDB | Root password |

---

## 9. Integration Points

### 9.1 External System Interfaces

Currently, the system operates as a standalone application with no external integrations. Future integration points may include:

| System | Purpose | Status |
|--------|---------|--------|
| Email Service | Notifications | Planned |
| SSO/LDAP | Enterprise auth | Planned |
| ERP Systems | Data sync | Future |
| Document Management | File storage | Future |

### 9.2 File System Integration

File attachments are stored in the local filesystem:

```
/app/backend/uploads/
└── {substation_code}/
    └── {activity_name}/
        └── {uuid}_{original_filename}
```

---

## 10. Error Handling

### 10.1 Backend Error Handling

```python
# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

# Validation errors (automatic via Pydantic)
# Returns 422 with field-level error details

# Business logic errors
raise HTTPException(
    status_code=400|401|403|404|409,
    detail="Descriptive error message"
)
```

### 10.2 Frontend Error Handling

```javascript
// API interceptor for auth errors
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Token expired - redirect to login
      logout();
      navigate('/login');
    }
    return Promise.reject(error);
  }
);

// Component-level error handling
try {
  await api.updateProgress(data);
  toast.success('Changes saved');
} catch (error) {
  toast.error(error.response?.data?.detail || 'Failed to save');
}
```

### 10.3 Error Codes Reference

| Code | Meaning | User Action |
|------|---------|-------------|
| 400 | Invalid request data | Check input values |
| 401 | Not authenticated | Login required |
| 403 | Not authorized | Contact admin |
| 404 | Resource not found | Check URL/ID |
| 409 | Conflict (locked) | Wait and retry |
| 500 | Server error | Contact support |

---

## 11. Testing Strategy

### 11.1 Testing Levels

| Level | Scope | Tools |
|-------|-------|-------|
| Unit | Individual functions | pytest, Jest |
| Integration | API endpoints | pytest, httpx |
| E2E | Full user flows | Playwright |
| Performance | Load testing | locust |

### 11.2 Test Coverage Targets

| Component | Target Coverage |
|-----------|----------------|
| Backend API | 80% |
| Frontend Components | 70% |
| Critical Paths | 100% |

### 11.3 Test Categories

#### Backend Tests
```python
# tests/test_auth.py
def test_login_success()
def test_login_invalid_credentials()
def test_login_inactive_user()

# tests/test_progress.py
def test_update_progress()
def test_update_progress_unauthorized()
def test_update_locked_substation()

# tests/test_audit.py
def test_audit_log_created()
def test_audit_log_query_filters()
```

#### Frontend Tests
```javascript
// __tests__/Dashboard.test.js
test('renders dashboard widgets')
test('filters by phase')
test('displays timeline chart')

// __tests__/DataEntry.test.js
test('updates checkbox state')
test('shows unsaved changes indicator')
test('saves changes on button click')
```

### 11.4 CI/CD Integration

```yaml
# .github/workflows/test.yml
steps:
  - name: Backend Tests
    run: |
      cd backend
      pytest --cov=. --cov-report=xml
      
  - name: Frontend Tests
    run: |
      cd frontend
      yarn test --coverage
      
  - name: E2E Tests
    run: |
      docker-compose -f docker-compose.test.yml up -d
      npx playwright test
```

---

## Appendix A: API Reference Quick Card

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/health | No | Health check |
| POST | /api/auth/login | No | User login |
| POST | /api/auth/register | Yes | Create user |
| GET | /api/dashboard/analytics | No | Dashboard data |
| GET | /api/dashboard/weekly-activity | No | Weekly summary |
| GET | /api/phases | No | List phases |
| GET | /api/substations | No | List substations |
| GET | /api/stages | No | List stages |
| GET | /api/activities | No | List activities |
| GET | /api/progress | No | List progress |
| PUT | /api/progress/{sid}/{aid} | Yes | Update progress |
| POST | /api/lock/{sid} | Yes | Lock substation |
| DELETE | /api/lock/{sid} | Yes | Unlock substation |
| GET | /api/users | Admin | List users |
| PUT | /api/users/{id} | Admin | Update user |
| GET | /api/users/me | Yes | Current user |
| PUT | /api/users/me/timezone | Yes | Update timezone |
| GET | /api/audit-logs | Admin | Audit trail |

---

## Appendix B: Database Indexes Summary

```javascript
// Performance indexes
db.users.createIndex({ "username": 1 }, { unique: true })
db.users.createIndex({ "id": 1 }, { unique: true })
db.substations.createIndex({ "phase_id": 1 })
db.substations.createIndex({ "region": 1 })
db.progress.createIndex({ "substation_id": 1, "activity_id": 1 })
db.progress.createIndex({ "completed_at": 1 })
db.audit_logs.createIndex({ "timestamp": -1 })
db.audit_logs.createIndex({ "user_id": 1 })

// TTL index for auto-expiring locks
db.locks.createIndex({ "locked_at": 1 }, { expireAfterSeconds: 300 })
```

---

## Document Approval

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Technical Lead | | | |
| Solution Architect | | | |
| Security Reviewer | | | |
| DevOps Lead | | | |

---

*End of Detail Design Document*
