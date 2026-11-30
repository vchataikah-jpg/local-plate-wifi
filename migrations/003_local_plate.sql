update locations
set name = 'Local Plate',
    ssid = 'Local Plate WiFi'
where id = 'loc_trial';

update app_settings
set business_name = 'Local Plate WiFi',
    support_note = 'Ask the attendant at Local Plate. They can sell a token for cash or check a mobile payment.'
where id = 1;

update vouchers
set code = replace(code, 'WH-', 'LP-')
where code like 'WH-%';

update sessions
set gateway_ref = replace(gateway_ref, 'WH-', 'LP-')
where gateway_ref like '%WH-%';
