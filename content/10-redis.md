@module redis | Redis cache | A very fast store in memory, used for caching, sessions, limits and queues. | 2 days
@goal Add a cache to an API and explain what happens when the data changes.
@plan
- Strings, hashes, lists, sets, sorted sets, expiry {lab:redis}
- Cache-aside, invalidation, stampede, eviction, persistence, locks {lab:cache}
@topic Data types and what they are for
= Your database is the storeroom. Redis is the small table next to you: there is less space, but everything is within reach.
| Type | Commands | Use |
|---|---|---|
| String | `SET`, `GET`, `INCR` | cached JSON, counters |
| Hash | `HSET`, `HGETALL` | one object with fields |
| List | `LPUSH`, `BRPOP` | a simple queue |
| Set | `SADD`, `SISMEMBER` | unique items, tags |
| Sorted set | `ZADD`, `ZRANGE` | leaderboards, delayed jobs |
| Stream | `XADD`, `XREADGROUP` | events with several readers |
```text redis-cli
SET product:7 '{"name":"Tea","price":60}' EX 300
GET product:7
TTL product:7
INCR visits:2026-12-21
ZADD scores 250 Rhea 90 Amit
ZRANGE scores 0 9 REV WITHSCORES
```
The first line saves the product under the name `product:7` and forgets it after 300 seconds (`EX 300`). `TTL` tells you how many seconds are left. `INCR` adds one to a counter, and `ZADD` keeps a list sorted by score.
@topic Cache-aside
Look in the cache. If it is there (a **hit**), use it. If not (a **miss**), read the database, save the result with an expiry, and return it. When the data changes, update the database first, then **delete** the key.
An example: a product is read 1,000 times a minute and kept for five minutes. The database answers once, and Redis answers the other 4,999 reads.
```js cache.js
export async function cached(redis, key, seconds, load) {
  try {
    const hit = await redis.get(key);
    if (hit !== null) return JSON.parse(hit);
  } catch (err) {
    console.error('cache down, using the database', err.message);   // a cache must never break the app
  }
  const value = await load();
  const expiry = seconds + Math.floor(Math.random() * seconds * 0.1); // so keys don't expire together
  await redis.set(key, JSON.stringify(value), { EX: expiry }).catch(() => {});
  return value;
}

export async function updatePrice(db, redis, id, price) {
  await db.query('UPDATE products SET price = ? WHERE id = ?', [price, id]);
  try {
    await redis.del('product:' + id);                                // the next read loads the new price
  } catch (err) {
    console.error('old price may show until it expires', err.message); // the change itself is saved
  }
}
```
> Why delete instead of writing the new value? Two updates at once could leave the older value in the cache. Deleting is simpler and safer.
@topic When caches go wrong
= The first three problems are the same accident. For a moment the cache can't help, and everybody runs to the database at once.
| Problem | What happens | Fix |
|---|---|---|
| Stampede | a popular key expires and everyone hits the database | one request reloads behind a lock; refresh early |
| Penetration | many requests for ids that don't exist | cache “not found” briefly; a Bloom filter, a small list that can say “surely not there” |
| Avalanche | many keys expire together | add a random amount to each expiry |
| Stale data | the cache shows an old value | delete on write, short expiry |
When memory is full, Redis follows `maxmemory-policy`. The default, `noeviction`, refuses writes. For a cache choose `allkeys-lru` or `allkeys-lfu`.
@topic Keeping data and locking
= RDB is a photo taken now and then. AOF is a diary of every change. A lock is a “busy” sign on a door.
**RDB** saves a snapshot now and then: small and quick to load, but you lose the latest writes. **AOF** logs each write: with `everysec` you lose about one second at most. Many use both.
A simple lock: `SET lock:order:7 <random> NX PX 5000`. `NX` means only if it doesn't exist, `PX` makes it expire if you crash. So if a worker crashes, its sign falls off by itself after 5 seconds. The random text proves the sign is yours: take it down only if the text still matches, with a small Lua script.
@lab redis
@lab cache
@qa
?* Why is Redis fast?
Data is in memory, the structures are simple, and commands run one at a time on one thread, so there are no locks. Newer versions use extra threads for network work.
?* What is cache-aside? What other patterns exist?
The app checks the cache, then the database, then fills the cache. Read-through: the cache loads the data itself. Write-through: writes go to cache and database together. Write-behind: the cache writes to the database later, which risks loss.
?* How do you keep the cache correct when data changes?
Update the database, then delete the key, and give every key an expiry as a safety net. State how stale the data may be; prices and stock need less than a blog page.
?* How does key expiry work?
Set it with `EX` or `EXPIRE`. Redis removes an expired key when someone asks for it, and also checks a sample of keys in the background.
?* What are eviction policies?
What Redis does when memory is full: `noeviction`, `allkeys-lru`, `allkeys-lfu`, `volatile-lru`, `volatile-ttl`, random. `volatile` policies only remove keys that have an expiry.
?* RDB vs AOF?
RDB is a snapshot from time to time: compact, fast restart, loses recent writes. AOF logs writes: safer, larger. Use both if the data matters; for a pure cache you may need neither.
?* Redis vs Memcached?
Memcached is a simple cache for strings and uses several threads. Redis has more data types, persistence, replication, pub/sub and scripts.
?* What is a cache stampede?
A popular key expires and many requests rebuild it together, overloading the database. Let one request rebuild behind a short lock, serve the old value meanwhile, and vary expiry times.
? How do you build a rate limiter?
`INCR` a key such as `limit:user:7:minute`, set an expiry on the first hit, and refuse above the limit with 429. Do both in one Lua script or `MULTI`, so a crash can't leave a key without expiry.
? Sentinel vs Cluster?
Sentinel watches a primary and its replicas and promotes a replica if the primary fails. Cluster also splits data over several primaries using 16,384 hash slots.
? Pub/Sub vs Streams?
Pub/Sub sends messages only to those listening now and keeps nothing. Streams store messages, allow groups of readers and confirm each message.
? Why shouldn't you run KEYS * in production?
It looks at every key and blocks the single thread. Use `SCAN`, which works in small steps.
