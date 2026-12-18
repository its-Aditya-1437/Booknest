const state = {
  books: [],
  wishlist: [],
  myBooks: [],
  user: null,
  token: localStorage.getItem("libra_token") || ""
};

const API = "/api";
const icons = ["📕", "📗", "📘", "📙", "📔", "📚"];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message, type = "normal") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.className = "toast"; }, 2800);
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const response = await fetch(`${API}${path}`, { ...options, headers });
  let body = {};
  try { body = await response.json(); } catch (_) {}

  if (!response.ok) {
    if (response.status === 401 && state.token) {
      logout(false);
      showToast(body.message || "Your session has expired. Please log in again.");
    }
    throw new Error(body.message || `Request failed (${response.status})`);
  }
  return body;
}

function openAuth(mode = "login") {
  document.getElementById("authModal").classList.remove("hidden");
  switchAuth(mode);
}

function switchAuth(mode) {
  const login = mode === "login";
  document.getElementById("loginTab").classList.toggle("active", login);
  document.getElementById("registerTab").classList.toggle("active", !login);
  document.getElementById("loginForm").classList.toggle("hidden", !login);
  document.getElementById("registerForm").classList.toggle("hidden", login);
}

function closeModal(id) { document.getElementById(id).classList.add("hidden"); }
function closeModalOnBackdrop(event, id) { if (event.target.id === id) closeModal(id); }

async function register(event) {
  event.preventDefault();
  const name = document.getElementById("registerName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("registerConfirmPassword").value;

  if (password !== confirmPassword) return showToast("Passwords do not match");

  try {
    await api("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, confirmPassword })
    });
    document.getElementById("registerForm").reset();
    showToast("Account created. You can now log in.");
    switchAuth("login");
    document.getElementById("loginEmail").value = email;
  } catch (error) { showToast(error.message); }
}

async function login(event) {
  event.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  try {
    const result = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    state.token = result.data.token;
    localStorage.setItem("libra_token", state.token);
    state.user = result.data.user;
    closeModal("authModal");
    document.getElementById("loginForm").reset();
    updateAuthUI();
    await refreshPrivateData();
    showToast(`Welcome back, ${state.user.name.split(" ")[0]}!`);
  } catch (error) { showToast(error.message); }
}

function logout(notify = true) {
  state.token = "";
  state.user = null;
  state.wishlist = [];
  state.myBooks = [];
  localStorage.removeItem("libra_token");
  updateAuthUI();
  renderDashboard();
  if (notify) showToast("You have been logged out.");
}

function updateAuthUI() {
  const authButton = document.getElementById("authButton");
  const logoutButton = document.getElementById("logoutButton");
  const wishlistButton = document.getElementById("navWishlist");

  if (state.user) {
    authButton.textContent = state.user.name.split(" ")[0];
    authButton.onclick = () => openPanel("profile");
    logoutButton.classList.remove("hidden");
    wishlistButton.textContent = `♡ Wishlist (${state.wishlist.length})`;
  } else {
    authButton.textContent = "Login";
    authButton.onclick = () => openAuth("login");
    logoutButton.classList.add("hidden");
    wishlistButton.textContent = "♡ Wishlist";
  }
}

async function loadBooks(query = "") {
  try {
    const endpoint = query ? `/books?search=${encodeURIComponent(query)}` : "/books";
    const result = await api(endpoint);
    state.books = result.data || [];
    renderBooks(state.books);
    document.getElementById("apiStatus").textContent = "● Backend connected";
    document.getElementById("searchMessage").textContent = query
      ? `${state.books.length} result(s) found for “${query}”.`
      : "Showing books from your live MongoDB catalogue.";
  } catch (error) {
    document.getElementById("apiStatus").textContent = "● Backend unavailable";
    document.getElementById("searchMessage").textContent = error.message;
    renderBooks([]);
  }
}

function renderBooks(books) {
  const grid = document.getElementById("bookGrid");
  const empty = document.getElementById("emptyBooks");
  empty.classList.toggle("hidden", books.length > 0);

  grid.innerHTML = books.map((book, index) => {
    const author = book.author?.name || "Unknown author";
    const available = Number(book.availableCopies || 0) > 0;
    const wishlisted = state.wishlist.some(item => item.book?._id === book._id || item.book === book._id);
    const cover = book.coverImage
      ? `<img src="${escapeHtml(book.coverImage)}" alt="${escapeHtml(book.title)} cover" style="width:100%;height:100%;object-fit:cover">`
      : icons[index % icons.length];

    return `<article class="book-card">
      <div class="cover">${cover}</div>
      <div class="book-info">
        <h3>${escapeHtml(book.title)}</h3>
        <p>${escapeHtml(author)}</p>
        <div class="book-meta"><span class="${available ? "available" : "unavailable"}">${available ? `${book.availableCopies} available` : "Currently unavailable"}</span><span>${escapeHtml(book.isbn || "No ISBN")}</span></div>
        <div class="card-actions">
          <button class="small-btn" onclick="toggleWishlist('${book._id}')">${wishlisted ? "♥ Saved" : "♡ Save"}</button>
          ${available ? `<button class="small-btn primary" onclick="borrowBook('${book._id}')">Borrow</button>` : ""}
        </div>
      </div>
    </article>`;
  }).join("");
}

function searchBooks() {
  const query = document.getElementById("searchInput").value.trim();
  loadBooks(query);
  document.getElementById("books").scrollIntoView({ behavior: "smooth" });
}

function searchCategory(category) {
  document.getElementById("searchInput").value = category;
  loadBooks(category);
  document.getElementById("books").scrollIntoView({ behavior: "smooth" });
}

async function borrowBook(bookId) {
  if (!state.user) {
    openAuth("login");
    showToast("Please log in before borrowing a book.");
    return;
  }

  try {
    await api(`/borrowings/${bookId}`, { method: "POST", body: JSON.stringify({}) });
    showToast("Book borrowed for 14 days.");
    await Promise.all([loadBooks(document.getElementById("searchInput").value.trim()), refreshPrivateData()]);
  } catch (error) { showToast(error.message); }
}

async function toggleWishlist(bookId) {
  if (!state.user) {
    openAuth("login");
    showToast("Please log in to use your wishlist.");
    return;
  }

  const saved = state.wishlist.some(item => item.book?._id === bookId || item.book === bookId);
  try {
    await api(`/users/wishlist/${bookId}`, { method: saved ? "DELETE" : "POST" });
    showToast(saved ? "Removed from wishlist." : "Added to wishlist.");
    await loadWishlist();
    renderBooks(state.books);
    updateAuthUI();
  } catch (error) { showToast(error.message); }
}

async function loadWishlist() {
  if (!state.token) return;
  try {
    const result = await api("/users/wishlist");
    state.wishlist = result.data || [];
  } catch (error) { console.warn(error.message); }
}

async function loadMyBooks() {
  if (!state.token) return;
  try {
    const result = await api("/users/my-books");
    state.myBooks = result.data || [];
  } catch (error) { console.warn(error.message); }
}

async function loadProfile() {
  if (!state.token) return;
  try {
    const result = await api("/users/profile");
    state.user = result.data;
  } catch (error) { console.warn(error.message); }
}

async function refreshPrivateData() {
  if (!state.token) return;
  await Promise.all([loadProfile(), loadWishlist(), loadMyBooks()]);
  updateAuthUI();
  renderDashboard();
}

function renderDashboard() {
  const target = document.getElementById("dashboardContent");
  if (!state.user) {
    target.innerHTML = `<div class="dashboard-card welcome-card"><div class="avatar">G</div><div><p class="eyebrow">WELCOME</p><h3>Guest reader</h3><p>Log in to see your profile, borrowed books and wishlist.</p></div><button class="primary-btn" onclick="openAuth('login')">Login to dashboard</button></div>`;
    return;
  }

  const overdue = state.myBooks.filter(item => item.status === "overdue").length;
  target.innerHTML = `<div class="dashboard-card welcome-card"><div class="avatar">${escapeHtml(state.user.name.charAt(0).toUpperCase())}</div><div><p class="eyebrow">YOUR DASHBOARD</p><h3>${escapeHtml(state.user.name)}</h3><p>${escapeHtml(state.user.email)}</p></div><button class="primary-btn" onclick="openPanel('profile')">My Profile</button></div>
    <div class="dashboard-card"><p class="eyebrow">READING</p><h3>My Books</h3><div class="stats"><div class="stat"><b>${state.myBooks.length}</b><span>Total records</span></div><div class="stat"><b>${state.myBooks.filter(x => x.status === "borrowed").length}</b><span>Borrowed</span></div><div class="stat"><b>${overdue}</b><span>Overdue</span></div></div><button class="primary-btn" style="margin-top:18px" onclick="openPanel('books')">View My Books</button></div>
    <div class="dashboard-card"><p class="eyebrow">SAVED</p><h3>Wishlist</h3><div class="stats"><div class="stat"><b>${state.wishlist.length}</b><span>Saved books</span></div><div class="stat"><b>${state.books.length}</b><span>Catalogue loaded</span></div><div class="stat"><b>24/7</b><span>Access</span></div></div><button class="primary-btn" style="margin-top:18px" onclick="openPanel('wishlist')">View Wishlist</button></div>`;
}

function openPanel(type) {
  if (!state.user) {
    openAuth("login");
    showToast("Please log in to access your account.");
    return;
  }

  const panel = document.getElementById("panelContent");
  if (type === "profile") renderProfilePanel(panel);
  if (type === "books") renderBooksPanel(panel);
  if (type === "wishlist") renderWishlistPanel(panel);
  document.getElementById("panelModal").classList.remove("hidden");
}

function renderProfilePanel(panel) {
  panel.innerHTML = `<p class="eyebrow">ACCOUNT</p><h2 class="panel-title">My Profile</h2>
    <form class="profile-form" onsubmit="saveProfile(event)">
      <label>Full name<input id="profileName" value="${escapeHtml(state.user.name)}" required></label>
      <label>Email<input id="profileEmail" type="email" value="${escapeHtml(state.user.email)}" required></label>
      <div class="wide"><button class="primary-btn" type="submit">Save profile</button></div>
    </form>
    <div class="panel-section"><h4>Change password</h4><form class="profile-form" onsubmit="changePassword(event)">
      <label>Current password<input id="currentPassword" type="password" required></label>
      <label>New password<input id="newPassword" type="password" minlength="6" required></label>
      <label>Confirm new password<input id="confirmNewPassword" type="password" minlength="6" required></label>
      <div class="wide"><button class="ghost-btn" type="submit">Update password</button></div>
    </form></div>`;
}

async function saveProfile(event) {
  event.preventDefault();
  try {
    const result = await api("/users/profile", { method: "PUT", body: JSON.stringify({
      name: document.getElementById("profileName").value.trim(),
      email: document.getElementById("profileEmail").value.trim()
    }) });
    state.user = result.data;
    updateAuthUI(); renderDashboard(); closeModal("panelModal"); showToast("Profile updated successfully.");
  } catch (error) { showToast(error.message); }
}

async function changePassword(event) {
  event.preventDefault();
  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmNewPassword").value;
  if (newPassword !== confirmPassword) return showToast("New passwords do not match.");

  try {
    await api("/users/profile", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
    closeModal("panelModal"); showToast("Password changed successfully. Your current login remains active.");
  } catch (error) { showToast(error.message); }
}

function renderBooksPanel(panel) {
  panel.innerHTML = `<p class="eyebrow">BORROWING HISTORY</p><h2 class="panel-title">My Books</h2>` +
    (state.myBooks.length ? `<div class="list">${state.myBooks.map(item => `<div class="list-item"><div><strong>${escapeHtml(item.book?.title || "Unknown book")}</strong><br><small>Due: ${formatDate(item.dueDate)} • Borrowed: ${formatDate(item.borrowDate)}</small></div><span class="pill ${item.status === "overdue" ? "overdue" : ""}">${escapeHtml(item.status)}</span></div>`).join("")}</div>` : `<div class="panel-empty">You have not borrowed any books yet.</div>`);
}

function renderWishlistPanel(panel) {
  panel.innerHTML = `<p class="eyebrow">SAVED FOR LATER</p><h2 class="panel-title">My Wishlist</h2>` +
    (state.wishlist.length ? `<div class="list">${state.wishlist.map(item => `<div class="list-item"><div><strong>${escapeHtml(item.book?.title || "Unknown book")}</strong><br><small>${escapeHtml(item.book?.author?.name || "Unknown author")}</small></div><button class="small-btn" onclick="toggleWishlist('${item.book?._id}')">Remove</button></div>`).join("")}</div>` : `<div class="panel-empty">Your wishlist is empty. Save books from the catalogue.</div>`);
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

document.getElementById("searchInput").addEventListener("keydown", event => {
  if (event.key === "Enter") searchBooks();
});

async function boot() {
  updateAuthUI();
  await loadBooks();
  if (state.token) {
    await refreshPrivateData();
  }
  renderDashboard();
}

boot();
