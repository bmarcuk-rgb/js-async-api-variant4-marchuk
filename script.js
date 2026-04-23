const UI = {
    grid: document.getElementById('cryptoGrid'),
    loader: document.getElementById('loader'),
    errorPanel: document.getElementById('errorPanel'),
    errorMsg: document.getElementById('errorMsg'),
    btnRefresh: document.getElementById('btnRefresh'),
    lastUpdated: document.getElementById('lastUpdated'),

    setLoading(isLoading) {
        if (isLoading) {
            this.loader.classList.remove('hidden');
            this.grid.classList.add('hidden');
            this.errorPanel.classList.add('hidden');
            this.btnRefresh.disabled = true;
        } else {
            this.loader.classList.add('hidden');
            this.btnRefresh.disabled = false;
        }
    },

    showError(message) {
        this.errorMsg.innerText = message;
        this.errorPanel.classList.remove('hidden');
        this.grid.classList.add('hidden');
    },

    renderData(coins) {
        this.grid.innerHTML = coins.map(coin => {
            const isUp = coin.price_change_percentage_24h >= 0;
            const changeClass = isUp ? 'change-up' : 'change-down';
            const changeSign = isUp ? '+' : '';
            
            // Форматування ціни
            const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(coin.current_price);
            const change = coin.price_change_percentage_24h.toFixed(2);

            return `
                <div class="crypto-card">
                    <img src="${coin.image}" alt="${coin.name}" class="coin-icon">
                    <div class="coin-info">
                        <p class="coin-name">${coin.name}</p>
                        <span class="coin-symbol">${coin.symbol}</span>
                    </div>
                    <div class="coin-price-box">
                        <p class="coin-price">${price}</p>
                        <span class="coin-change ${changeClass}">${changeSign}${change}%</span>
                    </div>
                </div>
            `;
        }).join('');
        
        this.grid.classList.remove('hidden');
        const now = new Date();
        this.lastUpdated.innerText = `Оновлено: ${now.toLocaleTimeString('uk-UA')}`;
    }
};

// ==========================================
// 🚀 ASYNC/AWAIT ФЕТЧИНГ ДАНИХ
// ==========================================

async function fetchCryptoMarket() {
    UI.setLoading(true);

    try {
        // CoinGecko API: Топ-12 монет у доларах
        const response = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=12&page=1&sparkline=false');

        // Перевірка HTTP статусів
        if (!response.ok) {
            if (response.status === 429) throw new Error('Забагато запитів до API (Rate Limit). Зачекайте хвилину.');
            throw new Error(`Помилка сервера: ${response.status}`);
        }

        // Парсинг JSON
        const data = await response.json();
        
        // Валідація даних
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error('Отримано порожні дані від сервера.');
        }

        // Рендер
        UI.renderData(data);

    } catch (error) {
        // Обробка мережевих або логічних помилок
        UI.showError(error.message === 'Failed to fetch' 
            ? 'Немає підключення до інтернету або API заблоковано.' 
            : error.message);
    } finally {
        UI.setLoading(false);
    }
}

// ==========================================
// ⚙️ ІНІЦІАЛІЗАЦІЯ ТА ПОДІЇ
// ==========================================

// Перше завантаження
fetchCryptoMarket();

// Ручне оновлення
UI.btnRefresh.addEventListener('click', fetchCryptoMarket);
document.getElementById('btnRetry').addEventListener('click', fetchCryptoMarket);

// Автоматичне оновлення кожні 30 секунд (Вимога завдання)
setInterval(() => {
    // Оновлюємо тихо, без показу лоадера на весь екран
    fetchCryptoMarketSilent();
}, 30000);

// Тиха версія фетчу для інтервалу
async function fetchCryptoMarketSilent() {
    try {
        UI.btnRefresh.disabled = true;
        UI.lastUpdated.innerText = 'Оновлюється...';
        const response = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=12&page=1&sparkline=false');
        if (response.ok) {
            const data = await response.json();
            UI.renderData(data);
        }
    } catch (e) {
        console.error('Silent update failed:', e);
    } finally {
        UI.btnRefresh.disabled = false;
    }
}