const API_URL = "https://api.coingecko.com/api/v3/coins/markets";
const DEFAULT_COINS = ["bitcoin", "ethereum", "dogecoin"];
const REFRESH_INTERVAL = 30000; // 30 seconds
let currentPage = 1;

const tableBody = document.getElementById("tableBody");
const errorDiv = document.getElementById("error");

// === Get user-tracked coins from localStorage ===
function getTrackedCoins() {
  const coins = JSON.parse(localStorage.getItem("trackedCoins"));
  return coins && coins.length ? coins : [...DEFAULT_COINS];
}

// === Save user-tracked coins ===
function setTrackedCoins(coins) {
  localStorage.setItem("trackedCoins", JSON.stringify(coins));
}

// === Add a new coin ===
function addCoin() {
  const input = document.getElementById("coinInput");
  const newCoin = input.value.trim().toLowerCase();
  if (!newCoin) return;

  const coins = getTrackedCoins();
  if (!coins.includes(newCoin)) {
    coins.push(newCoin);
    setTrackedCoins(coins);
    refreshPrices(); // refresh to fetch new coin
  }

  input.value = "";
}

// === Format timestamp ===
function formatTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleTimeString();
}

// === Render table rows ===
function renderPrices(data) {
  for (const coin of data) {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${coin.name} (${coin.symbol.toUpperCase()})</td>
      <td>$${coin.current_price.toLocaleString()}</td>
      <td style="color:${coin.price_change_percentage_24h >= 0 ? 'green' : 'red'}">
        ${coin.price_change_percentage_24h.toFixed(2)}%
      </td>
      <td>${formatTime(coin.last_updated)}</td>
    `;

    tableBody.appendChild(row);
  }
}

// === Fetch prices with Promises (auto refresh) ===
function autoFetchPrices() {
  fetchPrices(currentPage)
    .then(data => {
      if (currentPage === 1) tableBody.innerHTML = "";
      renderPrices(data);
      errorDiv.textContent = "";
    })
    .catch(err => {
      errorDiv.textContent = "Failed to fetch data: " + err.message;
    });
}

// === Manual refresh with async/await ===
async function refreshPrices() {
  try {
    const data = await fetchPrices(1);
    currentPage = 1;
    tableBody.innerHTML = "";
    renderPrices(data);
    errorDiv.textContent = "";
  } catch (err) {
    errorDiv.textContent = "Failed to refresh prices: " + err.message;
  }
}

// === Fetch function ===
function fetchPrices(page = 1) {
  const coins = getTrackedCoins();
  const url = `${API_URL}?vs_currency=usd&ids=${coins.join(",")}&order=market_cap_desc&page=${page}&per_page=10`;

  return fetch(url)
    .then(res => {
      if (!res.ok) throw new Error("API request failed");
      return res.json();
    });
}

// === Infinite Scroll ===
window.addEventListener("scroll", () => {
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 100) {
    currentPage++;
    fetchPrices(currentPage)
      .then(renderPrices)
      .catch(err => console.error("Scroll fetch failed:", err.message));
  }
});

// === Start auto-refresh ===
setInterval(autoFetchPrices, REFRESH_INTERVAL);

// === Load initial data ===
window.onload = () => {
  refreshPrices();
};
