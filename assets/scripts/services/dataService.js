/**
 * 資料服務 - 統一管理所有股票相關資料
 * 解決交易記錄同步和資料一致性問題
 */
class DataService {
    constructor() {
        // 確保 StorageService 已載入
        if (!window.StorageService) {
            throw new Error('StorageService 必須先載入');
        }
        
        this.storageService = window.StorageService;
        this.data = this.storageService.loadData();
        
        // 註冊事件監聽器，用於通知其他組件資料更新
        this.listeners = {
            portfolio: [],
            watchlist: [],
            transactions: [],
            dashboard: []
        };
    }

    // ==================== 事件系統 ====================
    
    /**
     * 註冊事件監聽器
     * @param {string} event - 事件名稱
     * @param {function} callback - 回調函數
     */
    addEventListener(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event].push(callback);
        }
    }

    /**
     * 觸發事件，通知所有監聽器
     * @param {string} event - 事件名稱
     * @param {any} data - 事件資料
     */
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`事件 ${event} 的監聽器執行錯誤:`, error);
                }
            });
        }
    }

    // ==================== 資料存取 ====================

    /**
     * 取得所有資料
     */
    getAllData() {
        return this.data;
    }

    /**
     * 取得持股資料
     */
    getPortfolio() {
        return this.data.portfolio;
    }

    /**
     * 取得關注清單
     */
    getWatchlist() {
        return this.data.watchlist;
    }

    /**
     * 取得交易記錄
     */
    getTransactions() {
        return this.data.transactions;
    }

    /**
     * 儲存資料並觸發更新事件
     */
    saveData() {
        this.data.settings.lastUpdate = new Date().toISOString();
        const success = this.storageService.saveData(this.data);
        
        if (success) {
            // 觸發所有相關事件
            this.emit('portfolio', this.data.portfolio);
            this.emit('watchlist', this.data.watchlist);
            this.emit('transactions', this.data.transactions);
            this.emit('dashboard', this.calculateDashboardStats());
        }
        
        return success;
    }

    // ==================== 交易管理 ====================

    /**
     * 新增交易記錄
     * @param {Object} transaction - 交易資料
     */
    addTransaction(transaction) {
        // 驗證交易資料
        if (!this.validateTransaction(transaction)) {
            throw new Error('交易資料格式錯誤');
        }

        // 新增交易記錄
        this.data.transactions.push({
            ...transaction,
            id: this.generateId(),
            createdAt: new Date().toISOString()
        });

        // 更新持股
        this.updatePortfolioFromTransaction(transaction);

        // 儲存並觸發事件
        this.saveData();

        return true;
    }

    /**
     * 驗證交易資料
     * @param {Object} transaction - 交易資料
     */
    validateTransaction(transaction) {
        const required = ['symbol', 'name', 'type', 'price', 'shares', 'date'];
        
        for (const field of required) {
            if (!transaction[field]) {
                console.error(`缺少必要欄位: ${field}`);
                return false;
            }
        }

        if (!/^\d{4}$/.test(transaction.symbol)) {
            console.error('股票代碼格式錯誤');
            return false;
        }

        if (!['buy', 'sell'].includes(transaction.type)) {
            console.error('交易類型必須是 buy 或 sell');
            return false;
        }

        if (transaction.price <= 0 || transaction.shares <= 0) {
            console.error('價格和數量必須大於 0');
            return false;
        }

        return true;
    }

    /**
     * 根據交易更新持股
     * @param {Object} transaction - 交易資料
     */
    updatePortfolioFromTransaction(transaction) {
        const existing = this.data.portfolio.find(s => s.symbol === transaction.symbol);

        if (transaction.type === 'buy') {
            if (existing) {
                // 更新現有持股
                const totalCost = (existing.avgPrice * existing.shares) + (transaction.price * transaction.shares);
                const totalShares = existing.shares + transaction.shares;
                existing.avgPrice = totalCost / totalShares;
                existing.shares = totalShares;
                existing.name = transaction.name; // 更新名稱以防有變
            } else {
                // 新增持股
                this.data.portfolio.push({
                    symbol: transaction.symbol,
                    name: transaction.name,
                    shares: transaction.shares,
                    avgPrice: transaction.price,
                    currentPrice: transaction.price,
                    lastUpdate: new Date().toISOString()
                });
            }
        } else if (transaction.type === 'sell' && existing) {
            // 賣出股票
            existing.shares -= transaction.shares;
            
            // 如果全部賣出，從持股中移除
            if (existing.shares <= 0) {
                const index = this.data.portfolio.indexOf(existing);
                this.data.portfolio.splice(index, 1);
            }
        }
    }

    // ==================== 持股管理 ====================

    /**
     * 更新股票價格
     * @param {string} symbol - 股票代碼
     * @param {number} price - 新價格
     */
    updateStockPrice(symbol, price) {
        // 更新持股價格
        const portfolioStock = this.data.portfolio.find(s => s.symbol === symbol);
        if (portfolioStock) {
            portfolioStock.currentPrice = price;
            portfolioStock.lastUpdate = new Date().toISOString();
        }

        // 更新關注清單價格
        const watchStock = this.data.watchlist.find(s => s.symbol === symbol);
        if (watchStock) {
            watchStock.currentPrice = price;
            watchStock.lastUpdate = new Date().toISOString();
        }

        this.saveData();
        return true;
    }

    /**
     * 移除持股
     * @param {string} symbol - 股票代碼
     */
    removeFromPortfolio(symbol) {
        const index = this.data.portfolio.findIndex(s => s.symbol === symbol);
        if (index > -1) {
            this.data.portfolio.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    // ==================== 關注清單管理 ====================

    /**
     * 新增關注股票
     * @param {Object} stock - 股票資料
     */
    addToWatchlist(stock) {
        // 檢查是否已存在
        const existing = this.data.watchlist.find(s => s.symbol === stock.symbol);
        if (existing) {
            throw new Error('此股票已在關注清單中');
        }

        this.data.watchlist.push({
            ...stock,
            id: this.generateId(),
            currentPrice: stock.currentPrice || 0,
            createdAt: new Date().toISOString()
        });

        this.saveData();
        return true;
    }

    /**
     * 從關注清單移除
     * @param {string} symbol - 股票代碼
     */
    removeFromWatchlist(symbol) {
        const index = this.data.watchlist.findIndex(s => s.symbol === symbol);
        if (index > -1) {
            this.data.watchlist.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }

    // ==================== 股票選擇器支援 ====================

    /**
     * 取得股票選擇器的選項資料
     * 回傳格式化的選項，包含關注股票和歷史交易股票
     */
    getStockSelectorOptions() {
        const options = {
            watchlist: [],
            historical: [],
            all: []
        };

        // 1. 取得關注清單股票
        this.data.watchlist.forEach(stock => {
            const option = {
                symbol: stock.symbol,
                name: stock.name,
                display: `${stock.symbol} - ${stock.name}`,
                type: 'watchlist',
                currentPrice: stock.currentPrice || 0
            };
            options.watchlist.push(option);
            options.all.push(option);
        });

        // 2. 從交易記錄中提取歷史股票
        const historicalStocks = new Map();
        
        // 按交易時間倒序排列，取得每支股票的最新交易時間
        const sortedTransactions = [...this.data.transactions].sort((a, b) => 
            new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
        );

        sortedTransactions.forEach(tx => {
            const key = tx.symbol;
            
            // 跳過已在關注清單中的股票
            const inWatchlist = this.data.watchlist.some(w => w.symbol === tx.symbol);
            if (inWatchlist) return;
            
            // 如果還沒記錄過這支股票，或者這筆交易更新，則記錄
            if (!historicalStocks.has(key)) {
                historicalStocks.set(key, {
                    symbol: tx.symbol,
                    name: tx.name,
                    display: `${tx.symbol} - ${tx.name}`,
                    type: 'historical',
                    lastTransactionDate: tx.createdAt || tx.date,
                    lastPrice: tx.price
                });
            }
        });

        // 將歷史股票轉為陣列並按最近交易時間排序
        options.historical = Array.from(historicalStocks.values())
            .sort((a, b) => new Date(b.lastTransactionDate) - new Date(a.lastTransactionDate));
        
        // 加入總選項列表
        options.all.push(...options.historical);

        return options;
    }

    /**
     * 根據股票代碼取得股票資訊
     * 優先從關注清單，然後從交易歷史中查找
     */
    getStockInfo(symbol) {
        // 先從關注清單找
        const watchStock = this.data.watchlist.find(s => s.symbol === symbol);
        if (watchStock) {
            return {
                symbol: watchStock.symbol,
                name: watchStock.name,
                currentPrice: watchStock.currentPrice || 0,
                source: 'watchlist'
            };
        }

        // 再從持股找
        const portfolioStock = this.data.portfolio.find(s => s.symbol === symbol);
        if (portfolioStock) {
            return {
                symbol: portfolioStock.symbol,
                name: portfolioStock.name,
                currentPrice: portfolioStock.currentPrice || 0,
                source: 'portfolio'
            };
        }

        // 最後從交易記錄找（取最新的）
        const transactions = this.data.transactions
            .filter(tx => tx.symbol === symbol)
            .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
        
        if (transactions.length > 0) {
            const latestTx = transactions[0];
            return {
                symbol: latestTx.symbol,
                name: latestTx.name,
                currentPrice: latestTx.price,
                source: 'transaction'
            };
        }

        return null;
    }

    // ==================== 統計計算 ====================

    /**
     * 計算儀表板統計資料
     */
    calculateDashboardStats() {
        const portfolio = this.data.portfolio;
        
        if (portfolio.length === 0) {
            return {
                totalAssets: 0,
                dailyChange: 0,
                totalReturn: 0,
                stockCount: 0
            };
        }

        let totalValue = 0;
        let totalCost = 0;

        portfolio.forEach(stock => {
            const currentValue = stock.shares * stock.currentPrice;
            const cost = stock.shares * stock.avgPrice;
            totalValue += currentValue;
            totalCost += cost;
        });

        const totalGain = totalValue - totalCost;
        const totalReturnPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

        return {
            totalAssets: totalValue,
            dailyChange: totalGain,
            totalReturn: totalReturnPercent,
            stockCount: portfolio.length
        };
    }

    // ==================== 工具函數 ====================

    /**
     * 生成唯一 ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * 清除所有資料
     */
    clearAllData() {
        this.data = this.storageService.getDefaultData();
        this.storageService.clearData();
        this.saveData();
    }

    /**
     * 匯出資料
     */
    exportData() {
        return this.storageService.exportToJSON(this.data);
    }
}

// 建立全域實例
window.DataService = new DataService();