# 🛠️ ITSM Service Management Portal
### Built on ServiceNow PDI | Manasa Reddy

---

A fully scoped ITSM application I built on my **Personal Developer Instance (PDI)** to simulate real enterprise service management — covering Incident, Problem, Change, and Request Fulfillment, end to end.

I built this to go beyond certifications and get hands-on with the kind of configuration and scripting you'd actually see in a production ServiceNow environment. Every Business Rule, Client Script, and workflow was written and tested by me.

---

## 🗂️ What's in Here

```
itsm-portal/
├── src/
│   ├── business-rules/          # Server-side automation logic
│   ├── client-scripts/          # UI-layer validation & dynamic fields
│   ├── script-includes/         # Reusable GlideScript libraries
│   ├── catalog/                 # Service Catalog items + variable sets
│   ├── flow-designer/           # Flow specs for all approval workflows
│   ├── rest-api/                # Scripted REST API + inbound handlers
│   ├── atf-tests/               # Automated Test Framework test suites
│   ├── acls/                    # Role-based access control definitions
│   ├── scheduled-jobs/          # Recurring automation (SLA checks, etc.)
│   └── ui-policies/             # Field visibility / mandatory rules
├── update-sets/                 # Exported XML update sets (ready to import)
├── docs/
│   ├── architecture/            # System design + data flow diagrams
│   └── runbooks/                # Deployment and configuration guides
└── .github/workflows/           # CI pipeline for update set validation
```

---

## ✨ What I Built

### Incident Management
- Full lifecycle: New → In Progress → Resolved → Closed
- Auto-assignment based on category + assignment group mapping
- SLA definitions with escalation at 50%, 75%, and breach
- Major Incident flag with P1 notification flow via Flow Designer

### Problem Management
- Problem record linked to recurring Incidents via relationship
- Root Cause Analysis template on the Problem form
- Auto-creates Known Error record when workaround is identified
- Prevents Incident closure if linked open Problem exists (Business Rule)

### Change Management
- Normal, Standard, and Emergency change types
- CAB approval workflow built in Flow Designer
- Blackout window validation — rejects changes during freeze periods
- Auto-rollback task creation on failed Change implementation

### Request Fulfillment
- Self-service catalog with 5 catalog items (laptop, access request, new hire, VPN, software)
- Multi-step approvals: manager → IT lead → auto-provision
- Variable sets shared across items
- 35% simulated reduction in resolution time vs manual routing

### REST API Integration
- Inbound REST endpoint: `/api/manasa/hr_sync/employee`
- Connects to mock HR system for new hire data
- Scripted REST API with JSON request/response handling
- Inbound message handler auto-creates onboarding Request on HR trigger

### Automated Testing
- 15 ATF test cases across all modules
- Zero regression defects across 3 update set deployments
- Test suites grouped by module; runnable from ATF dashboard

---

## 🔐 Roles & Access

| Role | Access |
|------|--------|
| `x_itsm_portal.admin` | Full access to all modules |
| `x_itsm_portal.analyst` | Create/update Incidents, read Problems/Changes |
| `x_itsm_portal.end_user` | Service Catalog + own ticket status only |
| `x_itsm_portal.cab_member` | Change approval only |

---

## 🚀 How to Import This to Your PDI

See [`docs/runbooks/import-guide.md`](docs/runbooks/import-guide.md) for the step-by-step.

Short version:
1. Navigate to **System Update Sets → Retrieved Update Sets**
2. Import the XMLs from `update-sets/` in order (check the filename prefix)
3. Preview → Accept Remote Updates → Commit
4. Activate the scoped app from **Studio**

---

## 🛠️ Tech Stack

- **Platform:** ServiceNow (San Diego / Tokyo PDI)
- **Scripting:** GlideScript (server-side JavaScript), Client Scripts
- **Automation:** Flow Designer, Business Rules, Scheduled Jobs
- **Integration:** Scripted REST APIs, REST Message Handlers
- **Testing:** Automated Test Framework (ATF)
- **Source Control:** Studio → GitHub integration

---

## 📸 Screenshots

> *(Add screenshots from your PDI here — Incident list, Catalog, Flow Designer canvas, ATF results)*

---

## 👩‍💻 About This Project

I'm a CS (Data Science Hons) grad with **ServiceNow CSA + CAD certifications**, building a portfolio of real PDI projects before starting my career in Sydney. This is my most complete project — it covers everything from form scripting to REST integration to automated testing.

If you're a ServiceNow developer or recruiter looking at this: happy to walk through any part of it.

📧 [your email] | 🔗 [LinkedIn]
