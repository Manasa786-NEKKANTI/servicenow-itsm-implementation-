# Service Catalog — Item Definitions & Variable Sets
### ITSM Portal | Manasa Reddy

Five catalog items, built around a shared variable set architecture. The shared set reduces duplication and makes form changes easier to manage.

---

## Shared Variable Set: `ITSM_Common_Variables`
*Used across all 5 catalog items*

| Variable Name | Type | Label | Mandatory |
|---|---|---|---|
| `business_justification` | Multi-line text | Business Justification | No |
| `needed_by_date` | Date | Date Needed By | No |
| `priority_override` | Select Box | Priority | No (values: Low, Medium, High) |
| `additional_notes` | Multi-line text | Additional Notes | No |

---

## Catalog Item 1: New Hire Onboarding Request

**Category:** HR Services  
**Fulfillment group:** IT Operations  
**Approval:** Manager → IT Lead (via Flow 1 + 2)  
**SLA:** 5 business days

### Variables

| Variable | Type | Label | Mandatory |
|---|---|---|---|
| `new_hire_user` | Reference (sys_user) | New Hire | Yes |
| `start_date` | Date | Start Date | Yes |
| `job_title` | Single-line text | Job Title | Yes |
| `department` | Reference (cmn_department) | Department | Yes |
| `location` | Reference (cmn_location) | Office Location | Yes |
| `manager` | Reference (sys_user) | Direct Manager | Yes |
| `equipment_needed` | Checkbox list | Equipment Required | No (options: Laptop, Monitor, Phone, Headset) |
| `access_systems` | Multi-select | Systems Access Needed | No |
| `source_system` | Single-line text | Source System | No (hidden, set by API) |

**Catalog Client Script:** `CS_Catalog_NewHireAutoPopulate` populates department/location/manager on `new_hire_user` change.

---

## Catalog Item 2: Laptop Request

**Category:** Hardware  
**Fulfillment group:** Hardware Support  
**Approval:** Manager only  
**SLA:** 3 business days

### Variables

| Variable | Type | Label | Mandatory |
|---|---|---|---|
| `laptop_type` | Select Box | Laptop Type | Yes (Windows / MacBook / Linux) |
| `ram_size` | Select Box | RAM | Yes (8GB / 16GB / 32GB) |
| `reason` | Select Box | Reason for Request | Yes (New Hire / Upgrade / Replacement) |
| `existing_asset_tag` | Single-line text | Existing Asset Tag | No (shown only if reason = Replacement) |
| `delivery_address` | Multi-line text | Delivery Address | Yes |

**UI Policy:** Show `existing_asset_tag` only when `reason = Replacement`.

---

## Catalog Item 3: Software Access Request

**Category:** Software  
**Fulfillment group:** Software Support  
**Approval:** Manager → Software Owner  
**SLA:** 2 business days

### Variables

| Variable | Type | Label | Mandatory |
|---|---|---|---|
| `software_title` | Reference (cmdb_software_product_model) | Software | Yes |
| `access_type` | Select Box | Access Level | Yes (Read / Write / Admin) |
| `license_available` | Checkbox | I confirm a license is available | Yes |
| `access_end_date` | Date | Access End Date | No (for temporary access) |

**Catalog Client Script:** `CS_Catalog_NewHireAutoPopulate` (shared) + custom script that calls `CatalogAjaxHelper.getActiveSoftwareTitles` to filter the software reference field.

---

## Catalog Item 4: VPN Access Request

**Category:** Network  
**Fulfillment group:** Network Operations  
**Approval:** Manager only  
**SLA:** 1 business day

### Variables

| Variable | Type | Label | Mandatory |
|---|---|---|---|
| `vpn_type` | Select Box | VPN Type | Yes (Full Tunnel / Split Tunnel) |
| `device_os` | Select Box | Device OS | Yes (Windows / macOS / Linux / iOS / Android) |
| `remote_country` | Single-line text | Working From (Country) | Yes |
| `duration` | Select Box | Duration | Yes (Permanent / 30 days / 90 days / Custom) |
| `custom_end_date` | Date | Custom End Date | No (shown only if duration = Custom) |

---

## Catalog Item 5: General IT Support Request

**Category:** General  
**Fulfillment group:** Service Desk  
**Approval:** None (auto-approved)  
**SLA:** 4 business hours

### Variables

| Variable | Type | Label | Mandatory |
|---|---|---|---|
| `issue_category` | Select Box | Category | Yes (Hardware / Software / Network / Access / Other) |
| `issue_description` | Multi-line text | Describe the Issue | Yes |
| `affected_ci` | Reference (cmdb_ci) | Affected Device/System | No |
| `screenshots` | Attachment | Screenshots/Logs | No |

---

## Assignment Routing Logic

Routing is handled by a Business Rule (`BR_Catalog_AssignmentRouting`) that runs on RITM insert. It reads the `cat_item.category` and maps to the correct assignment group — same pattern as incident auto-assignment.

```
Mapping:
  "HR Services"  → IT Operations (for provisioning tasks)
  "Hardware"     → Hardware Support
  "Software"     → Software Support
  "Network"      → Network Operations
  "General"      → Service Desk
```

This is what drives the 35% simulated reduction in resolution time — nothing hits the wrong team or sits unassigned.
