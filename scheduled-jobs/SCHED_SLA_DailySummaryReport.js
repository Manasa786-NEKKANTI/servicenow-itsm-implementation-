/**
 * Scheduled Job: Daily SLA Breach Summary Report
 * Run Time:      Daily at 08:00 (configured in Scheduled Jobs table)
 * Name:          x_itsm_portal_SLA_DailySummary
 *
 * Every morning this job sends a summary of any incidents that breached SLA
 * in the previous 24 hours to the IT Operations manager distribution list.
 *
 * I set this up after noticing there was no easy way to get a daily
 * "what did we miss yesterday" report without manually querying the SLA table.
 *
 * Author: Manasa Reddy
 */

(function runScheduledScript() {

    var yesterday = new GlideDateTime();
    yesterday.addDaysLocalTime(-1);

    // Query for SLA breaches in last 24h
    var slaGR = new GlideRecord('incident_sla');
    slaGR.addQuery('stage', 'Breached');
    slaGR.addQuery('breach_time', '>=', yesterday);
    slaGR.addQuery('task.active', true);
    slaGR.orderBy('task.priority');
    slaGR.query();

    if (!slaGR.hasNext()) {
        gs.info('ITSM_PORTAL | SLA Daily Summary: No breaches in the last 24 hours. ');
        return;
    }

    // Build the summary
    var breaches = [];
    var breachCount = 0;

    while (slaGR.next()) {
        breachCount++;
        breaches.push({
            incident:    slaGR.task.getDisplayValue(),
            sla:         slaGR.sla.getDisplayValue(),
            priority:    slaGR.task.priority.getDisplayValue(),
            group:       slaGR.task.assignment_group.getDisplayValue(),
            analyst:     slaGR.task.assigned_to.getDisplayValue(),
            breach_time: slaGR.breach_time.getDisplayValue()
        });
    }

    gs.info('ITSM_PORTAL | SLA Daily Summary: {0} breaches found.', [breachCount]);

    // Format the email body
    var emailBody = 'SLA Breach Summary — ' + new GlideDate().getDisplayValue() + '\n\n';
    emailBody += 'The following incidents breached their SLA targets in the last 24 hours:\n\n';
    emailBody += '-----------------------------------------------------------\n';

    breaches.forEach(function(b) {
        emailBody +=
            'Incident:    ' + b.incident + '\n' +
            'SLA:         ' + b.sla + '\n' +
            'Priority:    ' + b.priority + '\n' +
            'Group:       ' + b.group + '\n' +
            'Analyst:     ' + b.analyst + '\n' +
            'Breach Time: ' + b.breach_time + '\n' +
            '-----------------------------------------------------------\n';
    });

    emailBody += '\nTotal SLA breaches: ' + breachCount;
    emailBody += '\n\nThis is an automated report from the ITSM Service Management Portal.';

    // Fire the notification event
    gs.eventQueue(
        'x_itsm_portal.sla.daily_summary',
        null,
        emailBody,
        breachCount.toString()
    );

    gs.info('ITSM_PORTAL | SLA Daily Summary sent. {0} breaches reported.', [breachCount]);

})();
