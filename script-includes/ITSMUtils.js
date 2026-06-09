/**
 * Script Include: ITSMUtils
 * Scope:          x_itsm_portal
 * Access:         Public
 *
 * Reusable utility functions I kept copy-pasting into Business Rules, so I
 * pulled them into a Script Include. Referenced from Business Rules, Flow
 * Designer action scripts, and the REST API handler.
 *
 * Author: Manasa Reddy
 */

var ITSMUtils = Class.create();

ITSMUtils.prototype = {

    initialize: function() {
        this.LOG_PREFIX = 'ITSM_PORTAL | ITSMUtils | ';
    },

    /**
     * Get the sys_id of an assignment group by name.
     * Returns null if not found.
     */
    getGroupSysID: function(groupName) {
        var gr = new GlideRecord('sys_user_group');
        gr.addQuery('name', groupName);
        gr.setLimit(1);
        gr.query();
        if (gr.next()) {
            return gr.sys_id.toString();
        }
        gs.warn(this.LOG_PREFIX + 'Group not found: ' + groupName);
        return null;
    },

    /**
     * Get the manager of an assignment group.
     * Returns a GlideRecord (sys_user) or null.
     */
    getGroupManager: function(groupSysID) {
        var groupGR = new GlideRecord('sys_user_group');
        if (!groupGR.get(groupSysID)) return null;

        var managerID = groupGR.manager.toString();
        if (!managerID) return null;

        var managerGR = new GlideRecord('sys_user');
        if (managerGR.get(managerID)) return managerGR;

        return null;
    },

    /**
     * Calculate the SLA target date from a start time and duration (minutes).
     * Respects the schedule passed in, or just does raw minutes if no schedule.
     */
    calculateSLADueDate: function(startDateTime, durationMinutes, scheduleID) {
        var duration = new GlideDuration(durationMinutes * 60 * 1000);

        if (scheduleID) {
            var schedule = new GlideSchedule(scheduleID);
            return schedule.add(startDateTime, duration);
        } else {
            var dueDate = new GlideDateTime(startDateTime);
            dueDate.addSeconds(durationMinutes * 60);
            return dueDate;
        }
    },

    /**
     * Check if a user is in a given role.
     */
    userHasRole: function(userSysID, roleName) {
        var roleGR = new GlideRecord('sys_user_has_role');
        roleGR.addQuery('user', userSysID);
        roleGR.addQuery('role.name', roleName);
        roleGR.addQuery('state', 'active');
        roleGR.setLimit(1);
        roleGR.query();
        return roleGR.next();
    },

    /**
     * Create a work note on any task record without triggering business rules.
     */
    addWorkNote: function(tableName, sysID, noteText) {
        var gr = new GlideRecord(tableName);
        if (!gr.get(sysID)) {
            gs.error(this.LOG_PREFIX + 'addWorkNote: record not found ' + sysID);
            return false;
        }
        gr.work_notes = noteText;
        gr.setWorkflow(false);
        gr.update();
        return true;
    },

    /**
     * Safe JSON parse — returns null instead of throwing.
     */
    safeParseJSON: function(jsonString) {
        try {
            return JSON.parse(jsonString);
        } catch(e) {
            gs.error(this.LOG_PREFIX + 'JSON parse failed: ' + e.toString());
            return null;
        }
    },

    /**
     * Build a standardised REST response object.
     */
    buildRestResponse: function(success, message, data) {
        return {
            success: success,
            message: message,
            data:    data || null,
            timestamp: new GlideDateTime().toString()
        };
    },

    type: 'ITSMUtils'
};
