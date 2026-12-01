// Shared front-end helpers: session, cart (localStorage) and header.
const Session = {
  get token() { return localStorage.getItem('token'); },
  get username() { return localStorage.getItem('username'); },
  save(token, username) { localStorage.setItem('token', token); localStorage.setItem('username', username); },
  clear() { localStorage.clear(); },
  require() {
    if (!this.token) {
      location.replace('/index.html');
      throw new Error('Not logged in: redirecting to login');
    }
  },
};

const Cart = {
  items() { return JSON.parse(localStorage.getItem('cart') || '[]'); },
  save(items) { localStorage.setItem('cart', JSON.stringify(items)); renderBadge(); },
  has(id) { return this.items().some((i) => i.id === id); },
  add(product) { if (!this.has(product.id)) this.save([...this.items(), product]); },
  remove(id) { this.save(this.items().filter((i) => i.id !== id)); },
  clear() { this.save([]); },
  total() { return this.items().reduce((sum, i) => sum + i.price, 0); },
};

const money = (n) => `$${n.toFixed(2)}`;

function renderBadge() {
  const badge = document.querySelector('[data-test="cart-badge"]');
  if (!badge) return;
  const count = Cart.items().length;
  badge.textContent = count;
  badge.hidden = count === 0;
}

function renderHeader() {
  const header = document.querySelector('header');
  header.innerHTML = `
    <h1><a href="/inventory.html" style="text-decoration:none">QA Lab Shop</a></h1>
    <nav aria-label="Main">
      <span data-test="current-user">${Session.username || ''}</span>
      <a href="/cart.html" data-test="cart-link">Cart<span class="badge" data-test="cart-badge" hidden>0</span></a>
      <button class="link" data-test="logout">Log out</button>
    </nav>`;
  header.querySelector('[data-test="logout"]').addEventListener('click', () => {
    Session.clear();
    location.href = '/index.html';
  });
  renderBadge();
}
