@module redux | Redux | One predictable store for state that many pages share. | 3 days
@goal Write a slice, a selector and an async thunk, and say when you would not use Redux.
@plan
- Store, action, reducer, dispatch; the one-way data flow
- Redux Toolkit: `createSlice`, `configureStore`, `useSelector`, `useDispatch` {lab:redux}
- `createAsyncThunk`, `createSelector`, RTK Query, DevTools
@topic The data flow
= Think of a bank counter. You don't walk into the vault (the **store**). You fill in a slip that says what happened (an **action**), and the clerk follows fixed rules (the **reducer**) to work out the new balance. Every change leaves a slip, so you can always see how you got here.
1. A component **dispatches** an action: a plain object like `{ type: 'cart/added', payload: item }`.
2. The **reducer** takes the old state and the action and returns the new state.
3. The **store** keeps it, and components that **select** the changed part render again.
Three rules: one store, state is read-only, and changes are made by pure functions. Pure means the same input always gives the same output, with no requests, random numbers or dates inside.
@topic Redux Toolkit
= A **slice** is one part of the store together with its rules, such as the cart. You write the rules and Redux Toolkit makes the slips (actions) for you. A **selector** is a question to the store, such as “what is the total?”.
Redux Toolkit is the official way to write Redux. In a slice you may write code that looks like it changes state, because Immer turns it into a safe copy.
```js cartSlice.js
import { createSlice, createSelector, configureStore } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], coupon: null },
  reducers: {
    added(state, { payload }) {
      const line = state.items.find(i => i.id === payload.id);
      if (line) line.qty += 1;                    // fine here: Immer makes the copy
      else state.items.push({ ...payload, qty: 1 });
    },
    removed(state, { payload: id }) {
      state.items = state.items.filter(i => i.id !== id);
    },
  },
});
export const { added, removed } = cartSlice.actions;

export const selectTotal = createSelector(        // recalculates only when items change
  state => state.cart.items,
  items => items.reduce((sum, i) => sum + i.price * i.qty, 0),
);
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });

store.dispatch(added({ id: 1, name: 'Tea', price: 60 }));
store.dispatch(added({ id: 1, name: 'Tea', price: 60 }));
console.log(selectTotal(store.getState()));       // 120
```
```jsx In a component
import { useDispatch, useSelector } from 'react-redux';
import { added, selectTotal } from './cartSlice';

export function AddButton({ product }) {
  const total = useSelector(selectTotal);
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(added(product))}>Add (cart: ₹{total})</button>;
}
```
@topic Async work
= The clerk's rules can't include “phone the server and wait”. So a **thunk** makes the call and sends two slips: first “started”, then “worked” or “failed”. The page shows a spinner, then the list or an error.
Reducers must be pure, so requests go in **middleware**. Redux Toolkit includes the thunk middleware.
```js A thunk with loading and error states
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export const loadOrders = createAsyncThunk('orders/load', async (city, { rejectWithValue }) => {
  const res = await fetch('/api/orders?city=' + encodeURIComponent(city));
  return res.ok ? res.json() : rejectWithValue('Server said ' + res.status);
});

export const ordersSlice = createSlice({
  name: 'orders',
  initialState: { list: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: builder => builder
    .addCase(loadOrders.pending, state => { state.status = 'loading'; state.error = null; })
    .addCase(loadOrders.fulfilled, (state, { payload }) => { state.status = 'ready'; state.list = payload; })
    .addCase(loadOrders.rejected, (state, { payload, error }) => {
      state.status = 'failed';
      state.error = payload ?? error.message;
    }),
});
```
For data that comes from a server, **RTK Query** goes further: it writes the hooks, caches results, shares identical requests and refetches after a change.
@lab redux
@qa
?* What are the three principles of Redux?
One store for the app's shared state, state is read-only and changed only by dispatching actions, and reducers are pure functions.
?* What is a reducer and why must it be pure?
A function `(state, action) => newState`. Being pure makes it predictable, easy to test, and lets DevTools replay actions.
?* Why Redux Toolkit instead of plain Redux?
Less code and safer defaults: slices create actions for you, Immer handles copying, thunks and DevTools are set up, and it warns in development when you change state outside a reducer.
?* What does createSlice do?
From a name, initial state and reducer functions it creates the reducer, the action creators and their types.
?* What is middleware? What is a thunk?
Middleware sits between dispatch and the reducer: logging, requests, crash reports. A thunk is a function you dispatch instead of an object; it receives `dispatch` and `getState` and can do async work.
?* Redux vs Context: when do you use each?
Context passes a value down; it doesn't manage state, and every reader renders when the value changes. It suits theme, language and user. Redux suits large shared state that changes often, with selectors, DevTools and middleware. For server data, use RTK Query or TanStack Query.
?* What are selectors? Why createSelector?
Functions that read or calculate from state. `createSelector` remembers results for inputs it has already seen (before version 5, only the last one), so it avoids repeated work and returns the same reference, which prevents extra renders.
? How does Immer let you write state.items.push()?
It gives the reducer a draft that records your changes, then builds a new state with only those parts copied. The old state isn't touched.
? When would you not use Redux?
Small apps, form state, or data that one page uses. Start with `useState`, lift it up, then add a store when sharing gets hard.
? How do you keep Redux state after a page refresh?
Save the parts you need to `localStorage` (by hand or with redux-persist) and load them as preloaded state. Don't store passwords or tokens there.
