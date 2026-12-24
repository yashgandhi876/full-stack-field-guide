@module php | PHP | Runs a large share of the web: WordPress, Laravel and many business systems. | 6 days
@goal Write a small, safe PHP page with a form, a database query and a login session.
@plan
- Syntax, strings, arrays, functions, types, `==` vs `===`
- Forms, superglobals, GET and POST, `htmlspecialchars` {lab:php}
- Sessions, cookies, password hashing
- Classes, interfaces, traits, exceptions {lab:php}
- PDO with prepared statements
- Composer, autoloading, PSR standards; look at Laravel
@topic Modern PHP in one page
= A PHP page is a market stall that is put up for each customer and taken down again. Nothing stays on the table, so write down whatever the next request will need.
PHP starts fresh for each request: run the script, send the answer, forget everything. Anything that must last goes in a session, cache or database.
```php Types, arrays and match
<?php
declare(strict_types=1);                          // no silent type conversion

function price(int $paise, string $currency = 'INR'): string {
    $sign = match ($currency) {
        'INR' => '₹',
        'USD' => '$',
        default => $currency . ' ',
    };
    return $sign . number_format($paise / 100, 2);
}

$orders = [
    ['id' => 1, 'city' => 'Pune', 'total' => 25000],
    ['id' => 2, 'city' => 'Delhi', 'total' => 90000],
];
$pune = array_filter($orders, fn(array $o): bool => $o['city'] === 'Pune');
$total = array_sum(array_column($orders, 'total'));

echo price($total), ' ', count($pune), ' ', $orders[5]['id'] ?? 'none', "\n";   // ₹1,150.00 1 none
```
> `"$name"` fills in variables, `'$name'` doesn't. Join strings with a dot. Since PHP 8, `0 == "a"` is false; it used to be true.
@topic Forms, safety and sessions
= SQL injection and XSS have the same cause: text typed by a stranger is treated as an instruction. The cure is to keep it as plain text.
Never trust input. The three classic attacks and their fixes:
| Attack | What happens | Fix |
|---|---|---|
| SQL injection | input becomes part of the query | prepared statements |
| XSS | input becomes HTML in the page | `htmlspecialchars` when printing |
| CSRF | another site submits your form | a secret token in the form, `SameSite` cookies |
Say you build a query by joining text, and someone types `' OR '1'='1` into the email box. The condition is now true for every user. With a prepared statement, the database looks for a person whose email is exactly that odd text, and finds nobody.
```php login.php
<?php
declare(strict_types=1);
session_start();
$pdo = new PDO('mysql:host=localhost;dbname=shop;charset=utf8mb4', 'app', getenv('DB_PASSWORD'));

$_SESSION['csrf'] ??= bin2hex(random_bytes(32));
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf'], $_POST['csrf'] ?? '')) {
        http_response_code(403);
        exit('Please reload the page and try again.');
    }
    $find = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ?');
    $find->execute([$_POST['email'] ?? '']);
    $user = $find->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($_POST['password'] ?? '', $user['password_hash'])) {
        session_regenerate_id(true);              // a new id stops session fixation
        $_SESSION['user_id'] = $user['id'];
        header('Location: /orders.php');
        exit;                                     // always exit after a redirect
    }
    $error = 'Wrong email or password';
}
?>
<form method="post">
  <input type="hidden" name="csrf" value="<?= htmlspecialchars($_SESSION['csrf']) ?>">
  <input type="email" name="email" value="<?= htmlspecialchars($_POST['email'] ?? '') ?>">
  <input type="password" name="password">
  <p><?= htmlspecialchars($error) ?></p>
  <button>Log in</button>
</form>
```
@topic Classes, interfaces and traits
= An interface is a job description: “can send a message”. A class does the job. A trait is a set of ready-made skills you can add to any class.
```php OOP the PHP 8 way
<?php
declare(strict_types=1);

interface Notifier { public function send(string $to, string $text): string; }

trait Timestamps {                                // code shared by unrelated classes
    public function stamp(string $text): string { return "[order] $text"; }
}

final class SmsNotifier implements Notifier {
    use Timestamps;
    public function __construct(private readonly string $sender) {}   // makes and sets the property
    public function send(string $to, string $text): string {
        return "{$this->sender} > $to: " . $this->stamp($text);
    }
}

enum Status: string { case Paid = 'paid'; case Failed = 'failed'; }

function notify(Notifier $n, Status $s): string { // depends on the interface, not the class
    return $n->send('+91-00000', "Payment {$s->value}");
}
echo notify(new SmsNotifier('SHOP'), Status::from('paid')), "\n";
```
@topic Composer and autoloading
= If you know npm, you know Composer. `composer.json` is the `package.json`, and the `vendor` folder is the `node_modules`.
**Composer** installs packages and writes an autoloader, so classes load when first used. With PSR-4, `App\Order\Cart` lives in `src/Order/Cart.php`.
```json composer.json
{
  "require": { "php": ">=8.4", "guzzlehttp/guzzle": "^7.0" },
  "autoload": { "psr-4": { "App\\": "src/" } }
}
```
Put `require __DIR__ . '/vendor/autoload.php';` at the top of the entry file. **Laravel** adds routing, the Eloquent ORM, Blade templates, queues and login on top of this.
@lab php
@qa
?* == vs === in PHP?
`==` converts types first, `===` also checks the type. PHP 8 made `==` safer (`0 == "a"` is now false), but `===` is still the right habit, for example with `strpos`, which can return 0.
?* include vs require, and the _once versions?
If the file is missing, `include` warns and carries on, `require` stops with a fatal error. `_once` loads a file only the first time. With Composer you rarely need them.
?* GET vs POST?
GET puts data in the URL, for reading; it can be cached and bookmarked. POST sends it in the body, for changes. POST isn't secret by itself: you still need HTTPS.
?* Sessions vs cookies?
A cookie is stored in the browser. A session is stored on the server, and the browser only holds its id in a cookie. Keep important data in the session.
?* How do you prevent SQL injection?
Prepared statements: `prepare` with placeholders, then `execute` with the values. The database never treats the values as SQL. Escaping by hand is easy to get wrong.
?* How do you store passwords?
`password_hash($password, PASSWORD_DEFAULT)` when saving and `password_verify` when logging in. Never md5 or sha1.
?* What are superglobals?
Arrays available everywhere: `$_GET`, `$_POST`, `$_SERVER`, `$_SESSION`, `$_COOKIE`, `$_FILES`, `$_ENV`, `$_REQUEST`, `$GLOBALS`.
?* What are traits?
Reusable groups of methods you `use` in classes. PHP allows only one parent class, so traits share code between unrelated classes.
?* Abstract class vs interface?
An interface lists methods a class must have; a class can implement many. An abstract class can hold code and properties, and a class can extend only one.
?* What are magic methods?
Methods PHP calls by itself: `__construct`, `__destruct`, `__get`, `__set`, `__call`, `__toString`, `__invoke`.
?* What is autoloading? What are namespaces for?
Autoloading loads a class file when the class is first used. Namespaces stop name clashes. Composer's PSR-4 rule links the two.
? echo vs print?
Both print text. `echo` takes several values and returns nothing. `print` takes one and returns 1. Use `echo`.
? PDO vs mysqli?
PDO works with many databases and has named placeholders. mysqli is only for MySQL. Both support prepared statements.
? What is new in PHP 8?
Named arguments, `match`, constructor promotion, union types, `?->`, attributes and JIT in 8.0; enums and `readonly` in 8.1; property hooks in 8.4; the pipe operator `|>` in 8.5.
? How do you handle errors in PHP?
`try/catch/finally` with exceptions. `Throwable` covers both `Exception` and `Error`. In production, log errors and set `display_errors` off.
