# Functional Specification Document
## Project Tracking Application

**Document Version:** 1.0  
**Date:** December 2025  
**Status:** Final  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Project Overview](#2-project-overview)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Functional Requirements](#4-functional-requirements)
5. [User Interface Specifications](#5-user-interface-specifications)
6. [Business Rules](#6-business-rules)
7. [Data Requirements](#7-data-requirements)
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [Glossary](#9-glossary)

---

## 1. Executive Summary

### 1.1 Purpose
This document defines the functional specifications for the **Project Tracking Application**, a web-based system designed to track project execution status across multiple projects (phases), regions, and substations. The application provides real-time visibility into project progress through an intuitive dashboard and enables project managers to efficiently update and manage project data.

### 1.2 Scope
The application covers:
- Public dashboard for stakeholder visibility
- Secure admin portal for data management
- Multi-region, multi-phase project tracking
- Configurable workflow stages and activities
- Comprehensive audit trail
- User management with role-based access control
- Timezone-aware data presentation

### 1.3 Target Audience
- **Project Stakeholders**: View real-time project progress
- **Project Managers**: Update progress data and manage planning
- **Master Administrators**: Manage users, configurations, and audit trails

### 1.4 Document Conventions
| Priority | Description |
|----------|-------------|
| P0 | Critical - Must have for MVP |
| P1 | High - Important for full functionality |
| P2 | Medium - Enhances user experience |
| P3 | Low - Nice to have |

---

## 2. Project Overview

### 2.1 Business Context
The Project Tracking Application addresses the need for centralized visibility and management of large-scale infrastructure projects spanning multiple geographic regions. Key business drivers include:

- **Transparency**: Provide stakeholders with real-time project status
- **Accountability**: Track who made changes and when
- **Efficiency**: Streamline data entry and progress updates
- **Scalability**: Support multiple concurrent projects and users

### 2.2 System Context Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Project Tracking System                       │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────────┐  │
│  │   Public    │    │    Admin    │    │    Master Admin     │  │
│  │  Dashboard  │    │   Portal    │    │      Portal         │  │
│  │             │    │             │    │                     │  │
│  │ • Progress  │    │ • Data Entry│    │ • User Management   │  │
│  │ • Charts    │    │ • Planning  │    │ • Audit Trail       │  │
│  │ • Timeline  │    │ • Config    │    │ • All Admin Features│  │
│  └─────────────┘    └─────────────┘    └─────────────────────┘  │
│                              │                                   │
│                    ┌─────────▼─────────┐                        │
│                    │     Database      │                        │
│                    │     (MongoDB)     │                        │
│                    └───────────────────┘                        │
└─────────────────────────────────────────────────────────────────┘
```

### 2.3 Key Features Summary

| Feature | Description | Priority |
|---------|-------------|----------|
| Public Dashboard | Real-time progress visualization | P0 |
| Progress Timeline | Interactive chart with milestones | P0 |
| Data Entry | Excel-like interface for updates | P0 |
| Mass Planning | Bulk date assignment | P0 |
| User Management | Role-based access control | P0 |
| Audit Trail | Complete change history | P0 |
| Timezone Support | Multi-region time handling | P1 |
| Stage Configuration | Customizable workflow | P1 |
| File Attachments | Document management | P2 |
| Excel Export/Import | Bulk data operations | P2 |

---

## 3. User Roles & Permissions

### 3.1 Role Definitions

#### 3.1.1 Public User (Unauthenticated)
- **Description**: Any visitor accessing the public dashboard
- **Access Level**: Read-only
- **Capabilities**:
  - View public dashboard
  - View progress charts and statistics
  - Select and filter by phase
  - View timeline with milestones

#### 3.1.2 Project Manager
- **Description**: Authenticated user responsible for updating project data
- **Access Level**: Read/Write (restricted)
- **Capabilities**:
  - All Public User capabilities
  - Access admin dashboard
  - Update progress for assigned projects
  - Manage planning dates
  - Use mass planning tools
  - Export data to Excel
  - Upload file attachments

#### 3.1.3 Master Admin
- **Description**: System administrator with full access
- **Access Level**: Full access
- **Capabilities**:
  - All Project Manager capabilities
  - Create/Edit/Delete users
  - Assign projects to users
  - View audit trail
  - Configure stages and activities
  - Access all projects regardless of assignment

### 3.2 Permission Matrix

| Feature | Public | Project Manager | Master Admin |
|---------|--------|-----------------|---------------|
| View Dashboard | ✓ | ✓ | ✓ |
| View Progress | ✓ | ✓ | ✓ |
| Edit Progress | ✗ | ✓ (assigned) | ✓ (all) |
| Mass Planning | ✗ | ✓ | ✓ |
| User Management | ✗ | ✗ | ✓ |
| Audit Trail | ✗ | ✗ | ✓ |
| Stage Config | ✗ | ✗ | ✓ |
| Export Data | ✗ | ✓ | ✓ |

---

## 4. Functional Requirements

### 4.1 Public Dashboard (FR-100)

#### FR-101: Dashboard Overview
**Priority:** P0  
**Description:** The system shall display an overview dashboard showing aggregate project statistics.

**Acceptance Criteria:**
- Display total substations count
- Show completion percentage
- Display progress by stage
- Show progress by region
- Auto-refresh data periodically

#### FR-102: Phase Selection
**Priority:** P0  
**Description:** Users shall be able to filter dashboard data by selecting a specific phase.

**Acceptance Criteria:**
- Dropdown selector in header
- "All Phases" option available
- Dashboard updates immediately on selection
- Phase date range displayed when selected

#### FR-103: Progress Timeline Chart
**Priority:** P0  
**Description:** The system shall display an interactive timeline showing actual vs planned progress.

**Acceptance Criteria:**
- X-axis: Date timeline
- Y-axis: Progress percentage (0-100%)
- Actual progress line (solid)
- Planned progress line (dashed)
- Region-specific lines (toggleable)
- Milestone markers showing completions
- Horizontal scrolling for long timelines
- Auto-scroll to current date

#### FR-104: Milestone Markers
**Priority:** P1  
**Description:** The timeline shall display milestone markers indicating substation completions.

**Acceptance Criteria:**
- Solid markers for completed substations
- Hollow markers for planned completion dates
- Count displayed when multiple completions on same date
- Different shapes per region (circle, square, diamond, triangle)
- Tooltip showing substation details on hover

#### FR-105: Weekly Activity Widget
**Priority:** P1  
**Description:** Display a summary of recent and upcoming site activities.

**Acceptance Criteria:**
- Show recently completed substations (last 7 days)
- Show substations in progress with percentage
- Show upcoming planned activities (next 7 days)
- Counts for each category

#### FR-106: Progress by Stage Widget
**Priority:** P0  
**Description:** Display progress breakdown by implementation stage.

**Acceptance Criteria:**
- List all configured stages
- Show count of substations at each stage
- Visual progress indicator per stage
- Color coding for stage status

#### FR-107: Progress by Region Widget
**Priority:** P0  
**Description:** Display progress breakdown by geographic region.

**Acceptance Criteria:**
- List all regions (Central, Southern, Western, Eastern)
- Show completion percentage per region
- Visual progress bars
- Substation count per region

---

### 4.2 Authentication & Authorization (FR-200)

#### FR-201: User Login
**Priority:** P0  
**Description:** The system shall provide secure user authentication.

**Acceptance Criteria:**
- Username/password login form
- JWT token-based authentication
- Token expiration (24 hours default)
- Secure password hashing (bcrypt)
- Error messages for invalid credentials

#### FR-202: Session Management
**Priority:** P0  
**Description:** The system shall manage user sessions securely.

**Acceptance Criteria:**
- Persist session across page refreshes
- Automatic logout on token expiration
- Manual logout functionality
- Clear session data on logout

#### FR-203: Role-Based Access
**Priority:** P0  
**Description:** The system shall enforce role-based access control.

**Acceptance Criteria:**
- Restrict features based on user role
- Hide unauthorized menu items
- API-level permission checks
- Redirect unauthorized access attempts

---

### 4.3 Data Entry (FR-300)

#### FR-301: Progress Update Interface
**Priority:** P0  
**Description:** Provide an Excel-like interface for updating substation progress.

**Acceptance Criteria:**
- Tabular layout with substations as rows
- Activities as columns
- Checkbox for completion status
- Date picker for completion date
- Notes field for each entry
- Visual indication of pending changes

#### FR-302: Row Locking
**Priority:** P0  
**Description:** Prevent concurrent edits to the same substation.

**Acceptance Criteria:**
- Lock row when user begins editing
- Display lock indicator to other users
- Show locking user's name
- Auto-release lock on save/cancel
- Timeout-based lock release (5 minutes)

#### FR-303: Save Changes
**Priority:** P0  
**Description:** Allow users to save accumulated changes.

**Acceptance Criteria:**
- Batch save multiple changes
- Visual feedback during save
- Success/error notifications
- Floating save button when changes pending
- Browser warning on navigation with unsaved changes

#### FR-304: Planning Tab
**Priority:** P0  
**Description:** Separate interface for managing planned dates.

**Acceptance Criteria:**
- Toggle between "Actual Progress" and "Planning" tabs
- Date inputs for planned start/completion
- Planning notes field
- Different visual styling from actual progress

#### FR-305: Mass Planning
**Priority:** P1  
**Description:** Bulk assignment of dates to multiple substations/activities.

**Acceptance Criteria:**
- Modal interface for mass updates
- "By Substation" view: select substations, set date for all activities
- "By Task" view: select activities, set date for all substations
- Preview of affected items
- Confirmation before applying

#### FR-306: Auto-Schedule
**Priority:** P2  
**Description:** Automatically calculate activity dates based on durations.

**Acceptance Criteria:**
- Set start date for substation
- Calculate subsequent dates based on stage durations
- Respect configured activity order
- Option to apply or cancel

---

### 4.4 User Management (FR-400)

#### FR-401: View Users
**Priority:** P0  
**Description:** Master Admin shall view all system users.

**Acceptance Criteria:**
- List all users with details
- Show username, role, status
- Show assigned projects
- Filter/search capability

#### FR-402: Create User
**Priority:** P0  
**Description:** Master Admin shall create new user accounts.

**Acceptance Criteria:**
- Form with username, password, full name
- Role selection (Project Manager / Master Admin)
- Project assignment (multi-select)
- Validation for required fields
- Unique username enforcement

#### FR-403: Edit User
**Priority:** P0  
**Description:** Master Admin shall modify user details.

**Acceptance Criteria:**
- Edit full name, role, assigned projects
- Activate/deactivate user
- Cannot delete own account
- Changes logged to audit trail

#### FR-404: Reset Password
**Priority:** P0  
**Description:** Master Admin shall reset user passwords.

**Acceptance Criteria:**
- Set new password for user
- Password strength requirements
- Confirmation before reset
- Notification of success

---

### 4.5 Audit Trail (FR-500)

#### FR-501: Log All Changes
**Priority:** P0  
**Description:** System shall log all data modifications.

**Logged Information:**
- Timestamp (UTC)
- User ID and username
- Action type (create/update/delete)
- Entity type (progress/user/config)
- Entity identifier and name
- Before/after values for changes

#### FR-502: View Audit Logs
**Priority:** P0  
**Description:** Master Admin shall view audit trail.

**Acceptance Criteria:**
- Chronological list of changes
- Expandable details per entry
- Filter by date range
- Filter by user
- Filter by action type
- Filter by entity type
- Pagination for large datasets

#### FR-503: Audit Statistics
**Priority:** P1  
**Description:** Display summary statistics of audit data.

**Acceptance Criteria:**
- Total changes count
- Changes by action type
- Most active users
- Recent activity summary

---

### 4.6 Configuration (FR-600)

#### FR-601: Stage Management
**Priority:** P1  
**Description:** Configure implementation stages.

**Acceptance Criteria:**
- Add new stages
- Edit stage name and color
- Set display order
- Delete unused stages

#### FR-602: Activity Management
**Priority:** P1  
**Description:** Configure activities within stages.

**Acceptance Criteria:**
- Add activities to stages
- Set activity name and weightage
- Configure display order
- Mark activity as "Final Step" (triggers completion)
- Delete unused activities

---

### 4.7 Timezone Support (FR-700)

#### FR-701: Auto-Detect Timezone
**Priority:** P1  
**Description:** Automatically detect user's browser timezone.

**Acceptance Criteria:**
- Detect on first visit
- Store preference locally
- Apply to timestamp displays

#### FR-702: Manual Timezone Selection
**Priority:** P1  
**Description:** Allow users to select preferred timezone.

**Acceptance Criteria:**
- Dropdown selector in header
- Common timezones pre-configured (Middle East, India, UTC)
- Persist selection to server for logged-in users
- Immediate UI update on change

#### FR-703: Timezone-Aware Display
**Priority:** P1  
**Description:** Display timestamps in user's timezone.

**Acceptance Criteria:**
- Audit log timestamps converted to local time
- Show relative time ("2 hours ago")
- Calendar dates remain timezone-agnostic
- Timezone indicator in header

---

### 4.8 Data Export/Import (FR-800)

#### FR-801: Excel Export
**Priority:** P2  
**Description:** Export project data to Excel format.

**Acceptance Criteria:**
- Export current phase data
- Include substations and progress
- Formatted spreadsheet output
- Download as .xlsx file

#### FR-802: Excel Import
**Priority:** P2  
**Description:** Import substation data from Excel.

**Acceptance Criteria:**
- Template download available
- Validate data before import
- Error reporting for invalid rows
- Bulk create substations

---

## 5. User Interface Specifications

### 5.1 Design Principles

1. **Clarity**: Information hierarchy should be immediately apparent
2. **Consistency**: Similar actions should have similar interfaces
3. **Efficiency**: Minimize clicks for common tasks
4. **Feedback**: Always confirm user actions
5. **Accessibility**: Support keyboard navigation and screen readers

### 5.2 Branding

- **Primary Color**: #019CDC (iPEC Blue)
- **Secondary Color**: #16204b (Dark Navy)
- **Success**: #10B981 (Green)
- **Warning**: #F59E0B (Amber)
- **Error**: #EF4444 (Red)
- **Logo**: iPEC logo in header

### 5.3 Page Layouts

#### 5.3.1 Public Dashboard
```
┌────────────────────────────────────────────────────────┐
│  [Logo]  Project Tracking    [Phase ▼]  [Login]        │
├────────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│  │ Weekly   │ │ Progress │ │ Progress │ │ Progress │  │
│  │ Activity │ │ by Stage │ │ by Region│ │ Overall  │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
│                                                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │              Progress Timeline Chart              │  │
│  │  [Region Toggles]                                │  │
│  │  ──────────────────────────────────────────────  │  │
│  │  100%│                                     ●     │  │
│  │      │                              ●   /        │  │
│  │   50%│                      ●    /              │  │
│  │      │              ●    /                      │  │
│  │    0%│────●────●────────────────────────────────│  │
│  │      Nov    Dec    Jan    Feb    Mar           │  │
│  └──────────────────────────────────────────────────┘  │
│                                                        │
└────────────────────────────────────────────────────────┘
```

#### 5.3.2 Admin Dashboard
```
┌────────────────────────────────────────────────────────┐
│  [Logo]  Admin Dashboard     [TZ▼] [Dashboard] [Logout]│
├────────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Data Entry  │  │  Stage &     │  │    Excel     │  │
│  │              │  │  Activity    │  │   Export     │  │
│  │  [→]         │  │  Config [→]  │  │   [→]        │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  (Master Admin)   │
│  │    User      │  │   Audit      │                   │
│  │  Management  │  │   Trail      │                   │
│  │  [→]         │  │   [→]        │                   │
│  └──────────────┘  └──────────────┘                   │
│                                                        │
└────────────────────────────────────────────────────────┘
```

#### 5.3.3 Data Entry Page
```
┌────────────────────────────────────────────────────────┐
│  [← Back]  Data Entry        [Phase ▼]  [Save Changes] │
├────────────────────────────────────────────────────────┤
│  [Actual Progress] [Planning]     [Mass Planning]      │
├────────────────────────────────────────────────────────┤
│  Region: [All ▼]                    🔍 Search...       │
├────────────────────────────────────────────────────────┤
│  │ Substation  │ Survey │ Design │ Install │ Testing │ │
│  ├─────────────┼────────┼────────┼─────────┼─────────┤ │
│  │ Al Nabaj    │   ☑    │   ☑    │    ☐    │    ☐    │ │
│  │ Riyadh S    │   ☑    │   ☐    │    ☐    │    ☐    │ │
│  │ Jeddah W    │   ☐    │   ☐    │    ☐    │    ☐    │ │
│  └─────────────┴────────┴────────┴─────────┴─────────┘ │
│                                                        │
│                              ┌─────────────────────┐   │
│                              │ ● Unsaved changes   │   │
│                              │    [Save Now]       │   │
│                              └─────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

### 5.4 Responsive Design

| Breakpoint | Width | Layout Adjustments |
|------------|-------|--------------------|
| Mobile | <640px | Single column, stacked widgets |
| Tablet | 640-1024px | Two column grid |
| Desktop | >1024px | Full multi-column layout |

---

## 6. Business Rules

### 6.1 Progress Calculation

**BR-001: Substation Completion**
- A substation is considered 100% complete when its "Final Step" activity is marked complete
- Completion date is the date of the final step completion

**BR-002: Overall Progress**
- Overall progress = Sum of (completed activity weightages) / Sum of (all activity weightages)
- Weighted by activity weightage values

**BR-003: Stage Progress**
- Stage progress = Count of substations with stage complete / Total substations
- A stage is complete for a substation when all activities in that stage are complete

### 6.2 Data Validation

**BR-004: Date Validation**
- Completion date cannot be in the future
- Planned date can be any valid date
- Completion date should be after planned start date (warning only)

**BR-005: Activity Order**
- Activities should be completed in order (warning only)
- Out-of-order completion is allowed but flagged

### 6.3 Access Control

**BR-006: Project Assignment**
- Project Managers can only edit substations in their assigned phases
- Master Admins can edit all substations regardless of assignment

**BR-007: Self-Modification**
- Users cannot deactivate their own account
- Users cannot demote themselves from Master Admin

### 6.4 Audit Requirements

**BR-008: Audit Retention**
- All audit logs are retained indefinitely
- Audit logs cannot be modified or deleted

**BR-009: Logged Actions**
- All create, update, delete operations are logged
- Login/logout events are logged
- Configuration changes are logged

---

## 7. Data Requirements

### 7.1 Data Entities

#### 7.1.1 Phase
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Unique identifier |
| name | String | Yes | Phase name |
| substation_count | Integer | Yes | Target substation count |
| start_date | Date | No | Project start date |
| target_end_date | Date | No | Target completion date |
| stage_durations | Array | No | Duration per stage |

#### 7.1.2 Substation
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Unique identifier |
| name | String | Yes | Substation name |
| phase_id | String | Yes | Parent phase |
| region | String | Yes | Geographic region |
| category | String | No | Substation category |
| planned_start_date | Date | No | When work begins |
| code | String | No | Short code for files |

#### 7.1.3 Progress
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Unique identifier |
| substation_id | String | Yes | Related substation |
| activity_id | String | Yes | Related activity |
| completed | Boolean | No | Completion status |
| completed_at | Date | No | Completion date |
| planned_date | Date | No | Planned completion |
| notes | String | No | Progress notes |
| attachments | Array | No | File attachments |

#### 7.1.4 User
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Unique identifier |
| username | String | Yes | Login username |
| password | String | Yes | Hashed password |
| full_name | String | No | Display name |
| role | String | Yes | master_admin or project_manager |
| assigned_phases | Array | No | Assigned phase IDs |
| timezone | String | No | Preferred timezone |
| is_active | Boolean | Yes | Account status |

#### 7.1.5 Audit Log
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Unique identifier |
| user_id | String | Yes | Acting user |
| username | String | Yes | Acting username |
| action | String | Yes | create/update/delete |
| entity_type | String | Yes | Type of entity |
| entity_id | String | Yes | Entity identifier |
| entity_name | String | No | Entity display name |
| changes | Object | No | Before/after values |
| timestamp | DateTime | Yes | When action occurred |

### 7.2 Data Relationships

```
Phase (1) ──────< (N) Substation
                      │
                      │
Activity (N) >────────< (N) Progress
                      │
                      │
User (1) ─────────────< (N) Audit Log
```

### 7.3 Data Retention

| Data Type | Retention Period | Archive Policy |
|-----------|------------------|----------------|
| Active Projects | Indefinite | None |
| Completed Projects | 7 years | Archive after 2 years |
| Audit Logs | Indefinite | None |
| User Accounts | Until deleted | Soft delete |

---

## 8. Non-Functional Requirements

### 8.1 Performance

| Metric | Target | Measurement |
|--------|--------|-------------|
| Page Load Time | < 3 seconds | Initial dashboard load |
| API Response Time | < 500ms | 95th percentile |
| Concurrent Users | 50+ | Simultaneous active users |
| Data Refresh | < 5 seconds | Dashboard auto-refresh |

### 8.2 Availability

- **Uptime Target**: 99.5%
- **Planned Maintenance**: Off-peak hours with notice
- **Recovery Time Objective (RTO)**: 4 hours
- **Recovery Point Objective (RPO)**: 1 hour

### 8.3 Security

- HTTPS encryption for all traffic
- JWT token authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- Protection against common vulnerabilities (XSS, CSRF, SQL Injection)

### 8.4 Scalability

- Horizontal scaling via containerization
- Database connection pooling
- Stateless API design
- CDN for static assets

### 8.5 Compatibility

| Browser | Minimum Version |
|---------|----------------|
| Chrome | 90+ |
| Firefox | 88+ |
| Safari | 14+ |
| Edge | 90+ |

---

## 9. Glossary

| Term | Definition |
|------|------------|
| **Phase** | A major project or group of substations |
| **Substation** | Individual site/location being tracked |
| **Stage** | A major phase of implementation (e.g., Design, Installation) |
| **Activity** | Specific task within a stage |
| **Progress** | Completion status of an activity for a substation |
| **Final Step** | The activity that marks substation completion |
| **Mass Planning** | Bulk assignment of dates to multiple items |
| **Audit Trail** | Log of all system changes |
| **Master Admin** | User with full system access |
| **Project Manager** | User who updates progress data |

---

## Document Approval

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Project Manager | | | |
| Technical Lead | | | |
| Business Owner | | | |
| Quality Assurance | | | |

---

*End of Functional Specification Document*
