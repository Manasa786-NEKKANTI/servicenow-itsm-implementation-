/**
 * Script Include: CatalogAjaxHelper
 * Scope:          x_itsm_portal
 * Access:         Public
 * Client Callable: true
 *
 * Server-side handler for GlideAjax calls from catalog client scripts.
 * Keeps business logic on the server where it belongs.
 *
 * Author: Manasa Reddy
 */

var CatalogAjaxHelper = Class.create();

CatalogAjaxHelper.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    /**
     * Called by CS_Catalog_NewHireAutoPopulate.js
     * Returns department, location, manager for a given user sys_id.
     */
    getUserDetails: function() {
        var userID = this.getParameter('sysparm_user_id');

        if (!userID) {
            return JSON.stringify({ error: 'No user ID provided' });
        }

        var userGR = new GlideRecord('sys_user');
        if (!userGR.get(userID)) {
            return JSON.stringify({ error: 'User not found: ' + userID });
        }

        var result = {
            department:         userGR.department.toString(),
            department_display: userGR.department.getDisplayValue(),
            location:           userGR.location.toString(),
            location_display:   userGR.location.getDisplayValue(),
            manager:            userGR.manager.toString(),
            manager_display:    userGR.manager.getDisplayValue(),
            email:              userGR.email.toString(),
            title:              userGR.title.toString()
        };

        return JSON.stringify(result);
    },

    /**
     * Returns the list of active software titles for the Software Request catalog item.
     * Feeds a reference qualifier dropdown.
     */
    getActiveSoftwareTitles: function() {
        var titles = [];

        var swGR = new GlideRecord('cmdb_software_product_model');
        swGR.addActiveQuery();
        swGR.orderBy('name');
        swGR.query();

        while (swGR.next()) {
            titles.push({
                sys_id: swGR.sys_id.toString(),
                name:   swGR.name.toString(),
                vendor: swGR.vendor.getDisplayValue()
            });
        }

        return JSON.stringify(titles);
    },

    type: 'CatalogAjaxHelper'
});
