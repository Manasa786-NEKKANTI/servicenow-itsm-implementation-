/**
 * Client Script: Incident Form — Dynamic Field Behaviour
 * Table:         incident
 * Type:          onChange  (category field)
 * UI Type:       Desktop
 *
 * Three things this handles:
 *   1. Show/hide the "Affected CI" field based on category
 *   2. Auto-set impact/urgency defaults per category
 *   3. Warn the user if they pick Security without an affected user
 *
 * I originally had three separate onChange scripts doing this — merged them
 * after noticing the form was flickering from multiple simultaneous DOM writes.
 *
 * Author: Manasa Reddy
 */

function onChange(control, oldValue, newValue, isLoading, isTemplate) {

    if (newValue === '') return;

    // ── 1. CI field visibility ────────────────────────────────────────────
    var showCI = ['hardware', 'network', 'database', 'software'];
    if (showCI.indexOf(newValue) > -1) {
        g_form.setDisplay('cmdb_ci', true);
        g_form.setMandatory('cmdb_ci', true);
    } else {
        g_form.setDisplay('cmdb_ci', false);
        g_form.setMandatory('cmdb_ci', false);
        g_form.clearValue('cmdb_ci');
    }

    // ── 2. Impact / Urgency defaults ─────────────────────────────────────
    var defaults = {
        'security':  { impact: '1', urgency: '1' },  // High / High
        'network':   { impact: '1', urgency: '2' },  // High / Medium
        'hardware':  { impact: '2', urgency: '2' },  // Medium / Medium
        'software':  { impact: '2', urgency: '3' },  // Medium / Low
        'email':     { impact: '2', urgency: '2' },
        'access':    { impact: '3', urgency: '2' },
        'database':  { impact: '1', urgency: '1' }
    };

    if (defaults[newValue]) {
        // Only auto-set if the user hasn't already manually changed these
        if (isLoading) {
            g_form.setValue('impact',  defaults[newValue].impact);
            g_form.setValue('urgency', defaults[newValue].urgency);
        }
    }

    // ── 3. Security category warning ─────────────────────────────────────
    if (newValue === 'security') {
        var affectedUser = g_form.getValue('u_affected_user');
        if (!affectedUser) {
            g_form.showFieldMsg(
                'category',
                'Security incidents must have an Affected User populated — please fill this in.',
                'warning'
            );
        }
    } else {
        g_form.hideFieldMsg('category');
    }
}
