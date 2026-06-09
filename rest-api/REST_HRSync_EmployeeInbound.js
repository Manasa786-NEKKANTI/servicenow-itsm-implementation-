/**
 * Scripted REST API: HR Sync — Employee Inbound Handler
 * API Namespace:  x_itsm_portal
 * API Path:       /api/manasa/hr_sync
 * Resource:       /employee
 * Methods:        POST
 *
 * ─────────────────────────────────────────────────────────────────────────
 * This is the integration I'm most proud of in this project.
 *
 * The scenario: when a new employee is created in the mock HR system,
 * it fires a POST to this endpoint. ServiceNow receives the payload,
 * creates/updates the user record, then auto-triggers the New Hire
 * Onboarding Request in the Service Catalog.
 *
 * I used Postman to test this end-to-end — simulating the HR system
 * calling ServiceNow, which then kicks off the entire onboarding flow.
 *
 * Expected JSON payload:
 * {
 *   "employee_id":    "EMP-20250101",
 *   "first_name":     "Jane",
 *   "last_name":      "Doe",
 *   "email":          "jane.doe@company.com",
 *   "department":     "Engineering",
 *   "job_title":      "Software Engineer",
 *   "manager_email":  "manager@company.com",
 *   "start_date":     "2025-03-01",
 *   "location":       "Sydney"
 * }
 *
 * Author: Manasa Reddy
 * ─────────────────────────────────────────────────────────────────────────
 */

(function process(/*RESTAPIRequest*/ request, /*RESTAPIResponse*/ response) {

    var utils = new ITSMUtils();
    var body;

    // ── 1. Parse Request Body ─────────────────────────────────────────────
    try {
        body = JSON.parse(request.body.dataString);
    } catch(e) {
        response.setStatus(400);
        response.setBody(utils.buildRestResponse(false, 'Invalid JSON payload: ' + e.toString()));
        return;
    }

    // ── 2. Validate Required Fields ───────────────────────────────────────
    var required = ['employee_id', 'first_name', 'last_name', 'email', 'department', 'start_date'];
    var missing  = [];

    required.forEach(function(field) {
        if (!body[field]) missing.push(field);
    });

    if (missing.length > 0) {
        response.setStatus(400);
        response.setBody(utils.buildRestResponse(
            false,
            'Missing required fields: ' + missing.join(', ')
        ));
        return;
    }

    // ── 3. Resolve Manager ────────────────────────────────────────────────
    var managerSysID = null;
    if (body.manager_email) {
        var managerGR = new GlideRecord('sys_user');
        managerGR.addQuery('email', body.manager_email);
        managerGR.setLimit(1);
        managerGR.query();
        if (managerGR.next()) {
            managerSysID = managerGR.sys_id.toString();
        } else {
            gs.warn(
                'ITSM_PORTAL | HR Sync: manager email not found in ServiceNow: ' + body.manager_email
            );
        }
    }

    // ── 4. Resolve Department ─────────────────────────────────────────────
    var deptSysID = null;
    var deptGR = new GlideRecord('cmn_department');
    deptGR.addQuery('name', body.department);
    deptGR.setLimit(1);
    deptGR.query();
    if (deptGR.next()) {
        deptSysID = deptGR.sys_id.toString();
    }

    // ── 5. Create / Update User Record ────────────────────────────────────
    var userGR = new GlideRecord('sys_user');
    userGR.addQuery('u_employee_id', body.employee_id);
    userGR.setLimit(1);
    userGR.query();

    var isNewUser = !userGR.next();

    if (isNewUser) {
        userGR.initialize();
    }

    userGR.first_name       = body.first_name;
    userGR.last_name        = body.last_name;
    userGR.email            = body.email;
    userGR.user_name        = body.email.split('@')[0];
    userGR.title            = body.job_title  || '';
    userGR.u_employee_id    = body.employee_id;
    userGR.u_start_date     = body.start_date;
    userGR.active           = true;

    if (deptSysID)   userGR.department = deptSysID;
    if (managerSysID) userGR.manager   = managerSysID;

    var userSysID = isNewUser ? userGR.insert() : (userGR.update(), userGR.sys_id.toString());

    if (!userSysID) {
        response.setStatus(500);
        response.setBody(utils.buildRestResponse(false, 'Failed to create/update user record.'));
        return;
    }

    gs.info(
        'ITSM_PORTAL | HR Sync: {0} user record for {1} ({2})',
        [isNewUser ? 'Created' : 'Updated', body.email, userSysID]
    );

    // ── 6. Trigger Onboarding Catalog Request (new users only) ────────────
    var catalogRequestNumber = null;

    if (isNewUser) {
        catalogRequestNumber = _createOnboardingRequest(userSysID, body, managerSysID);
    }

    // ── 7. Respond ────────────────────────────────────────────────────────
    var statusCode = isNewUser ? 201 : 200;
    response.setStatus(statusCode);
    response.setBody(utils.buildRestResponse(
        true,
        isNewUser ? 'New employee created and onboarding request raised.' : 'Employee record updated.',
        {
            user_sys_id:       userSysID,
            employee_id:       body.employee_id,
            onboarding_request: catalogRequestNumber,
            is_new_user:       isNewUser
        }
    ));

})(request, response);


/**
 * Creates the New Hire Onboarding catalog request.
 * Returns the RITM number, or null on failure.
 */
function _createOnboardingRequest(userSysID, employeeData, managerSysID) {

    try {
        var cart = new Cart();
        var order = cart.newOrder();

        // Find the catalog item
        var catItemGR = new GlideRecord('sc_cat_item');
        catItemGR.addQuery('name', 'New Hire Onboarding Request');
        catItemGR.addQuery('active', true);
        catItemGR.setLimit(1);
        catItemGR.query();

        if (!catItemGR.next()) {
            gs.error('ITSM_PORTAL | HR Sync: "New Hire Onboarding Request" catalog item not found.');
            return null;
        }

        var item = cart.addItem(catItemGR.sys_id);

        // Set variables
        cart.setVariable(item, 'new_hire_user',   userSysID);
        cart.setVariable(item, 'start_date',      employeeData.start_date);
        cart.setVariable(item, 'job_title',       employeeData.job_title || '');
        cart.setVariable(item, 'department',      employeeData.department);
        cart.setVariable(item, 'location',        employeeData.location || '');
        cart.setVariable(item, 'manager',         managerSysID || '');
        cart.setVariable(item, 'source_system',   'HR_SYNC_API');

        // Submit on behalf of the manager (or the integration user if no manager)
        var requestor = managerSysID || gs.getUserID();
        cart.placeOrderOnBehalf(requestor);

        var request = cart.getRequest();
        var ritmGR  = new GlideRecord('sc_req_item');
        ritmGR.addQuery('request', request);
        ritmGR.setLimit(1);
        ritmGR.query();

        if (ritmGR.next()) {
            gs.info(
                'ITSM_PORTAL | HR Sync: Onboarding request {0} created for employee {1}',
                [ritmGR.number, employeeData.email]
            );
            return ritmGR.number.toString();
        }

    } catch(e) {
        gs.error('ITSM_PORTAL | HR Sync: Error creating onboarding request — ' + e.toString());
    }

    return null;
}
