@module zcrm | Zoho CRM | Leads, contacts and deals, plus custom code when the clicks run out. | 4 days
@goal Move a lead from a website into Zoho CRM without duplicates, and choose between a workflow, a Blueprint and a function.
@plan
- Modules, fields, layouts, lead conversion, roles and profiles
- Workflow rules, Blueprint, Deluge functions
- OAuth, REST API v8, upsert, bulk, notifications {lab:zoho}
- Build: website form to CRM lead, with retries
@topic How the CRM is organised
A **module** is a table: Leads, Contacts, Accounts, Deals, or your own. A **lead** is someone who might buy. When it is qualified you **convert** it into an account (the company), a contact (the person) and maybe a deal (the possible sale).
For example, Rhea fills in the form on your website: she is a lead. Sales calls her and she is interested, so they convert the lead. Now there is an account (Rhea Traders), a contact (Rhea) and a deal (₹50,000, proposal sent).
| Need | Use |
|---|---|
| “when a deal is won, send an email” | workflow rule |
| “sales must follow these steps in order” | Blueprint |
| “a discount above 20% needs a yes” | approval process |
| “call another system or calculate something” | Deluge function |
| “our app must read and write CRM data” | REST API |
**Profiles** decide what a user can do. **Roles** decide whose records they can see.
@topic Log in with OAuth 2.0
= The refresh token is your ID card, kept safe at home. The access token is a one-hour visitor pass. When the pass runs out, you show the ID card and get a new one.
1. Register the app in the Zoho API console, which gives a client id and secret.
2. The user agrees, and you get a **grant code**. It lasts only a minute or two.
3. Exchange it for an **access token** (one hour) and a **refresh token** (lasts until it is revoked).
4. Send the header `Authorization: Zoho-oauthtoken <token>`. It is not `Bearer`.
> Zoho has separate data centres. An Indian account uses `accounts.zoho.in` and `www.zohoapis.in`. A token from one doesn't work in another, which is a common cause of `INVALID_TOKEN`.
```js zoho-client.js
export function zohoClient({ accounts, api, clientId, clientSecret, refreshToken, fetch = globalThis.fetch }) {
  let token = null, expires = 0, refreshing = null;

  async function newToken() {
    const res = await fetch(accounts + '/oauth/v2/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token', refresh_token: refreshToken,
        client_id: clientId, client_secret: clientSecret,
      }),
    });
    const data = await res.json();
    if (!data.access_token) throw new Error('Zoho login failed: ' + data.error);  // an error can come with status 200
    token = data.access_token;
    expires = Date.now() + 55 * 60_000;                       // renew a little early
  }

  return async function call(path, options = {}, retry = true) {
    if (!token || Date.now() > expires) {
      refreshing ??= newToken().finally(() => { refreshing = null; });   // many calls share one refresh
      await refreshing;
    }
    const res = await fetch(api + path, {
      ...options,
      headers: { ...options.headers, Authorization: 'Zoho-oauthtoken ' + token },
    });
    if (res.status === 401 && retry) { token = null; return call(path, options, false); }
    return res;
  };
}
```
Save tokens on the server only. Zoho allows about 10 new access tokens in 10 minutes for each refresh token, so reuse the token for its full hour.
@topic Upsert: no duplicates
**Upsert** updates the record if it finds a match and creates it if not. The name is update + insert. If Rhea fills in the form twice, her record is updated and there is still only one Rhea. You can send up to 100 records in one call.
```js crm-leads.js
export async function saveLeads(zoho, leads) {
  const res = await zoho('/crm/v8/Leads/upsert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: leads.map(l => ({ Last_Name: l.name, Email: l.email, Company: l.company, Lead_Source: 'Website' })),
      duplicate_check_fields: ['Email'],
    }),
  });
  const { data } = await res.json();
  if (!data) throw new Error('Zoho CRM error ' + res.status);
  // 207 means some worked and some failed, so check every row
  return data.map((row, i) => ({ email: leads[i].email, ok: row.status === 'success', id: row.details?.id, error: row.code }));
}
```
Field names in the API are **API names** such as `Last_Name`, which can differ from the label on the screen.
Reading: 200 records a page. After the first 2,000 use `next_page_token` as `page_token`. For very large sets use the Bulk Read API.
@topic Deluge functions
Deluge is Zoho's own scripting language. It runs inside Zoho, from a workflow, button, schedule or Blueprint.
```text Deluge: create a task when a big deal is won
deal = zoho.crm.getRecordById("Deals", dealId);
amount = ifnull(deal.get("Amount"), 0).toDecimal();
if(amount > 500000)
{
	task = Map();
	task.put("Subject", "Welcome call: " + deal.get("Deal_Name"));
	task.put("Due_Date", zoho.currentdate.addDay(2).toString("yyyy-MM-dd"));
	task.put("What_Id", dealId.toString());
	task.put("$se_module", "Deals");
	response = zoho.crm.createRecord("Tasks", task);
	info response;
}
```
Line by line: get the deal, read its amount, and if it is above 5 lakh (500,000), create a task for a welcome call two days from now.
@lab zoho
@qa
?* What is the difference between a lead, a contact, an account and a deal?
A lead is an unqualified person. After conversion: an account is the company, a contact is a person there, and a deal is a possible sale with an amount and a stage.
?* Workflow vs Blueprint vs approval process?
A workflow reacts to an event and does something by itself. A Blueprint makes people follow set stages and fill in required fields. An approval process stops a record until a manager agrees.
?* What is Deluge? Where can it run?
Zoho's scripting language. In CRM it runs from workflows, buttons, schedules, Blueprints and as a REST function. It can read and write records and call other systems with `invokeurl`.
?* How does Zoho OAuth work?
Register a client, send the user to agree, exchange the short-lived grant code for tokens, use the access token for one hour, and use the refresh token to get new ones. Use the right data centre.
?* How do you avoid duplicate records?
Mark a field such as email as unique, and use the upsert API with `duplicate_check_fields`. Before a big import, clean the list first.
?* What limits does the CRM API have?
Credits over a rolling 24 hours, depending on edition and users, plus a limit on calls at the same time. 100 records in a write call and 200 in a read page. When you see `TOO_MANY_REQUESTS`, wait and retry.
?* How do you sync another system with Zoho CRM?
Changes out of Zoho: notifications or a workflow webhook. Changes in: upsert in batches. Keep the other system's id in a field, log failures, retry with waits, and run a nightly check.
? What are notifications in the API?
You subscribe to a module and Zoho calls your URL when records change. A subscription lasts at most a week, one hour if you don't say, so renew it on a schedule.
? Profiles vs roles?
A profile sets permissions: which modules and actions. A role sets the place in the company tree, which decides whose records you see.
? How do you import a million records?
The Bulk Write API: upload a CSV, start a job, and wait for its callback. Not one call per record.
? You get INVALID_TOKEN. What do you check?
Has the hour passed? Is the data centre right? Does the header say `Zoho-oauthtoken`? Was the refresh token revoked? A wrong permission gives `OAUTH_SCOPE_MISMATCH` instead.
? What is a subform? A related list?
A subform is rows inside a record, such as items in an order. A related list shows other records linked to this one, such as a contact's deals.
