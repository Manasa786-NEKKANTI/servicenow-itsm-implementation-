/**
 * Business Rule: Incident Auto-Assignment
 * Table:        incident
 * When:         Before Insert
 * Condition:    current.assignment_group.nil()
 *
 * I wrote this because incidents kept landing unassigned when the category
 * was filled in but the group wasn't. This rule maps category → default group
 * so nothing sits in limbo.
 *
 * Author: Manasa Reddy
 * Last Updated: 2025-01-15
 */

(function executeRule(current, previous) {

    var categoryGroupMap = {
        'network':       'a1b2c3d4e5f60001network0000000001',  // Network Operations
        'hardware':      'a1b2c3d4e5f60001hardware000000001',  // Hardware Support
        'software':      'a1b2c3d4e5f60001software000000001',  // Software Support
        'security':      'a1b2c3d4e5f60001security000000001',  // Security Team
        'database':      'a1b2c3d4e5f60001database000000001',  // DBA Team
        'email':         'a1b2c3d4e5f60001email0000000000001', // Messaging Team
        'access':        'a1b2c3d4e5f60001access000000000001'  // Identity & Access
    };

    var cat = current.category.toString().toLowerCase();

    if (categoryGroupMap[cat]) {
        current.assignment_group = categoryGroupMap[cat];

        // Log it so we can audit auto-assignments separately
        gs.info(
            'ITSM_PORTAL | Auto-assigned incident {0} to group {1} based on category: {2}',
            [current.number, categoryGroupMap[cat], cat]
        );
    } else {
        // If no mapping, fall back to Service Desk
        current.assignment_group = 'a1b2c3d4e5f60001servicedesk0000001';
        gs.warn(
            'ITSM_PORTAL | No category-group mapping found for: {0}. Routed to Service Desk.',
            [cat]
        );
    }

})(current, previous);
