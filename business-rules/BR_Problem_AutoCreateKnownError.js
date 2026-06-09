/**
 * Business Rule: Auto-Create Known Error from Problem
 * Table:        problem
 * When:         After Update
 * Condition:    current.known_error == true && previous.known_error == false
 *
 * When an analyst ticks "Known Error" on a Problem and saves, this fires
 * and creates a corresponding Known Error record, pre-populated with the
 * problem's workaround text.
 *
 * Author: Manasa Reddy
 */

(function executeRule(current, previous) {

    // Check a Known Error doesn't already exist for this problem
    var existingKE = new GlideRecord('problem_task');
    existingKE.addQuery('problem', current.sys_id);
    existingKE.addQuery('type', 'known_error');
    existingKE.setLimit(1);
    existingKE.query();

    if (existingKE.next()) {
        gs.info(
            'ITSM_PORTAL | Known Error already exists for problem {0}, skipping.',
            [current.number]
        );
        return;
    }

    // Create the Known Error record
    var keGR = new GlideRecord('problem_task');
    keGR.problem          = current.sys_id;
    keGR.type             = 'known_error';
    keGR.short_description =
        '[Known Error] ' + current.short_description.toString();
    keGR.description      = current.description.toString();
    keGR.workaround       = current.workaround.toString();
    keGR.assignment_group = current.assignment_group;
    keGR.assigned_to      = current.assigned_to;
    keGR.state            = 1; // Open

    var keSysID = keGR.insert();

    if (keSysID) {
        current.work_notes =
            'Known Error record auto-created from this Problem. ' +
            'Review and publish the workaround to the Knowledge Base.';
        current.setWorkflow(false);
        current.update();

        gs.info(
            'ITSM_PORTAL | Known Error {0} created for problem {1}',
            [keSysID, current.number]
        );
    }

})(current, previous);
