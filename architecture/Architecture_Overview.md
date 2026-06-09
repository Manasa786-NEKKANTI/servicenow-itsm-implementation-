# Architecture Documentation
### ITSM Service Management Portal

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ServiceNow PDI                               │
│                    Scope: x_itsm_portal                             │
│                                                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  ┌──────────┐ │
│  │  Incident   │  │   Problem   │  │    Change    │  │ Catalog  │ │
│  │ Management  │  │ Management  │  │  Management  │  │ Request  │ │
│  │             │  │             │  │              │  │Fulfilment│ │
│  │ - BR x4     │  │ - BR x2     │  │ - BR x2      │  │ - BR x1  │ │
│  │ - CS x2     │  │ - UI Policy │  │ - CS x1      │  │ - CS x2  │ │
│  │ - SLA x3    │  │ - Template  │  │ - Flow (CAB) │  │ - Flow x2│ │
│  └──────┬──────┘  └──────┬──────┘  └──────┬───────┘  └────┬─────┘ │
│         │                │                │                │       │
│         └────────────────┴────────────────┴────────────────┘       │
│                                    │                               │
│              ┌─────────────────────▼───────────────────────┐       │
│              │            Script Includes                   │       │
│              │    ITSMUtils  |  CatalogAjaxHelper           │       │
│              └─────────────────────────────────────────────┘       │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                  Scripted REST API                           │  │
│  │         /api/manasa/hr_sync/employee  (POST)                 │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              ▲                                      │
└──────────────────────────────┼──────────────────────────────────────┘
                               │ HTTPS / Basic Auth
                    ┌──────────┴──────────┐
                    │   Mock HR System    │
                    │  (Postman / cURL)   │
                    └─────────────────────┘
```

---

## Data Flow: New Hire via HR Sync API

```
HR System (Postman simulation)
        │
        │  POST /api/manasa/hr_sync/employee
        │  { employee_id, name, email, dept, start_date, ... }
        ▼
REST API Handler (REST_HRSync_EmployeeInbound.js)
        │
        ├── Validate payload fields
        ├── Resolve manager via sys_user lookup
        ├── Resolve department via cmn_department
        ├── Create/Update sys_user record
        └── If new user → _createOnboardingRequest()
                    │
                    ▼
            Service Catalog Cart API
                    │
                    ▼
            sc_request + sc_req_item created
                    │
                    ▼
            Flow Designer: "New Hire Onboarding"
                    │
                    ├── Manager Approval Task
                    ├── IT Provisioning Task
                    ├── Security Badge Task
                    ├── Laptop Task
                    └── HR Orientation Task
```

---

## SLA Architecture

| Priority | Response SLA | Resolution SLA | Escalation |
|----------|-------------|----------------|------------|
| P1 | 15 mins | 4 hours | Auto at 50%, 75%, breach |
| P2 | 30 mins | 8 hours | Auto at 75%, breach |
| P3 | 2 hours | 3 days | Breach only |
| P4 | 4 hours | 5 days | None |

**SLA clock:** Runs on Business Hours schedule (Mon–Fri, 08:00–18:00 AEST).  
**Escalation at breach:** `BR_Incident_SLABreachEscalation` → bumps priority, notifies group manager.  
**Daily summary:** `SCHED_SLA_DailySummaryReport` → runs at 08:00, emails IT Ops manager.

---

## Update Set Deployment Order

Import these in order — later sets reference records from earlier ones.

```
01_ITSM_Portal_Foundation.xml      Tables, roles, ACLs, Script Includes
02_ITSM_Portal_Incident.xml        Incident BRs, Client Scripts, SLAs
03_ITSM_Portal_Problem.xml         Problem BRs, templates
04_ITSM_Portal_Change.xml          Change BRs, Client Scripts, blackout table
05_ITSM_Portal_Catalog.xml         Catalog items, variable sets, client scripts
06_ITSM_Portal_FlowDesigner.xml    All flows (depends on catalog + assignment groups)
07_ITSM_Portal_RestAPI.xml         Scripted REST API + namespace config
08_ITSM_Portal_ATF.xml             ATF test suites (run last)
```

---

## Custom Tables

| Table Name | Purpose |
|---|---|
| `x_itsm_portal_blackout_window` | Stores change freeze periods |
| `x_itsm_portal_category_group_map` | Category → assignment group mappings (alternative to hardcoded BR) |

The category-group map table wasn't in my first version — I hardcoded the map in the Business Rule and then realised that's exactly the kind of thing that becomes a maintenance nightmare. Refactored it to a lookup table in v2 so admins can update routing without touching code.

---

## Scoped Application Details

| Setting | Value |
|---|---|
| Scope | x_itsm_portal |
| Application Name | ITSM Service Management Portal |
| Version | 2.1.0 |
| Source Control | GitHub (this repo) |
| Platform | ServiceNow (San Diego / Tokyo compatible) |
