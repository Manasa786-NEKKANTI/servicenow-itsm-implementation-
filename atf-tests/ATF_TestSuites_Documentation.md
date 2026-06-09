# ATF Test Suite Documentation
### ITSM Portal — Automated Test Framework

> **Total Tests:** 15  
> **Passing:** 15 / 15  
> **Regression Defects:** 0 (across 3 update set deployments)

All tests were written from the ATF Test Designer in Studio and exported here as documentation. Import the update set to get the runnable test records.

---

## Suite 1: Incident Management (5 tests)

### ATF_INC_001 — Auto-Assignment by Category
**Tests:** `BR_Incident_AutoAssignment`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create Incident with category = `network`, no assignment group | Assignment group → Network Operations |
| 2 | Create Incident with category = `security`, no assignment group | Assignment group → Security Team |
| 3 | Create Incident with category = `unknown_xyz` | Assignment group → Service Desk (fallback) |

---

### ATF_INC_002 — SLA Escalation on Breach
**Tests:** `BR_Incident_SLABreachEscalation`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create P3 Incident, force SLA to Breached state | Priority escalated to P2 |
| 2 | Verify work_notes contain escalation message | Work notes updated |
| 3 | Verify notification event queued | `x_itsm_portal.incident.sla_breach` event in event queue |

---

### ATF_INC_003 — Block Close if Open Problem Linked
**Tests:** `BR_Incident_BlockCloseIfOpenProblem`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create Problem in state = In Progress | Problem created |
| 2 | Create Incident linked to that Problem | Incident created |
| 3 | Attempt to set Incident state = Resolved | Action aborted, error message shown |
| 4 | Close the Problem, then retry resolving Incident | Incident resolves successfully |

---

### ATF_INC_004 — Category Dynamic Fields (Client Script)
**Tests:** `CS_Incident_CategoryDynamicFields`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Set category = `hardware` on incident form | CI field visible and mandatory |
| 2 | Set category = `email` | CI field hidden, not mandatory |
| 3 | Set category = `security` with no affected user | Warning message shown on category field |

---

### ATF_INC_005 — Major Incident Flag Flow Trigger
**Tests:** Flow Designer trigger on `u_major_incident = true`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create P1 Incident | Incident created |
| 2 | Set `u_major_incident = true` | Flow Designer MI Notification flow triggers |
| 3 | Check flow execution logs | Flow completed with no errors |

---

## Suite 2: Problem Management (3 tests)

### ATF_PRB_001 — Known Error Auto-Create
**Tests:** `BR_Problem_AutoCreateKnownError`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create Problem, set `known_error = false` | No problem_task of type known_error created |
| 2 | Update Problem, set `known_error = true` | known_error problem_task auto-created |
| 3 | Set `known_error = true` again (duplicate check) | No second known_error task created |

---

### ATF_PRB_002 — Root Cause Analysis Template
**Tests:** UI Policy + template on Problem form

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create Problem, advance to Root Cause Analysis state | RCA fields become visible and mandatory |
| 2 | Submit without RCA text | Validation error |
| 3 | Fill RCA + submit | Problem saves successfully |

---

### ATF_PRB_003 — Incident-Problem Relationship
**Tests:** Relationship + incident block rule

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create 3 Incidents for the same issue | Incidents created |
| 2 | Create a Problem, relate all 3 Incidents | Relationships saved |
| 3 | Close Problem | Related incidents unblocked for resolution |

---

## Suite 3: Change Management (3 tests)

### ATF_CHG_001 — Blackout Window Validation
**Tests:** `BR_Change_BlackoutWindowValidation`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create blackout window: 2025-12-24 to 2025-12-27 | Window created |
| 2 | Create Normal change overlapping the window | Change creation aborted with error |
| 3 | Create Emergency change overlapping the window | Change created successfully (exempt) |
| 4 | Create Normal change outside the window | Change created successfully |

---

### ATF_CHG_002 — CAB Date Validation (Client Script)
**Tests:** `CS_Change_CABDateValidation`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Submit Normal change with no CAB date | Error on CAB date field |
| 2 | Submit Normal change with start_date < 24h from now | Error on start_date field |
| 3 | Submit Emergency change with no CAB date | No error, change submits |

---

### ATF_CHG_003 — Rollback Task Auto-Create
**Tests:** `BR_Change_AutoCreateRollbackTask`

| Step | Action | Expected |
|------|--------|----------|
| 1 | Create Normal change | Change created, no rollback task |
| 2 | Set change state = Unsuccessful | Rollback change_task auto-created |
| 3 | Verify rollback task assignment group matches change | Assignment group matches |

---

## Suite 4: REST API (4 tests)

### ATF_API_001 — New Employee Creates User Record
**Tests:** `REST_HRSync_EmployeeInbound`

| Step | Action | Expected |
|------|--------|----------|
| 1 | POST valid new employee payload | HTTP 201, `is_new_user = true` |
| 2 | Verify sys_user record created | User exists with correct email |
| 3 | Verify RITM created for onboarding | RITM in sc_req_item, state = Open |

---

### ATF_API_002 — Duplicate Employee Updates Record
| Step | Action | Expected |
|------|--------|----------|
| 1 | POST same employee_id again with updated job_title | HTTP 200, `is_new_user = false` |
| 2 | Verify sys_user.title updated | Title reflects new value |
| 3 | Verify no second RITM created | Only 1 onboarding RITM in system |

---

### ATF_API_003 — Missing Required Fields Returns 400
| Step | Action | Expected |
|------|--------|----------|
| 1 | POST payload missing `email` and `start_date` | HTTP 400 |
| 2 | Response message lists both missing fields | Message includes field names |

---

### ATF_API_004 — Malformed JSON Returns 400
| Step | Action | Expected |
|------|--------|----------|
| 1 | POST non-JSON body | HTTP 400 |
| 2 | Response message mentions invalid JSON | Correct error type |

---

## Running the Tests

1. In your PDI, navigate to **Automated Test Framework → Test Suites**
2. You'll see four suites: `Incident`, `Problem`, `Change`, `REST API`
3. Click **Run Test Suite** → select your current application scope → **Run**
4. Results appear in the ATF Test Results table

> ⚠️ Run `Incident` suite first — the Problem and Change suites reference incident records created by incident tests.
