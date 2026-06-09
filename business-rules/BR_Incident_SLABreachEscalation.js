/**
 * Business Rule: SLA Breach Escalation
 * Table:        incident_sla (related to incident)
 * When:         After Update
 * Condition:    current.stage == 'Breached' && previous.stage != 'Breached'
 *
 * Fires the moment an SLA flips to Breached. Bumps the incident priority
 * one level and notifies the assignment group manager.
 *
 * I tested this by manually adjusting the SLA schedule on dev — took a few
 * tries to get the manager notification pulling the right sys_id. 
 *
 * Author: Manasa Reddy
 */

(function executeRule(current, previous) {

    var incidentGR = new GlideRecord('incident');
    if (!incidentGR.get(current.task.sys_id)) {
        gs.error('ITSM_PORTAL | SLA Breach rule: could not find incident ' + current.task.sys_id);
        return;
    }

    var currentPriority = parseInt(incidentGR.priority.toString(), 10);

    // Escalate priority (lower number = higher priority, floor at 1)
    if (currentPriority > 1) {
        incidentGR.priority = currentPriority - 1;
        incidentGR.work_notes =
            'Priority automatically escalated from P' + currentPriority +
            ' to P' + (currentPriority - 1) +
            ' due to SLA breach on ' + current.sla.getDisplayValue() + '.';
        incidentGR.update();

        gs.info(
            'ITSM_PORTAL | SLA breach escalation applied to {0}. Priority {1} → {2}',
            [incidentGR.number, currentPriority, currentPriority - 1]
        );
    }

    // Notify the assignment group manager
    _notifyGroupManager(incidentGR);

})(current, previous);


function _notifyGroupManager(incidentGR) {
    var groupID = incidentGR.assignment_group.toString();
    if (!groupID) return;

    // Find the group manager
    var groupGR = new GlideRecord('sys_user_group');
    if (!groupGR.get(groupID)) return;

    var managerID = groupGR.manager.toString();
    if (!managerID) return;

    // Create a notification event
    gs.eventQueue(
        'x_itsm_portal.incident.sla_breach',
        incidentGR,
        managerID,
        incidentGR.number.toString()
    );
}
