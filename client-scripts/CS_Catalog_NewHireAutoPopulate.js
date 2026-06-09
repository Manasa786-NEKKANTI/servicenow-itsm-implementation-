/**
 * Catalog Client Script: New Hire Request — Auto-populate from Requested For
 * Catalog Item:  New Hire Onboarding Request
 * Type:          onChange  (requested_for field)
 *
 * When the manager selects the new hire in "Requested For", this fetches
 * their department and location from the user record and pre-fills those
 * catalog variables. Saves the manager a few clicks and reduces data entry errors.
 *
 * Author: Manasa Reddy
 */

function onChange(control, oldValue, newValue, isLoading) {

    if (!newValue || newValue === '') return;

    // GlideAjax call to fetch user details server-side
    var ga = new GlideAjax('x_itsm_portal.CatalogAjaxHelper');
    ga.addParam('sysparm_name',    'getUserDetails');
    ga.addParam('sysparm_user_id', newValue);
    ga.getXMLAnswer(function(response) {
        try {
            var userDetails = JSON.parse(response);

            if (userDetails.department) {
                g_form.setValue('department', userDetails.department);
                g_form.setValue('department_display', userDetails.department_display);
            }
            if (userDetails.location) {
                g_form.setValue('location', userDetails.location);
            }
            if (userDetails.manager) {
                g_form.setValue('u_direct_manager', userDetails.manager);
                g_form.setValue('u_direct_manager_display', userDetails.manager_display);
            }

        } catch(e) {
            gs.log('ITSM_PORTAL | CatalogClientScript — failed to parse user details: ' + e);
        }
    });
}
