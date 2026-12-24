@module react | React | User interfaces made of functions and state. | 7 days
@goal Build a searchable list that loads data, handles errors, and explain why each render happens.
@plan
- JSX, components, props, lists and keys
- `useState`, events, forms (controlled inputs) {lab:react}
- `useEffect`: loading data, cleaning up
- Lifting state up, context, custom hooks {lab:react}
- `useRef`, `useMemo`, `useCallback`, `memo`
- Routing, error boundaries, code splitting
- Build a product page with search, cart and checkout form
@topic Components, props and state
= You describe how the screen should look for the data you have now. When the data changes, React runs your function again and updates the page. You never write “find this element and change its text”.
A component is a function that returns JSX. **Props** come from the parent and are read-only. **State** belongs to the component; setting it makes React run the function again.
```jsx A cart row
import { useState } from 'react';

export function CartRow({ name, price, onRemove }) {
  const [qty, setQty] = useState(1);
  return (
    <li>
      {name}: ₹{price * qty}
      <button onClick={() => setQty(q => q + 1)}>+</button>
      <button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
      <button onClick={onRemove}>Remove</button>
    </li>
  );
}
```
> Use `setQty(q => q + 1)` when the new value depends on the old one. `setQty(qty + 1)` twice in one click adds only one, because both use the same old value.
**Keys** tell React which list item is which. Use the item's id. With the index, typed text and checkboxes can jump to the wrong row after a delete or sort.
@topic useEffect: talking to the outside
= Rendering works out what to show. An effect is for “and once it is on the screen, also do this”. The cleanup is like switching off the light when you leave the room.
Effects are for syncing with something outside React: a request, a subscription, a timer. The cleanup function runs before the next effect and when the component goes away.
```jsx Load data safely
import { useEffect, useState } from 'react';

export function Orders({ city }) {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    const stop = new AbortController();
    setState({ status: 'loading' });
    fetch(`/api/orders?city=${encodeURIComponent(city)}`, { signal: stop.signal })
      .then(res => (res.ok ? res.json() : Promise.reject(new Error('Error ' + res.status))))
      .then(orders => setState({ status: 'ready', orders }))
      .catch(err => { if (err.name !== 'AbortError') setState({ status: 'failed', message: err.message }); });
    return () => stop.abort();            // city changed or we left: ignore the old answer
  }, [city]);

  if (state.status === 'loading') return <p>Loading…</p>;
  if (state.status === 'failed') return <p role="alert">{state.message}</p>;
  return <ul>{state.orders.map(o => <li key={o.id}>{o.id}: ₹{o.total}</li>)}</ul>;
}
```
Why cancel the request? Say someone picks Pune and then quickly Delhi. If the Pune answer comes back last, it would replace the Delhi list on the screen. The cleanup stops the Pune request first.
| Dependencies | Runs |
|---|---|
| none given | after every render |
| `[]` | once, after the first render |
| `[city]` | first render, then when `city` changes |
In development, `StrictMode` runs each effect twice to reveal missing cleanups. You don't need an effect for values you can work out while rendering, such as a total or a filtered list.
@topic Sharing state: lifting, context, custom hooks
= Props are handed over in person, from parent to child to grandchild. Context is a notice board: you pin the value up once, and every component below can read it.
Move state to the closest common parent (**lifting state up**). For values used everywhere, such as theme or logged-in user, use **context**. Every component that reads a context renders again when its value changes.
```jsx Context and a custom hook
import { createContext, useContext, useMemo, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const value = useMemo(() => ({
    items,
    add: item => setItems(list => [...list, item]),               // a new array, never push
    remove: id => setItems(list => list.filter(i => i.id !== id)),
  }), [items]);
  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart needs a CartProvider above it');
  return cart;
}
```
@topic Performance
= “Render” means that React runs your function again. It doesn't mean the page is redrawn. If the result is the same as before, the page isn't touched.
React renders a component when its state changes, its parent renders, or a context it reads changes. Rendering is usually cheap. Measure with the React Profiler before you optimise.
- `memo(Component)` skips rendering when the props are the same.
- `useMemo` remembers a calculated value. `useCallback` remembers a function, so a `memo` child sees the same prop.
- The React Compiler can add this memoisation for you when it is set up in the build.
- For long lists, draw only the visible rows (virtualisation). For big pages, load parts with `lazy` and `Suspense`.
@lab react
@qa
?* What is the virtual DOM?
A description of the UI as plain objects. After a state change React builds a new one, compares it with the last (reconciliation), and changes only the real DOM nodes that differ.
?* Props vs state?
Props are inputs from the parent and are read-only. State is owned by the component and changes with its setter. Setting state causes a render. New props arrive when the parent renders, and that renders the child too.
?* Why do lists need keys?
Keys let React match items between renders. A stable id keeps each row's state with the right item. An index breaks when items are added, removed or sorted.
?* Explain useEffect and its dependency array.
It runs after React has updated the page, to sync with something outside. No array: every render. Empty array: once. Values in the array: when one of them changes. Return a cleanup to cancel requests, timers and subscriptions.
?* Controlled vs uncontrolled inputs?
Controlled: React state holds the value through `value` and `onChange`. Uncontrolled: the DOM holds it, and you read it with a ref or `FormData`. Controlled makes live validation easy.
?* useMemo vs useCallback vs memo?
`useMemo` caches a value, `useCallback` caches a function, `memo` skips a component's render when its props haven't changed. They help only when something is slow or a memoised child needs a stable prop.
?* What are the rules of hooks?
Call hooks at the top level of a component or another hook, never in loops, conditions or after an early return. React matches them by call order.
?* What is prop drilling and how do you avoid it?
Passing a prop through components that don't use it. Fix it by passing components as `children`, with context, or with a store such as Redux.
?* What is a custom hook?
A function starting with `use` that calls other hooks, such as `useDebounce`. It shares logic, not state: each component that uses it gets its own state.
? Why does setState seem not to update at once?
State is a snapshot for that render. The setter asks for a new render, and updates in one event are batched. Use the updater form when you need the latest value.
? What is an error boundary?
A component that catches errors thrown while its children render and shows a fallback. It doesn't catch errors in event handlers or in most async code. It is still written as a class, or taken from a library.
? What are Server Components?
Components that run on the server and send their result, not their code, to the browser. They can read the database directly but can't use state or effects. Frameworks like Next.js provide them.
? useRef vs useState?
Changing a ref doesn't cause a render. Use it for DOM nodes, timer ids and other values the screen doesn't show.
? How do you stop an old request from overwriting a new one?
Cancel it in the effect's cleanup with `AbortController`, or set an `ignore` flag there. Libraries like TanStack Query and RTK Query handle this for you.
