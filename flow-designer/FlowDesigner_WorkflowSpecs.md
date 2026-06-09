# Flow Designer — Workflow Specifications
### ITSM Portal | Manasa Reddy

These are the specs for all five flows I built in Flow Designer. Each one is fully configured in the PDI and exported in the update set. This document explains the logic so you can follow along or recreate it.

---

## Flow 1: Standard Catalog Item — Manager Approval

**Trigger:** Service Catalog → Item Submitted (all standard items)  
**Table:** sc_req_item

```
[TRIGGER]
  sc_req_item submitted
  Condition: none (all items)

[ACTION 1] — Notify Requester
  Send email to: requested_for
  Template: "Your request [number] has been submitted and is pending manager approval."

[APPROVAL 1] — Manager Approval
  Assigned to: requested_for.manager
  Due: 2 business days
  On Approval → continue to ACTION 2
  On Rejection → jump to REJECTION PATH

[ACTION 2] — Notify Requester (Approved)
  Send email to: requested_for
  Template: "Your request [number] has been approved by your manager."

[APPROVAL 2] — IT Lead Approval
  Assigned to: Assignment group manager (resolved via Script Action → ITSMUtils.getGroupManager)
  Due: 1 business day
  On Approval → continue to ACTION 3
  On Rejection → jump to REJECTION PATH

[ACTION 3] — Set State to Work in Progress
  Update sc_req_item.state = Work in Progress

[ACTION 4] — Notify Assignment Group
  Send email to: assignment_group email list
  Template: "Request [number] approved and ready for fulfilment."

─── REJECTION PATH ───────────────────────────────────────

[ACTION R1] — Set State to Rejected
  Update sc_req_item.state = Cancelled

[ACTION R2] — Notify Requester
  Send email to: requested_for
  Template: "Your request [number] has been rejected. Reason: [approval.comments]"
```

---

## Flow 2: New Hire Onboarding — Multi-Stage

**Trigger:** sc_req_item submitted  
**Condition:** catalog_item.name == "New Hire Onboarding Request"  
**Table:** sc_req_item

This is the most complex flow — it creates 6 child tasks across different teams.

```
[TRIGGER]
  sc_req_item submitted
  Condition: catalog_item.name = "New Hire Onboarding Request"

[ACTION 1] — Manager Approval
  Approval to: variables.manager
  Due: 1 business day

[ACTION 2] — Create IT Provisioning Task
  Table: sc_task
  short_description: "Provision accounts for [variables.new_hire_user.name]"
  assignment_group: IT Operations
  Due: variables.start_date - 2 days

[ACTION 3] — Create Security Badge Task
  Table: sc_task
  short_description: "Issue security badge and building access"
  assignment_group: Facilities
  Due: variables.start_date - 1 day

[ACTION 4] — Create Laptop Provisioning Task
  Table: sc_task
  short_description: "Configure and ship laptop for [variables.new_hire_user.name]"
  assignment_group: Hardware Support
  Due: variables.start_date - 3 days

[ACTION 5] — Create HR Orientation Task
  Table: sc_task
  short_description: "Schedule HR orientation for [variables.new_hire_user.name]"
  assignment_group: HR Team
  Due: variables.start_date

[WAIT — All Tasks Complete]
  Wait for: all child sc_tasks with parent = this RITM to be Closed

[ACTION 6] — Close RITM
  Update state = Closed Complete
  Send email to: variables.manager, variables.new_hire_user
  Template: "Onboarding for [name] is complete. All provisioning tasks closed."
```

---

## Flow 3: CAB Approval — Normal Change

**Trigger:** change_request state changes to "Assess"  
**Condition:** type = "normal"

```
[TRIGGER]
  change_request updated
  Condition: state = Assess AND type = normal

[ACTION 1] — Notify CAB Members
  Send email to: CAB group (x_itsm_portal.cab_member role)
  Template: "Change [number] requires CAB review by [u_cab_date]."

[APPROVAL 1] — CAB Approval
  Approval type: Unanimous (all CAB members must approve)
  Due: u_cab_date
  On all Approved → ACTION 2
  On any Rejected → REJECTION PATH

[ACTION 2] — Set State to Scheduled
  Update change_request.state = Scheduled

[ACTION 3] — Notify Change Manager
  Email: assigned_to
  Template: "Change [number] CAB-approved. Scheduled for [start_date]."

─── REJECTION PATH ───────────────────────────────────────

[ACTION R1] — Set State to Cancelled
  Update state = Cancelled

[ACTION R2] — Add Work Note with rejection reasons
  Concatenate all CAB rejection comments → work_notes

[ACTION R3] — Notify Requester
  Email: opened_by
  Template: "Change [number] rejected by CAB. See work notes for details."
```

---

## Flow 4: Major Incident Notification

**Trigger:** incident updated  
**Condition:** u_major_incident changes to true AND priority = 1

```
[TRIGGER]
  incident updated
  Condition: u_major_incident = true (changed from false) AND priority = 1

[ACTION 1] — Notify IT Leadership
  Email: group(IT Leadership)
  Template: "MAJOR INCIDENT: [number] — [short_description]. Assigned to [assignment_group]."

[ACTION 2] — Notify Assignment Group Manager
  Resolved via ITSMUtils.getGroupManager
  Email: manager
  Template: "You are the assignment group manager for Major Incident [number]."

[ACTION 3] — Create Major Incident Communication Task
  Table: sc_task
  short_description: "Stakeholder comms for Major Incident [number]"
  assignment_group: IT Leadership
  Due: Now + 30 minutes

[ACTION 4] — Set Review Flag
  Update incident.u_requires_pir = true (Post-Incident Review required)
```

---

## Flow 5: SLA Warning — 75% Threshold Notification

**Trigger:** incident_sla updated  
**Condition:** stage changes to "Warning" (75%)

```
[TRIGGER]
  incident_sla updated
  Condition: stage = Warning (changed from Breaching)

[ACTION 1] — Look up Incident
  GlideRecord lookup: incident where sys_id = task

[ACTION 2] — Notify Assigned To
  Email: incident.assigned_to
  Template: "SLA Warning: [incident.number] is at 75% of its SLA. 
             Remaining time: [sla.time_left]. Please update and action."

[ACTION 3] — Add Work Note
  Add to incident: "SLA 75% warning triggered. Notification sent to assigned analyst."
```

---

## Notes on My Flow Design Choices

**Why unanimous CAB approval?**  
In a real enterprise this would be majority, but for the PDI with limited users, unanimous was easier to test and still demonstrates the parallel approval pattern.

**Why wait for all tasks in the Onboarding flow?**  
I considered using a scheduled check instead, but the native "wait for condition" action in Flow Designer handles this cleanly without a Scheduled Job.

**Where I'd improve this for production:**  
The Major Incident flow should integrate with a PagerDuty or Slack connector rather than email. I've got the structure right — the notification action would just swap to a REST step.
