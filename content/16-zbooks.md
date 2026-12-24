@module zbooks | Zoho Books | Invoices, payments and tax, connected to your app. | 3 days
@goal Create an invoice after an online payment, record the payment once, and stay within the limits.
@plan
- Customers, items, estimates, invoices, payments, credit notes; GST basics
- API v3: `organization_id`, invoices, customer payments, limits {lab:books}
- Build: Razorpay payment to Zoho Books invoice
@topic From quote to cash
**Estimate** (a price offer), then **invoice** (please pay), then **customer payment** (money received), and a **credit note** if you must give some back. An invoice goes from draft to sent, then partially paid or paid, or overdue. Bills and vendor payments are the same story for what you buy.
**GST in India:** if seller and buyer are in the same state, tax is split into CGST and SGST. For different states it is IGST. Take an order of ₹1,000 taxed at 18%. In the same state the invoice shows CGST ₹90 and SGST ₹90. For another state it shows IGST ₹180. The customer pays ₹1,180 either way.
@topic Create an invoice and record the payment
= The code does three small things: look whether the invoice is already there, make it if not, and mark it as sent. Looking first is what makes a second try harmless.
Books uses the same OAuth as CRM. What is different: **every** request needs `organization_id`. Get it once from `GET /organizations`.
```js zoho-books.js
const wait = ms => new Promise(done => setTimeout(done, ms));

export function booksApi(zoho, organizationId, pause = wait) {
  async function send(method, path, body, query = {}) {
    const params = new URLSearchParams({ organization_id: organizationId, ...query });
    for (let attempt = 1; ; attempt++) {
      const res = await zoho(`/books/v3${path}?${params}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok && data.code === 0) return data;
      const daily = data.code === 45;                       // the daily limit: waiting won't help
      if (res.status !== 429 || daily || attempt === 4) throw new Error(`Zoho Books: ${data.message} (${data.code})`);
      await pause(2 ** attempt * 1000);                     // 2, 4, 8 seconds
    }
  }

  return {
    async invoiceForOrder(order) {
      const found = await send('GET', '/invoices', null, { reference_number: order.id });
      let invoice = found.invoices[0];                      // a retry must not make a second invoice
      if (!invoice) {
        ({ invoice } = await send('POST', '/invoices', {
          customer_id: order.zohoCustomerId,
          reference_number: order.id,
          line_items: order.items.map(i => ({ item_id: i.zohoItemId, quantity: i.qty, rate: i.paise / 100 })),
        }));
      }
      if (invoice.status === 'draft') {                     // also true when an earlier try stopped half way
        await send('POST', `/invoices/${invoice.invoice_id}/status/sent`);
      }
      return invoice;
    },
    async recordPayment(invoice, payment) {
      const found = await send('GET', '/customerpayments', null, { reference_number: payment.id });
      if (found.customerpayments.length) return found.customerpayments[0];
      const amount = payment.paise / 100;                   // Books uses rupees, the gateway uses paise
      const done = await send('POST', '/customerpayments', {
        customer_id: invoice.customer_id,
        payment_mode: 'online',
        amount,
        date: payment.date,                                 // yyyy-mm-dd
        reference_number: payment.id,
        invoices: [{ invoice_id: invoice.invoice_id, amount_applied: amount }],
      });
      return done.payment;
    },
  };
}
```
> A new invoice made through the API is a draft. Mark it as sent, or it won't count as money owed.
@topic Connect a payment to an invoice
= Taking the payment and doing the bookkeeping are two separate jobs. The first must be quick, because the gateway is waiting for your answer. The second may take a minute, so it goes in a queue.
1. The payment webhook arrives. Check it, save it, and answer 200.
2. Put a job in a queue. Don't call Zoho inside the webhook: it could be slow and the gateway would send the event again.
3. The worker finds or creates the customer, then the invoice, then the payment.
4. Save the Zoho ids next to your order, so a retry carries on from the last step.
5. If it still fails, keep the job in a failed list and alert someone. Money records must not be lost quietly.
| Limit | Number | Error code |
|---|---|---|
| Requests a minute for one organisation | 100 | 44 |
| Requests a day | 1,000 (Free) to 10,000 (Premium and up) | 45 |
| Requests at the same time | 5 (Free), 10 (paid) | 1070 |
All three answer with status 429. Limits change, so check the official page before you design around them.
@lab books
@qa
?* What does Zoho Books do?
Accounting for small and medium companies: invoices, bills, expenses, bank matching, tax reports and an API to connect other apps.
?* What is organization_id and why is it needed?
One Zoho user can have several companies. The id says which one a request is for. Every Books API call needs it, and a customer or item from another organisation won't work.
?* How do you create an invoice through the API?
`POST /books/v3/invoices` with `customer_id` and `line_items`, plus `organization_id` in the URL. It starts as a draft, so mark it as sent or email it.
?* How do you record a payment?
`POST /customerpayments` with the customer, amount, date, mode, and an `invoices` list that says how much goes to each invoice.
?* A webhook is repeated. How do you avoid two invoices?
Put your order id in `reference_number`, look it up before creating, save the Zoho id in your database with a unique key, and let only one worker handle an order at a time.
?* How do you handle the API limits?
Queue the calls and send them slowly, cache things that rarely change such as items and taxes, wait and retry on 429, and use Zoho's webhooks instead of asking again and again.
?* CGST, SGST and IGST?
CGST and SGST share the tax when both sides are in the same state. IGST is for sales between states. Books picks them from the place of supply when GST is set up.
? Invoice vs estimate vs sales order vs credit note?
An estimate is an offer, a sales order confirms it, an invoice asks for payment, and a credit note lowers what the customer owes.
? How do Zoho CRM and Zoho Books work together?
The built-in integration syncs contacts, accounts and products, and shows invoices inside CRM. Use the API or Deluge (`zoho.books`) when you need your own rules.
? What is bank reconciliation?
Matching bank lines with the payments in the books, so differences such as gateway fees are found and recorded.
? The gateway sends ₹976 for a ₹1,000 payment. How do you record it?
The customer paid ₹1,000, so the invoice is fully paid. The gateway fee and its GST are your expenses. Don't mark the invoice as short.
