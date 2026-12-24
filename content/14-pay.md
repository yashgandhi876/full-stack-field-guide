@module pay | Payment gateways | Razorpay, Stripe and the rules that stop money mistakes. | 3 days
@goal Explain a payment from click to delivery, including what happens when the browser closes.
@plan
- The flow: order, checkout, signature, webhook; authorise vs capture
- Webhooks, raw body, duplicates, idempotency, refunds {lab:pay}
- Build a Razorpay test-mode checkout
@topic The payment flow
= When a customer says “I have paid”, a careful shopkeeper still looks at the bank's message. Here the browser is the customer and the webhook is the bank's message.
1. The browser asks **your server** to pay for a cart. The server works out the amount and creates an **order** at the gateway.
2. The browser opens the gateway's checkout with the order id. Card details go to the gateway, never to you.
3. The browser gets a payment id and a **signature**. Your server checks the signature.
4. The gateway also calls your **webhook**. This is the message you rely on, because the customer may close the tab after paying.
5. Only then mark the order as paid and deliver.
> Never take the amount from the browser; anyone can change it. And keep money as whole numbers in the smallest unit: ₹250.00 is `25000` paise. With decimals, `0.1 + 0.2` is not `0.3`.
@topic Create the order and check the signature
= The signature is a seal. You and the gateway share a secret. The gateway mixes the message with the secret (this mixing is called **HMAC**) and sends the result along. You do the same mixing. If your result is equal, the message is real and nobody changed it.
```js payments.js
import { createHmac, timingSafeEqual } from 'node:crypto';
import express from 'express';

const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;

export function validSignature(message, signature, secret) {
  const expected = Buffer.from(createHmac('sha256', secret).update(message).digest('hex'));
  const given = Buffer.from(String(signature ?? ''));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function paymentRoutes(store) {              // store = your database functions
  const router = express.Router();

  // The webhook needs the RAW body, so this route comes before express.json()
  router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    // req.body is a Buffer only when the content type was JSON
    if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('X-Razorpay-Signature'), RAZORPAY_WEBHOOK_SECRET)) {
      return res.sendStatus(400);
    }
    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity;
      // one transaction: save the event id (unique) and mark the order as paid
      await store.markPaidOnce(req.get('x-razorpay-event-id'), payment.order_id, payment.id, payment.amount);
    }
    res.sendStatus(200);                            // answer quickly, within 5 seconds
  });

  router.use(express.json());

  router.post('/orders', async (req, res) => {
    const cart = await store.findCart(req.body?.cartId);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    const answer = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64'),
      },
      body: JSON.stringify({ amount: cart.totalPaise, currency: 'INR', receipt: String(cart.id) }),
    });
    if (!answer.ok) return res.status(502).json({ error: 'Payment service is not available' });
    const order = await answer.json();
    await store.savePaymentOrder(cart.id, order.id, order.amount);
    res.status(201).json({ orderId: order.id, amount: order.amount, key: RAZORPAY_KEY_ID });
  });

  router.post('/verify', async (req, res) => {
    const { cartId, paymentId, signature } = req.body ?? {};
    const orderId = await store.orderIdFor(cartId); // our own copy, not the one from the browser
    const ok = !!orderId && validSignature(`${orderId}|${paymentId}`, signature, RAZORPAY_KEY_SECRET);
    res.status(ok ? 200 : 400).json({ ok });
  });
  return router;
}
```
`timingSafeEqual` takes the same time for every wrong guess, so an attacker can't learn the signature bit by bit.
@topic Webhooks: three rules
= A **webhook** is the gateway phoning you: “this payment is done”. If you don't pick up, it phones again. So you can get the same call twice, or two calls in the wrong order.
- **Check the signature on the raw body.** If JSON is parsed and written again, spaces or order can change and the signature no longer matches.
- **Expect duplicates.** Gateways send an event at least once. Save the event id in a column with a unique key, in the same transaction as the change.
- **Expect any order.** `payment.captured` may come before `payment.authorized`. Never move an order from paid back to pending.
| | Razorpay | Stripe |
|---|---|---|
| Signature header | `X-Razorpay-Signature` | `Stripe-Signature` (has a time) |
| Signed text | raw body | time + `.` + raw body |
| Event id | `x-razorpay-event-id` header | `id` in the event |
| Tries again for | 24 hours | up to 3 days (live mode) |
Also run a daily check: compare your orders with the gateway's list and fix those with no webhook.
@topic Idempotency
= Something is **idempotent** if doing it twice changes no more than doing it once. Pressing a lift button twice doesn't call two lifts. Charging a card twice does take the money twice, so you have to build the protection yourself.
If a request times out, you don't know whether it worked. An **idempotency key** makes a retry safe: the server remembers the key and returns the first answer instead of charging again. Stripe takes an `Idempotency-Key` header on POST requests.
```sql The database is the final guard
CREATE TABLE payment_events (
  event_id VARCHAR(100) PRIMARY KEY,
  received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE payments (
  id VARCHAR(100) PRIMARY KEY,
  order_id VARCHAR(100) NOT NULL UNIQUE,
  amount_paise BIGINT NOT NULL,
  status VARCHAR(20) NOT NULL
);
```
@lab pay
@qa
?* Explain the payment flow.
The server creates an order with its own amount, the browser opens the gateway's checkout, the server verifies the signature, and the webhook confirms the final state. Goods are sent only after a verified confirmation.
?* Why do we need webhooks if the browser already tells us?
The browser can close, lose its connection or be faked. The webhook goes from server to server and is retried. The browser's answer is only for showing a quick message.
?* How do you verify a webhook?
Calculate HMAC-SHA256 of the raw request body with the webhook secret and compare it with the header using a constant-time comparison. For Stripe, also check that the time is recent.
?* The same webhook arrives twice. What happens?
Nothing the second time. Save the event id with a unique constraint in the same transaction as the update. If the insert fails because it exists, answer 200 and stop.
?* What is an idempotency key?
A unique id the client sends with a request. The server stores the result for that key, so a retry returns the same result and doesn't charge again.
?* Authorise vs capture?
Authorise holds the money on the card. Capture takes it. Hotels and shops may capture later. If you never capture, the hold is released.
?* Money was taken but the order says “pending”. What do you do?
Look up the payment at the gateway by order id. If it is captured, mark the order paid through the same idempotent code. Then find out why the webhook failed. A scheduled check should catch these.
?* How do you handle refunds?
Call the refund API from the server with an idempotency key, save it as `processing`, and set the final state from the refund webhook. Support part refunds and never refund more than was paid.
? What is PCI DSS?
Security rules for anyone who handles card data. With the gateway's hosted checkout, card numbers never touch your server, so far fewer rules apply. Never store a CVV.
? Why store money as integers?
Decimal fractions can't be stored exactly in binary floating point. Use the smallest unit as an integer, or a DECIMAL column.
? How do you test payments?
Use test keys and the gateway's test cards. Test success, failure, a closed tab, a double click, a repeated webhook, a wrong signature and a refund. For local webhooks use the gateway's CLI or a tunnel.
? How would you support two gateways?
One interface with `createOrder`, `verify`, `refund` and `parseWebhook`, and one adapter for each gateway. The rest of the app knows only the interface.
