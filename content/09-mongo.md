@module mongo | MongoDB | Stores flexible documents instead of rows. | 4 days
@goal Write a find and an aggregation, and defend a choice between embedding and referencing.
@plan
- Documents, collections, CRUD, query operators {lab:mongo}
- Aggregation: `$match`, `$group`, `$lookup`, `$unwind` {lab:mongo}
- Schema design: embed or reference; Mongoose
- Indexes, `explain`, replica sets, sharding, transactions
@topic Documents and queries
= A SQL row is a line in a fixed form. A MongoDB document is a folder: everything about one order is in one place, and two folders don't have to look the same.
A document is JSON-like data, stored as BSON, which adds types such as dates, decimals and `ObjectId`. One document can be up to 16 MB.
```js mongosh: everyday queries
db.orders.insertOne({ customer: 'Rhea', city: 'Pune', total: 250, items: [{ sku: 'TEA', qty: 2 }], paid: true });
db.orders.find({ city: 'Pune', total: { $gte: 200 } }, { customer: 1, total: 1 }).sort({ total: -1 }).limit(10);
db.orders.find({ items: { $elemMatch: { sku: 'TEA', qty: { $gt: 1 } } } });    // both true for one item
db.orders.updateOne({ customer: 'Rhea' }, { $set: { paid: false }, $push: { items: { sku: 'CUP', qty: 1 } } });
db.stats.updateOne({ _id: 'visits' }, { $inc: { count: 1 } }, { upsert: true });  // create it if missing
```
> Without `$set` you are asking to replace the document. `updateOne` refuses that; `replaceOne` does it.
@topic Aggregation
= It works like chaining `filter` and `map` in JavaScript. Each step takes the documents from the step before, changes them, and passes them on.
A pipeline is a list of steps; each one passes its documents to the next. Put `$match` first so later steps handle less, and so it can use an index.
```js mongosh: top cities by paid sales
db.orders.aggregate([
  { $match: { paid: true } },
  { $group: { _id: '$city', sales: { $sum: '$total' }, orders: { $sum: 1 } } },
  { $sort: { sales: -1 } },
  { $limit: 3 },
  { $project: { _id: 0, city: '$_id', sales: 1, orders: 1 } },
]);
```
| Step | Like SQL |
|---|---|
| `$match` | `WHERE` or `HAVING` |
| `$group` | `GROUP BY` |
| `$project` | the `SELECT` list |
| `$lookup` | `LEFT JOIN` |
| `$unwind` | one row per array item |
@topic Embed or reference?
= Ask one question: when I open this, do I always need that too? If yes, keep it inside (**embed**). If it is shared or keeps growing, keep it apart and store its id (**reference**).
**Embed** what you read together and what belongs to one parent: an order's items and address. **Reference** what is shared, large or grows without end: customers, products, comments on a popular post.
```js models/order.js
import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },   // reference
  items: [{ name: String, price: Number, qty: { type: Number, min: 1 } }],               // embedded copy
  status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' },
}, { timestamps: true });

orderSchema.index({ customer: 1, createdAt: -1 });
export const Order = mongoose.model('Order', orderSchema);
```
Copying the item's name and price is right here: an old order must not change when the product's price does.
@topic Scaling and safety
= A replica set is the same data on several servers, for safety. Sharding is different data on each server, for size.
A **replica set** is one primary for writes and secondaries with copies; if the primary fails, the others elect a new one. **Sharding** splits a collection across servers by a shard key. A good key has many values and spreads writes; an increasing date sends every write to one shard.
A change to one document is always atomic. Changes across several documents need a transaction, which needs a replica set or sharded cluster.
@lab mongo
@qa
?* MongoDB vs a SQL database: when do you use each?
MongoDB suits data with changing shapes that you read as whole documents: catalogues, content, events. SQL suits strongly related data, many joins and strict rules: accounts, stock. MongoDB does have transactions, so say it depends on how the data is used.
?* Embedding vs referencing?
Embed for data read together, owned by one parent and limited in size. Reference for shared data, many-to-many, or lists that can grow without limit. Remember the 16 MB limit.
?* What is the aggregation pipeline?
A series of steps that filter, reshape, group and join documents on the server: `$match`, `$group`, `$sort`, `$project`, `$lookup`. Filter early.
?* How do you join collections?
`$lookup` in an aggregation, which works like a left join. In Mongoose, `populate` does it with extra queries. If you join all the time, rethink the schema.
?* How do indexes work in MongoDB?
B-trees, as in SQL. Compound, multikey (arrays), text, TTL and unique types exist. For compound indexes follow ESR: equality fields, then sort, then range. Check with `explain('executionStats')`: you want IXSCAN, not COLLSCAN.
?* What is an ObjectId?
The default 12-byte `_id`: 4 bytes of time, 5 random bytes, 3 bytes of counter. It roughly sorts by creation time.
?* BSON vs JSON?
BSON is the binary format MongoDB stores. It adds types JSON lacks, such as dates, 64-bit integers, decimals and binary data, and is quicker to scan.
?* What is a replica set?
Several servers with the same data. One primary takes writes, secondaries copy it and can take over. Write concern `majority` waits until most of them have the write.
?* What is sharding?
Splitting one collection across servers by a shard key, for data or traffic too big for one. The key decides whether work is spread evenly.
? Does MongoDB support transactions?
Yes, across several documents on replica sets and sharded clusters. Single-document changes are always atomic, so a good schema often avoids needing one.
? What is a capped collection? A TTL index?
A capped collection has a fixed size and overwrites its oldest documents. A TTL index deletes documents after a time, good for sessions and codes.
? What does Mongoose add?
Schemas, validation, defaults, hooks and `populate` on top of the driver. `lean()` returns plain objects and is faster for reading.
? How can user input attack a MongoDB query?
If `req.body.password` is `{"$ne": null}`, it matches anyone. Check that inputs are strings before using them in a query.
