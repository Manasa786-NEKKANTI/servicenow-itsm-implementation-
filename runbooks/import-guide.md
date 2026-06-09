# Import Guide — ITSM Portal
### How to get this running on your ServiceNow PDI

---

## Prerequisites

- An active ServiceNow PDI (free at [developer.servicenow.com](https://developer.servicenow.com))
- PDI on San Diego, Tokyo, Utah, or Vancouver release
- Admin access to your instance

---

## Step 1: Download the Update Sets

Clone this repo or download the `update-sets/` folder. You should have 8 XML files:

```
01_ITSM_Portal_Foundation.xml
02_ITSM_Portal_Incident.xml
03_ITSM_Portal_Problem.xml
04_ITSM_Portal_Change.xml
05_ITSM_Portal_Catalog.xml
06_ITSM_Portal_FlowDesigner.xml
07_ITSM_Portal_RestAPI.xml
08_ITSM_Portal_ATF.xml
```

**Import them in order.** Later sets reference records created by earlier ones.

---

## Step 2: Import to ServiceNow

1. In your PDI, go to: **System Update Sets → Retrieved Update Sets**
2. Click **Import Update Set from XML** (bottom of the page)
3. Upload `01_ITSM_Portal_Foundation.xml`
4. Once uploaded, the update set appears with state **Loaded**

Repeat for all 8 files.

---

## Step 3: Preview and Commit Each Update Set

For **each** update set, in order:

1. Click the update set name to open it
2. Click **Preview Update Set** — wait for it to complete
3. Review any **Remote Update Conflicts** — for a fresh PDI there shouldn't be any
4. Click **Commit Update Set**
5. Wait for the confirmation: *"Update set committed successfully"*

> ⚠️ If you see "Skipped" records during commit, this usually means a dependency from an earlier set wasn't committed yet. Check the order and retry.

---

## Step 4: Activate the Application

1. Go to **System Applications → Studio**
2. Find **ITSM Service Management Portal** in the application list
3. Confirm scope `x_itsm_portal` is active

---

## Step 5: Create Test Users

The ATF tests and flows reference specific roles. Create at least one user per role:

| User | Role to Assign |
|------|---------------|
| itsm.admin | `x_itsm_portal.admin` |
| itsm.analyst | `x_itsm_portal.analyst` |
| itsm.enduser | `x_itsm_portal.end_user` |
| itsm.cab | `x_itsm_portal.cab_member` |

Navigate to: **User Administration → Users → New**

---

## Step 6: Create Assignment Groups

The Business Rules reference these groups by name — create them exactly as written:

- `Network Operations`
- `Hardware Support`
- `Software Support`
- `Security Team`
- `DBA Team`
- `Messaging Team`
- `Identity & Access`
- `Service Desk`
- `IT Operations`
- `IT Leadership`
- `Facilities`
- `HR Team`

Navigate to: **User Administration → Groups → New**

After creating, update the sys_ids in `BR_Incident_AutoAssignment.js` with your actual group sys_ids, or configure them via the `x_itsm_portal_category_group_map` table.

---

## Step 7: Run the ATF Tests

1. Go to **Automated Test Framework → Test Suites**
2. You should see 4 suites: Incident, Problem, Change, REST API
3. Run **Incident** suite first
4. Run remaining suites in any order
5. All 15 tests should pass on a clean PDI

---

## Step 8: Test the REST API

Import the Postman collection from `src/rest-api/postman-collection.json`:

1. Open Postman → Import → select the JSON file
2. Update the collection variables:
   - `sn_instance` → your PDI URL (e.g. `dev123456.service-now.com`)
   - `sn_user` → `admin`
   - `sn_pass` → your admin password
3. Run the **POST — Create New Employee (Happy Path)** request
4. Verify:
   - HTTP 201 response
   - User record created in sys_user
   - Onboarding RITM created in sc_req_item

---

## Troubleshooting

**Update set commit fails with "Record already exists"**  
→ A record with the same sys_id exists from a previous import. Delete the existing record and retry, or skip and manually merge.

**ATF tests fail on assignment group lookups**  
→ Make sure the groups from Step 6 exist with exactly the right names. The lookup is by name, not sys_id.

**REST API returns 403**  
→ The integration user (admin) doesn't have `x_itsm_portal.admin` role, or the Scripted REST ACL isn't committed. Check the REST API update set committed cleanly.

**Flow Designer flows not triggering**  
→ Check the flow is **Active** in Flow Designer → Flows. Some flows are created inactive by default to avoid triggering during import.

---

## Resetting the PDI for a Clean Test

If you want to start over:

1. Delete all records in `x_itsm_portal_*` tables
2. Deactivate the application in Studio
3. Delete the Retrieved Update Sets
4. Re-import from Step 2

Or just create a new PDI instance — they're free and reset to baseline.
