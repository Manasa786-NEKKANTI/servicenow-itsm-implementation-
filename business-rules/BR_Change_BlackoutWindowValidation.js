/**
 * Business Rule: Change Blackout Window Validation
 * Table:        change_request
 * When:         Before Insert / Before Update
 * Condition:    current.type != 'emergency'
 *
 * Rejects Normal/Standard changes that fall inside a blackout window.
 * Emergency changes bypass this — they still need CAB approval but
 * aren't blocked by schedule.
 *
 * Blackout windows are stored in a custom table: x_itsm_portal_blackout_window
 *
 * Author: Manasa Reddy
 */

(function executeRule(current, previous) {

    var changeType = current.type.toString();

    // Emergency changes are exempt
    if (changeType === 'emergency') return;

    var plannedStart = current.start_date.getGlideObject();
    var plannedEnd   = current.end_date.getGlideObject();

    if (!plannedStart || !plannedEnd) return;

    var blackoutGR = new GlideRecord('x_itsm_portal_blackout_window');
    blackoutGR.addActiveQuery();
    blackoutGR.query();

    while (blackoutGR.next()) {
        var windowStart = blackoutGR.start_date.getGlideObject();
        var windowEnd   = blackoutGR.end_date.getGlideObject();

        // Check for any overlap
        var overlaps = plannedStart.before(windowEnd) && plannedEnd.after(windowStart);

        if (overlaps) {
            current.setAbortAction(true);
            gs.addErrorMessage(
                'Change window conflicts with blackout period: ' +
                blackoutGR.name.getDisplayValue() +
                ' (' + blackoutGR.start_date.getDisplayValue() +
                ' – ' + blackoutGR.end_date.getDisplayValue() + '). ' +
                'Reschedule or submit as Emergency change.'
            );
            return;
        }
    }

})(current, previous);
