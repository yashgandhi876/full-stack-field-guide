@module sql | SQL | Questions about joins, groups and the “second highest” come up almost every time. | 5 days
@goal Write joins, groups and window functions without looking them up, and explain an index.
@plan
- `SELECT`, `WHERE`, `ORDER BY`, `NULL`, `LIKE` {lab:sql}
- Joins, `GROUP BY`, `HAVING` {lab:sql}
- Subqueries, CTEs, window functions {lab:sql}
- Keys, normalisation, indexes, `EXPLAIN`
- Transactions, isolation, deadlocks
@topic The order a query runs in
You write `SELECT` first, but the database works in this order: `FROM` and `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. That is why `WHERE` can't use `COUNT(*)`, and `HAVING` can.
```sql Tables used in this module
CREATE TABLE customers (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, city VARCHAR(50));
CREATE TABLE orders (
  id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  total INT NOT NULL,
  status VARCHAR(20) NOT NULL,
  placed_on DATE NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
CREATE INDEX idx_orders_customer_date ON orders (customer_id, placed_on);
```
@topic Joins and groups
| Join | Keeps |
|---|---|
| `INNER JOIN` | rows that match on both sides |
| `LEFT JOIN` | every left row; `NULL` where the right has no match |
| `RIGHT JOIN` | every right row |
| `FULL JOIN` | every row from both (MySQL doesn't have it; use `UNION`) |
| `CROSS JOIN` | every pair |
```sql Spend per customer, including those who bought nothing
SELECT c.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY spent DESC;
```
> The filter on `o.status` is in `ON`, not `WHERE`. In `WHERE` it would remove customers without orders and turn the left join into an inner join.
@topic Window functions
A window function calculates over a group of rows but keeps every row.
```sql The latest order of each customer
WITH ranked AS (
  SELECT id, customer_id, total, placed_on,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed_on DESC, id DESC) AS rn
  FROM orders
)
SELECT id, customer_id, total FROM ranked WHERE rn = 1;
```
For the values 90, 90, 80: `ROW_NUMBER` gives 1, 2, 3. `RANK` gives 1, 1, 3. `DENSE_RANK` gives 1, 1, 2, so use it for “second highest”.
```sql Second highest order total
SELECT MAX(total) AS second_highest
FROM orders
WHERE total < (SELECT MAX(total) FROM orders);
```
@topic Indexes and transactions
An **index** is a sorted copy of some columns, usually a B-tree, so the database can jump to rows instead of reading them all. It makes reads faster, writes slower, and takes space. An index on `(customer_id, placed_on)` helps a search by `customer_id`, or by both, but not by `placed_on` alone.
Indexes are skipped when you wrap the column, as in `YEAR(placed_on) = 2026`, or start a search with a wildcard, as in `LIKE '%tea'`. Check with `EXPLAIN`.
A **transaction** makes several changes succeed or fail together.
```sql Move money safely
CREATE TABLE accounts (id INT PRIMARY KEY, balance INT NOT NULL);
INSERT INTO accounts VALUES (1, 500), (2, 100);
START TRANSACTION;
UPDATE accounts SET balance = balance - 200 WHERE id = 1 AND balance >= 200;
UPDATE accounts SET balance = balance + 200 WHERE id = 2;
COMMIT;
```
Check that the first update changed one row; if not, `ROLLBACK`.
@lab sql
@qa
?* What are the types of joins?
Inner, left, right, full, cross, and self join (a table joined to itself, such as employee to manager). Left join plus `WHERE right.id IS NULL` finds rows without a match.
?* WHERE vs HAVING?
`WHERE` filters rows before grouping. `HAVING` filters groups after it, so it can use `COUNT` and `SUM`.
?* How do you find the second highest salary?
`SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)`. For the Nth, use `DENSE_RANK()` in a subquery and filter by rank, which handles ties.
?* DELETE vs TRUNCATE vs DROP?
`DELETE` removes chosen rows and can be rolled back. `TRUNCATE` empties the table quickly; in MySQL it commits and resets the auto-increment. `DROP` removes the table itself.
?* What is normalisation?
Storing each fact once. 1NF: single values in each column. 2NF: no column depends on part of a combined key. 3NF: no column depends on another non-key column. Sometimes you copy data on purpose to make reads faster.
?* What is an index? When does it hurt?
A sorted structure that finds rows quickly. It slows down inserts and updates and takes space. It helps little on columns with few different values.
?* Primary key vs unique key vs foreign key?
A primary key identifies a row: unique, not null, one per table. A unique key also blocks duplicates but there can be several and it may allow nulls. A foreign key points to a row in another table.
?* What is ACID?
Atomic: all or nothing. Consistent: rules hold. Isolated: transactions don't disturb each other. Durable: committed data survives a crash.
?* RANK vs DENSE_RANK vs ROW_NUMBER?
`ROW_NUMBER` is always different. `RANK` gives ties the same number and then skips. `DENSE_RANK` gives ties the same number without skipping.
?* UNION vs UNION ALL?
`UNION` removes duplicates, which costs time. `UNION ALL` keeps everything. Use `ALL` unless you need the duplicates removed.
? How does NULL behave?
`NULL` means unknown, so `NULL = NULL` isn't true. Use `IS NULL`. `COUNT(column)` skips nulls, `COUNT(*)` doesn't. `NOT IN` with a null in the list returns no rows; `NOT EXISTS` is safer.
? What are the isolation levels?
Read uncommitted, read committed, repeatable read (MySQL's default) and serializable. Higher levels prevent dirty reads, non-repeatable reads and phantoms, but make transactions wait more.
? How do you speed up a slow query?
Run `EXPLAIN`, look for full table scans, add or fix an index, select only needed columns, and page by last id instead of a large `OFFSET`.
? What is a deadlock?
Two transactions each hold a lock the other needs. The database cancels one. Lock rows in the same order, keep transactions short, and retry the cancelled one.
? How do you find duplicate rows?
`SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1`. Then add a unique key so it can't happen again.
