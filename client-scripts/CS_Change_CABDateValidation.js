/**
 * Client Script: Change Form — CAB Date Validation
 * Table:         change_request
 * Type:          onSubmit
 *
 * Prevents submission if:
 *   - Normal change has no CAB date
 *   - End date is before start date
 *   - Planned start is less than 24h from now (for Normal changes)
 *
 * Author: Manasa Reddy
 */

function onSubmit() {

    var changeType  = g_form.getValue('type');
    var startDate   = g_form.getValue('start_date');
    var endDate     = g_form.getValue('end_date');
    var cabDate     = g_form.getValue('u_cab_date');

    var now = new GlideDateTime();

    // ── End date before start date ────────────────────────────────────────
    if (startDate && endDate) {
        var start = new GlideDateTime(startDate);
        var end   = new GlideDateTime(endDate);

        if (end.compareTo(start) <= 0) {
            g_form.showFieldMsg('end_date', 'End date must be after start date.', 'error');
            return false;
        }
    }

    // ── Normal change: CAB date required ─────────────────────────────────
    if (changeType === 'normal' && !cabDate) {
        g_form.showFieldMsg(
            'u_cab_date',
            'Normal changes require a CAB review date before submission.',
            'error'
        );
        return false;
    }

    // ── Normal change: 24h lead time ─────────────────────────────────────
    if (changeType === 'normal' && startDate) {
        var plannedStart = new GlideDateTime(startDate);
        var minLeadTime  = new GlideDateTime();
        minLeadTime.addSeconds(86400); // 24 hours from now

        if (plannedStart.compareTo(minLeadTime) < 0) {
            g_form.showFieldMsg(
                'start_date',
                'Normal changes must be planned at least 24 hours in advance.',
                'error'
            );
            return false;
        }
    }

    return true;
}
