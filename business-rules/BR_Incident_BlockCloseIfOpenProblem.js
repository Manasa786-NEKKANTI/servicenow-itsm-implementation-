/**
 * Business Rule: Block Close if Open Problem Linked
 * Table:        incident
 * When:         Before Update
 * Condition:    current.state == 6 (Resolved) && current.problem_id.notNil()
 *
 * Stops analysts from closing an incident if its parent Problem is still open.
 * This was a gap I noticed — incidents were getting closed but the underlying
 * problem was still active, which made reporting messy.
 *
 * Author: Manasa Reddy
 */

(function executeRule(current, previous) {

    // Only care when someone is trying to resolve/close
    var newState = parseInt(current.state.toString(), 10);
    var oldState = parseInt(previous.state.toString(), 10);

    var resolvingNow = (newState === 6 || newState === 7) && oldState < 6;
    if (!resolvingNow) return;

    var problemID = current.problem_id.toString();
    if (!problemID) return;

    var problemGR = new GlideRecord('problem');
    if (!problemGR.get(problemID)) return;

    var problemState = parseInt(problemGR.state.toString(), 10);

    // States 4 (Closed) and 103 (Closed/Resolved) are fine — everything else blocks
    var problemClosed = (problemState === 4 || problemState === 103);

    if (!problemClosed) {
        current.setAbortAction(true);
        gs.addErrorMessage(
            'Cannot resolve this incident — linked Problem ' +
            problemGR.number +
            ' is still ' + problemGR.state.getDisplayValue() + '. ' +
            'Resolve or unlink the Problem first.'
        );
    }

})(current, previous);
