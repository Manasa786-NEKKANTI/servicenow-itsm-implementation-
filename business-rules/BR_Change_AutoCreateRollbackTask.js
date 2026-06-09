/**
 * Business Rule: Auto-Create Rollback Task on Failed Change
 * Table:        change_request
 * When:         After Update
 * Condition:    current.state == -4 (Unsuccessful) && previous.state != -4
 *
 * When a Change gets marked Unsuccessful, this auto-creates a child task
 * prompting the implementer to document rollback actions taken.
 *
 * Author: Manasa Reddy
 */

(function executeRule(current, previous) {

    // Create the rollback task
    var taskGR = new GlideRecord('change_task');
    taskGR.change_request  = current.sys_id;
    taskGR.assignment_group = current.assignment_group;
    taskGR.assigned_to     = current.assigned_to;
    taskGR.short_description =
        'ROLLBACK REQUIRED — ' + current.number + ': ' + current.short_description;
    taskGR.description =
        'This task was automatically created because Change ' + current.number +
        ' was marked as Unsuccessful.\n\n' +
        'Please document:\n' +
        '1. What rollback steps were taken (or will be taken)\n' +
        '2. Current system state\n' +
        '3. Any residual risk\n' +
        '4. Estimated time to full rollback\n\n' +
        'This task must be closed before the Change can be fully resolved.';
    taskGR.change_task_type  = 'rollback';
    taskGR.state             = 1; // Open
    taskGR.priority          = current.priority;

    var rollbackTaskSysID = taskGR.insert();

    if (rollbackTaskSysID) {
        gs.info(
            'ITSM_PORTAL | Rollback task created for unsuccessful change {0}: {1}',
            [current.number, rollbackTaskSysID]
        );

        // Leave a note on the Change itself
        current.work_notes =
            'Change marked Unsuccessful. Rollback task auto-created — see Related Tasks.';
        current.setWorkflow(false);
        current.update();
    } else {
        gs.error(
            'ITSM_PORTAL | Failed to create rollback task for change {0}',
            [current.number]
        );
    }

})(current, previous);
