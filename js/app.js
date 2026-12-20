// Golden Crust Bakery - app.js
// Runs on every page. Each feature first checks that its elements exist.

const ITEMS_URL = "data/items.json";
const ORDERS_KEY = "gcOrders";
const THEME_KEY = "gcTheme";

let allItems = [];

/* ---------- Small helpers ---------- */

const $ = (selector) => document.querySelector(selector);

const formatPrice = (amount) => `Rs ${amount.toLocaleString("en-PK")}`;

// localStorage can throw in private windows, so every use is wrapped.
const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // Storage not available: the site still works without saving.
  }
};

/* ---------- Dark mode (Week 13: localStorage) ---------- */

const setupTheme = () => {
  const button = $("#theme-toggle");
  if (!button) return;

  const apply = (isDark) => {
    document.body.classList.toggle("dark", isDark);
    button.textContent = isDark ? "Light" : "Dark";
    button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  };

  apply(readStorage(THEME_KEY) === "dark");

  button.addEventListener("click", () => {
    const isDark = !document.body.classList.contains("dark");
    apply(isDark);
    writeStorage(THEME_KEY, isDark ? "dark" : "light");
  });
};

/* ---------- Mobile menu ---------- */

const setupMenu = () => {
  const button = $("#menu-toggle");
  const nav = $("#site-nav");
  if (!button || !nav) return;

  button.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
};

/* ---------- BOM features: year, clock, back to top ---------- */

const setupFooterAndScroll = () => {
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  const clock = $("#clock");
  if (clock) {
    const tick = () => {
      clock.textContent = `Local time: ${new Date().toLocaleTimeString()}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  const topButton = $("#back-to-top");
  if (topButton) {
    window.addEventListener("scroll", () => {
      topButton.hidden = window.scrollY < 300;
    });
    topButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
};

/* ---------- Loading data with fetch (Week 12) ---------- */

const loadItems = async () => {
  const response = await fetch(ITEMS_URL);
  if (!response.ok) {
    throw new Error(`Could not load menu (status ${response.status})`);
  }
  return response.json();
};

/* ---------- Building cards with the DOM (Week 11) ---------- */

const createCard = (item) => {
  const card = document.createElement("article");
  card.className = "card";

  const img = document.createElement("img");
  img.src = item.image;
  img.alt = `${item.name}, a ${item.category.toLowerCase()} item from Golden Crust Bakery`;
  img.width = 400;
  img.height = 300;
  img.loading = "lazy";

  const body = document.createElement("div");
  body.className = "card-body";

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = item.category;

  const title = document.createElement("h3");
  title.textContent = item.name;

  const description = document.createElement("p");
  description.textContent = item.description;

  const price = document.createElement("p");
  price.className = "price";
  price.textContent = `${formatPrice(item.price)} (${item.unit})`;

  const order = document.createElement("a");
  order.className = "btn";
  order.href = `contact.html?item=${item.id}`;
  order.textContent = "Order";
  order.setAttribute("aria-label", `Order ${item.name}`);

  body.append(badge, title, description, price, order);
  card.append(img, body);
  return card;
};

const renderCards = (container, items) => {
  container.replaceChildren(...items.map(createCard));
};

/* ---------- Home page: featured items ---------- */

const setupFeatured = (items) => {
  const container = $("#featured-cards");
  if (!container) return;
  const featuredIds = [1, 3, 5];
  renderCards(container, items.filter((item) => featuredIds.includes(item.id)));
};

/* ---------- Menu page: search and category filter ---------- */

const setupGallery = (items) => {
  const container = $("#cards");
  const filters = $("#filters");
  const search = $("#search");
  const count = $("#result-count");
  if (!container || !filters || !search) return;

  let activeCategory = "All";

  const categories = ["All", ...new Set(items.map((item) => item.category))];
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-btn";
    button.textContent = category;
    button.dataset.category = category;
    filters.append(button);
  });

  const update = () => {
    const text = search.value.trim().toLowerCase();
    const shown = items
      .filter((item) => activeCategory === "All" || item.category === activeCategory)
      .filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(text));

    renderCards(container, shown);
    count.textContent = shown.length === 0
      ? "No items match your search."
      : `Showing ${shown.length} of ${items.length} items`;

    filters.querySelectorAll(".filter-btn").forEach((button) => {
      button.classList.toggle("active", button.dataset.category === activeCategory);
    });
  };

  filters.addEventListener("click", (event) => {
    const button = event.target.closest(".filter-btn");
    if (!button) return;
    activeCategory = button.dataset.category;
    update();
  });

  search.addEventListener("input", update);
  update();
};

/* ---------- Order form ---------- */

const setupOrderForm = (items) => {
  const form = $("#order-form");
  if (!form) return;

  const itemSelect = $("#item");
  const quantity = $("#quantity");
  const total = $("#total");
  const message = $("#form-message");

  items.forEach((item) => {
    const option = document.createElement("option");
    option.value = String(item.id);
    option.textContent = `${item.name} - ${formatPrice(item.price)} (${item.unit})`;
    itemSelect.append(option);
  });

  // Preselect the item when the visitor came from "Order" on a card.
  const wanted = new URLSearchParams(window.location.search).get("item");
  if (wanted && items.some((item) => String(item.id) === wanted)) {
    itemSelect.value = wanted;
  }

  // Earliest date is today (local time).
  const now = new Date();
  const pad = (number) => String(number).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  $("#date").min = today;

  const findItem = () => items.find((item) => String(item.id) === itemSelect.value);

  const updateTotal = () => {
    const item = findItem();
    const qty = Number(quantity.value);
    if (item && qty >= 1) {
      const sum = [item].reduce((acc, current) => acc + current.price * qty, 0);
      total.textContent = `Order total: ${formatPrice(sum)}`;
    } else {
      total.textContent = "";
    }
  };

  itemSelect.addEventListener("change", updateTotal);
  quantity.addEventListener("input", updateTotal);
  updateTotal();

  const setError = (field, text) => {
    const target = $(`#${field.id}-error`);
    target.textContent = text;
    field.classList.toggle("invalid", text !== "");
    field.setAttribute("aria-invalid", String(text !== ""));
  };

  const validate = () => {
    const name = $("#name");
    const email = $("#email");
    const phone = $("#phone");
    const method = $("#method");
    const date = $("#date");
    let valid = true;

    const check = (field, text) => {
      setError(field, text);
      if (text !== "") valid = false;
    };

    check(name, name.value.trim().length < 3 ? "Please enter your full name (at least 3 letters)." : "");

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    check(email, !emailPattern.test(email.value.trim()) ? "Please enter a valid email, like name@example.com." : "");

    const digits = phone.value.replace(/[\s-]/g, "");
    check(phone, !/^\+?\d{10,13}$/.test(digits) ? "Please enter a phone number with 10 to 13 digits." : "");

    check(itemSelect, itemSelect.value === "" ? "Please choose a bakery item." : "");

    const qty = Number(quantity.value);
    check(quantity, !Number.isInteger(qty) || qty < 1 || qty > 50 ? "Quantity must be a whole number from 1 to 50." : "");

    check(method, method.value === "" ? "Please choose pickup or delivery." : "");

    let dateText = "";
    if (date.value === "") {
      dateText = "Please choose the date you need the order.";
    } else if (date.value < today) {
      dateText = "The date cannot be in the past.";
    }
    check(date, dateText);

    return valid;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.className = "form-message";

    if (!validate()) {
      message.textContent = "Please fix the errors above and try again.";
      message.classList.add("fail");
      return;
    }

    const item = findItem();
    const qty = Number(quantity.value);
    const order = {
      number: `GC-${Math.floor(10000 + Math.random() * 90000)}`,
      name: $("#name").value.trim(),
      item: item.name,
      quantity: qty,
      total: item.price * qty,
      method: $("#method").value,
      date: $("#date").value,
    };

    saveOrder(order);
    renderOrders();
    message.textContent = `Thank you, ${order.name}! Your order ${order.number} is booked. We will confirm it soon.`;
    message.classList.add("success");
    form.reset();
    $("#quantity").value = "1";
    updateTotal();
  });
};

/* ---------- Recent orders (saved in localStorage) ---------- */

const getOrders = () => {
  try {
    const saved = JSON.parse(readStorage(ORDERS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
};

const saveOrder = (order) => {
  const orders = [order, ...getOrders()].slice(0, 5);
  writeStorage(ORDERS_KEY, JSON.stringify(orders));
};

const renderOrders = () => {
  const list = $("#recent-orders");
  if (!list) return;

  const orders = getOrders();
  if (orders.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No orders yet.";
    list.replaceChildren(empty);
    return;
  }

  const rows = orders.map((order) => {
    const row = document.createElement("li");
    row.textContent = `${order.number}: ${order.quantity} x ${order.item} for ${order.date} (${order.method}), ${formatPrice(order.total)}`;
    return row;
  });
  list.replaceChildren(...rows);
};

const setupClearOrders = () => {
  const button = $("#clear-orders");
  if (!button) return;
  button.addEventListener("click", () => {
    writeStorage(ORDERS_KEY, "[]");
    renderOrders();
  });
};

/* ---------- Start ---------- */

const init = async () => {
  setupTheme();
  setupMenu();
  setupFooterAndScroll();
  renderOrders();
  setupClearOrders();

  const needsData = $("#featured-cards") || $("#cards") || $("#order-form");
  if (!needsData) return;

  try {
    allItems = await loadItems();
    setupFeatured(allItems);
    setupGallery(allItems);
    setupOrderForm(allItems);
  } catch (error) {
    console.warn(error);
    const text = "Sorry, the menu could not be loaded. Please refresh the page or try again later.";
    ["#featured-error", "#cards-error", "#form-message"].forEach((selector) => {
      const target = $(selector);
      if (target) target.textContent = text;
    });
  }
};

document.addEventListener("DOMContentLoaded", init);
