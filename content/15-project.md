@module project | Final project | One shop that uses everything, ready to show in an interview. | 10 days
@goal Build it, put it online, and explain every arrow in the picture below.
@plan
- Plan the pages, the API and the tables; set up Git, ESLint and TypeScript
- Express API: products and orders, validation, error handler
- Database: MongoDB for products, SQL for orders and payments
- React pages: list, search, product, cart with Redux Toolkit
- Login with bcrypt and JWT; an admin role
- Redis cache for the product list; rate limit on login
- Product pictures: presigned uploads to a private S3 bucket
- Razorpay test mode: order, signature, webhook
- After payment: receipt email and PDF, sent by a worker through a queue
- Dockerfile, Compose, pipeline to AWS; write the README and draw the diagram
@topic How the parts fit
@diagram
Follow one order. Rhea opens the shop (CloudFront) and sees the tea list (from Redis, or MongoDB the first time). She pays with Razorpay. The webhook tells the API, which marks the order as paid in MySQL and puts a job in the queue. Rhea sees “paid” now; a worker sends her the receipt a moment later.
Every payment ends in the queue, so a slow email service can never block a customer. If you only have time for half of it, build the shop, the payment and the deployment; these three get the most questions.
@topic What to put in the README
- What it does in two sentences, a link to the live site, and three pictures
- The diagram, and one line about why you chose each part
- How to run it: `docker compose up`, plus an `.env.example` without real keys
- What you would improve next. An honest list looks better than a perfect one
@qa
?* Tell me about your project.
Use this order: the problem, who uses it, the main parts, one hard thing you solved, and the result. Two minutes. Then stop and let them ask.
?* What was the hardest bug?
Prepare one true story: what you saw, how you narrowed it down, the cause, the fix, and the test that keeps it away. The duplicate webhook is a good one if it happened to you.
?* What happens when 10,000 people open the product page at once?
CloudFront serves the files and pictures. The API reads the list from Redis, so the database gets one query a minute instead of thousands. API containers scale behind a load balancer because sessions are not kept in memory.
?* Two people buy the last item at the same time. What happens?
Reduce the stock with one conditional update: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0`. If no row changed, it is sold out. Do it in the same transaction as the order.
?* Why did you use both SQL and MongoDB?
Orders and payments need strict relations and transactions, so SQL. Products have different attributes for each category, so documents fit well. Say honestly that one database would also be enough for a small shop.
?* The email service is down for an hour. What does the customer notice?
Only that the receipt comes late. The payment is saved and the job waits in the queue. The worker tries again with longer waits, and jobs that keep failing go to a list that alerts us.
? How do you know the site is healthy?
A `/health` route for the load balancer, logs with a request id, error and speed alarms in CloudWatch, and an alert when failed jobs pile up.
? What would you change if you did it again?
Name one real thing, such as writing tests for the payment code first, and say what it cost you not to.
