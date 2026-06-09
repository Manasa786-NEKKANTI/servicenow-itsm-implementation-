# ACL Definitions — Role-Based Access Control
### ITSM Portal | x_itsm_portal scope

These are the ACL records I configured in the scoped application. Everything is deny-by-default within the scope; these rules grant minimum necessary access per role.

---

## Roles

```
x_itsm_portal.admin      — Full CRUD on all tables in scope
x_itsm_portal.analyst    — Create/Update/Read Incidents + Problems; Read-only on Changes
x_itsm_portal.end_user   — Create/Read own Catalog requests; Read own Incidents only
x_itsm_portal.cab_member — Read/Approve/Reject Changes only
```

---

## ACL Records

### Incident Table

| Operation | Table | Role | Script Condition |
|-----------|-------|------|-----------------|
| read | incident | x_itsm_portal.analyst | — |
| read | incident | x_itsm_portal.end_user | `current.caller_id == gs.getUserID()` |
| create | incident | x_itsm_portal.analyst | — |
| write | incident | x_itsm_portal.analyst | — |
| delete | incident | x_itsm_portal.admin | — |

**End user condition:** Users can only read their own incidents (caller_id matches session user). ACL script:
```javascript
// incident ACL — end_user read
answer = (current.caller_id.toString() == gs.getUserID());
```

---

### Problem Table

| Operation | Table | Role | Script Condition |
|-----------|-------|------|-----------------|
| read | problem | x_itsm_portal.analyst | — |
| read | problem | x_itsm_portal.admin | — |
| create | problem | x_itsm_portal.analyst | — |
| write | problem | x_itsm_portal.analyst | — |
| delete | problem | x_itsm_portal.admin | — |

*End users have no access to the Problem table.*

---

### Change Request Table

| Operation | Table | Role | Script Condition |
|-----------|-------|------|-----------------|
| read | change_request | x_itsm_portal.analyst | — |
| read | change_request | x_itsm_portal.cab_member | — |
| create | change_request | x_itsm_portal.analyst | — |
| write | change_request | x_itsm_portal.analyst | `current.state < 0` (not closed/cancelled) |
| write (approval) | change_request | x_itsm_portal.cab_member | Script — see below |
| delete | change_request | x_itsm_portal.admin | — |

**CAB member write condition:** CAB members can only update approval-related fields.
```javascript
// change_request write — cab_member
// Allow only if the field being updated is an approval field
var approvalFields = ['state', 'approval', 'approval_set', 'work_notes'];
answer = approvalFields.indexOf(action.getName()) > -1;
```

---

### Service Catalog Tables

| Operation | Table | Role | Script Condition |
|-----------|-------|------|-----------------|
| read | sc_request | x_itsm_portal.end_user | `current.requested_for == gs.getUserID()` |
| read | sc_req_item | x_itsm_portal.end_user | `current.request.requested_for == gs.getUserID()` |
| create | sc_request | x_itsm_portal.end_user | — |
| write | sc_req_item | x_itsm_portal.end_user | Script — own records, state < closed |
| read | sc_request | x_itsm_portal.analyst | — |
| write | sc_req_item | x_itsm_portal.analyst | — |

---

### REST API ACL

The Scripted REST API (`/api/manasa/hr_sync`) is protected by:
1. Basic Auth (ServiceNow session credential)
2. A custom ACL on the endpoint requiring `x_itsm_portal.admin` role
3. The integration user on the PDI has only this role — no admin access elsewhere

```javascript
// REST API ACL script
answer = gs.hasRole('x_itsm_portal.admin');
```

---

## Design Notes

I deliberately didn't use the `itil` role from the base platform — keeping everything in the scoped `x_itsm_portal.*` roles makes the app portable. If this gets moved to a different instance, I don't have to worry about base platform role dependencies.

The end user ACL script condition was the trickiest part — I had to test it in the Script Debugger to make sure `gs.getUserID()` was being evaluated at query time, not at ACL record creation time.
