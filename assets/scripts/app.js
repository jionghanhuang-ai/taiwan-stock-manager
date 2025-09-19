/**
 * 台股投資管理系統 - 主要應用程式邏輯
 * 版本：v2.1-modular
 * 最後更新：2024年12月
 */

// 全域變數
let selectedStock = null;
let dataService = null;

// 初始化系統
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log('開始初始化台股投資管理系統...');
        
        // 初始化服務
        dataService = window.DataService;
        
        // 註冊事件監聽器
        dataService.addEventListener('portfolio', loadPortfolio);
        dataService.addEventListener('watchlist', loadWatchlist);
        dataService.addEventListener('transactions', loadTransactions);
        dataService.addEventListener('dashboard', updateDashboard);
        
        // 初始化頁面
        updateTime();
        setInterval(updateTime, 1000);
        
        // 載入資料
        loadDashboard();
        loadPortfolio();
        loadWatchlist();
        loadTransactions();
        setupChecklist();
        
        // 初始化按鈕組件
        initializeButtons();
        
        // 設定事件監聽器
        setupEventListeners();
        
        console.log('系統初始化完成');
    } catch (error) {
        console.error('系統初始化失敗:', error);
        alert('系統載入失敗，請重新整理頁面');
    }
});

function setupEventListeners() {
    const watchlistForm = document.getElementById('watchlist-form');
    if (watchlistForm) {
        watchlistForm.addEventListener('submit', handleWatchlistSubmit);
    }

    // 初始化股票選擇器
    initializeStockSelector();

    window.onclick = function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    };
}

// 新增股票選擇器初始化函數
function initializeStockSelector() {
    // 為新增交易表單添加股票選擇器
    const transactionForm = document.getElementById('transaction-form');
    if (transactionForm) {
        const symbolInput = transactionForm.querySelector('input[name="symbol"]');
        const nameInput = transactionForm.querySelector('input[name="name"]');
        const priceInput = transactionForm.querySelector('input[name="price"]');
        
        if (symbolInput && nameInput && window.StockSelector) {
            window.StockSelector.create(symbolInput, nameInput, priceInput);
        }
    }
}

function initializeButtons() {
    console.log('初始化按鈕組件...');
    
    // 儀表板按鈕
    const dashboardButtons = document.getElementById('dashboard-buttons');
    dashboardButtons.innerHTML = '';
    dashboardButtons.appendChild(createAddTransactionButton());
    dashboardButtons.appendChild(createButton({
        text: '測試新增',
        type: 'primary',
        onClick: testAddTransaction
    }));
    dashboardButtons.appendChild(createButton({
        text: '更新股價',
        type: 'primary',
        icon: '↻',
        onClick: () => openModal('update-price')
    }));
    dashboardButtons.appendChild(createButton({
        text: '管理關注清單',
        type: 'success',
        onClick: () => showTab('watchlist')
    }));
    dashboardButtons.appendChild(createExportButton());
    dashboardButtons.appendChild(createClearDataButton());

    // 持股管理按鈕
    const portfolioHeaderButton = document.getElementById('portfolio-header-button');
    portfolioHeaderButton.innerHTML = '';
    portfolioHeaderButton.appendChild(createAddTransactionButton());

    // 關注清單按鈕
    const watchlistHeaderButton = document.getElementById('watchlist-header-button');
    watchlistHeaderButton.innerHTML = '';
    watchlistHeaderButton.appendChild(createButton({
        text: '新增關注股票',
        type: 'primary',
        icon: '+',
        onClick: () => openModal('add-watchlist')
    }));

    // 資料更新按鈕
    const updatePriceButton = document.getElementById('update-price-button');
    updatePriceButton.innerHTML = '';
    updatePriceButton.appendChild(createButton({
        text: '更新價格',
        type: 'success',
        onClick: updateStockPrice
    }));

    // 紀律管控按鈕
    const proceedButton = document.getElementById('proceed-button');
    proceedButton.innerHTML = '';
    const proceedBtn = createButton({
        text: '通過檢查，執行交易',
        type: 'success',
        disabled: true,
        onClick: proceedTrade
    });
    proceedBtn.id = 'proceed-btn';
    proceedButton.appendChild(proceedBtn);

    // 股票詳情面板按鈕
    const panelActions = document.getElementById('panel-actions');
    panelActions.innerHTML = '';
    panelActions.appendChild(createButton({
        text: '新增交易',
        type: 'primary',
        onClick: addTransactionForStock
    }));
    panelActions.appendChild(createButton({
        text: '儲存',
        type: 'success',
        onClick: saveStockDetails
    }));
    panelActions.appendChild(createButton({
        text: '關閉',
        type: 'danger',
        onClick: closeStockDetail
    }));

    setupFormButtons();
}

function setupFormButtons() {
    // 交易表單按鈕
    const transactionFormButtons = document.getElementById('transaction-form-buttons');
    transactionFormButtons.innerHTML = '';
    transactionFormButtons.appendChild(createButton({
        text: '取消',
        type: 'danger',
        onClick: () => closeModal('add-transaction-modal')
    }));
    transactionFormButtons.appendChild(createButton({
        text: '新增交易',
        type: 'success',
        onClick: handleTransactionSubmit
    }));

    // 關注清單表單按鈕
    const watchlistFormButtons = document.getElementById('watchlist-form-buttons');
    watchlistFormButtons.innerHTML = '';
    watchlistFormButtons.appendChild(createButton({
        text: '取消',
        type: 'danger',
        onClick: () => closeModal('add-watchlist-modal')
    }));
    watchlistFormButtons.appendChild(createButton({
        text: '新增關注',
        type: 'success',
        onClick: (e) => {
            e.preventDefault();
            document.getElementById('watchlist-form').dispatchEvent(new Event('submit'));
        }
    }));

    // 快速更新按鈕
    const quickUpdateButtons = document.getElementById('quick-update-buttons');
    quickUpdateButtons.innerHTML = '';
    quickUpdateButtons.appendChild(createButton({
        text: '取消',
        type: 'danger',
        onClick: () => closeModal('update-price-modal')
    }));
    quickUpdateButtons.appendChild(createButton({
        text: '更新價格',
        type: 'success',
        onClick: quickUpdatePrice
    }));
}

function handleTransactionSubmit() {
    try {
        const form = document.getElementById('transaction-form');
        const formData = new FormData(form);
        
        const transaction = {
            date: formData.get('date'),
            symbol: formData.get('symbol'),
            name: formData.get('name'),
            type: formData.get('type'),
            price: parseFloat(formData.get('price')),
            shares: parseInt(formData.get('shares')),
            fee: parseFloat(formData.get('fee')) || 0,
            total: parseFloat(formData.get('price')) * parseInt(formData.get('shares'))
        };
        
        dataService.addTransaction(transaction);
        closeModal('add-transaction-modal');
        form.reset();
        alert('交易記錄新增成功！');
        
    } catch (error) {
        console.error('新增交易失敗:', error);
        alert('新增交易失敗：' + error.message);
    }
}

function testAddTransaction() {
    try {
        const testTransaction = {
            date: new Date().toISOString().split('T')[0],
            symbol: '2330',
            name: '台積電',
            type: 'buy',
            price: 580,
            shares: 1000,
            fee: 290,
            total: 580000
        };
        
        dataService.addTransaction(testTransaction);
        alert('測試交易已新增！');
        
    } catch (error) {
        console.error('測試新增失敗:', error);
        alert('測試新增失敗：' + error.message);
    }
}

function updateTime() {
    const now = new Date();
    const element = document.getElementById('current-time');
    if (element) {
        element.textContent = now.toLocaleString('zh-TW');
    }
}

function loadDashboard() {
    try {
        const stats = dataService.calculateDashboardStats();
        updateDashboard(stats);
    } catch (error) {
        console.error('載入儀表板失敗:', error);
    }
}

function updateDashboard(stats) {
    const elements = {
        'total-assets': stats.totalAssets.toLocaleString(),
        'daily-change': (stats.dailyChange >= 0 ? '+' : '') + stats.dailyChange.toLocaleString(),
        'total-return': (stats.totalReturn >= 0 ? '+' : '') + stats.totalReturn.toFixed(2) + '%',
        'stock-count': stats.stockCount
    };

    Object.entries(elements).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
            
            if (id === 'daily-change' || id === 'total-return') {
                const isPositive = id === 'daily-change' ? stats.dailyChange >= 0 : stats.totalReturn >= 0;
                element.className = `stat-value ${isPositive ? 'positive' : 'negative'}`;
            }
        }
    });
}

function loadPortfolio() {
    try {
        const portfolio = dataService.getPortfolio();
        const tbody = document.getElementById('portfolio-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (portfolio.length === 0) {
            const row = tbody.insertRow();
            row.innerHTML = '<td colspan="8" style="text-align: center; color: #64748b; padding: 2rem;">尚無持股資料</td>';
            return;
        }
        
        portfolio.forEach(stock => {
            const gain = (stock.currentPrice - stock.avgPrice) * stock.shares;
            const returnPercent = ((stock.currentPrice - stock.avgPrice) / stock.avgPrice * 100).toFixed(2);
            const gainClass = gain >= 0 ? 'positive' : 'negative';
            
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${stock.symbol}</td>
                <td>${stock.name}</td>
                <td>${stock.shares.toLocaleString()}</td>
                <td>${stock.avgPrice.toFixed(2)}</td>
                <td>${stock.currentPrice.toFixed(2)}</td>
                <td class="${gainClass}">${gain.toLocaleString()}</td>
                <td class="${gainClass}">${returnPercent}%</td>
                <td></td>
            `;
            
            const actionCell = row.cells[7];
            const buttonContainer = document.createElement('div');
            buttonContainer.style.display = 'flex';
            buttonContainer.style.gap = '0.5rem';
            
            buttonContainer.appendChild(createUpdateTransactionButton(stock.symbol, stock.name, { size: 'small' }));
            buttonContainer.appendChild(createRemoveButton(() => removeStock(stock.symbol), { size: 'small' }));
            
            actionCell.appendChild(buttonContainer);
        });
    } catch (error) {
        console.error('載入持股資料失敗:', error);
    }
}

function loadWatchlist() {
    try {
        const watchlist = dataService.getWatchlist();
        const tbody = document.getElementById('watchlist-body');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (watchlist.length === 0) {
            const row = tbody.insertRow();
            row.innerHTML = '<td colspan="7" style="text-align: center; color: #64748b; padding: 2rem;">尚無關注股票</td>';
            return;
        }
        
        watchlist.forEach(stock => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${stock.symbol}</td>
                <td>${stock.name}</td>
                <td>${stock.currentPrice.toFixed(2)}</td>
                <td class="positive">+2.1%</td>
                <td>多頭排列</td>
                <td>${stock.notes || ''}</td>
                <td></td>
            `;
            
            const actionCell = row.cells[6];
            const buttonContainer = document.createElement('div');
            buttonContainer.style.display = 'flex';
            buttonContainer.style.gap = '0.5rem';
            
            buttonContainer.appendChild(createUpdateTransactionButton(stock.symbol, stock.name, { size: 'small', text: '新增交易' }));
            buttonContainer.appendChild(createRemoveButton(() => removeFromWatchlist(stock.symbol), { size: 'small' }));
            
            actionCell.appendChild(buttonContainer);
        });
    } catch (error) {
        console.error('載入關注清單失敗:', error);
    }
}

function loadTransactions() {
    try {
        const transactions = dataService.getTransactions();
        const tbody = document.getElementById('transaction-history');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (transactions.length === 0) {
            const row = tbody.insertRow();
            row.innerHTML = '<td colspan="6" style="text-align: center; color: #64748b; padding: 2rem;">尚無交易記錄</td>';
            return;
        }
        
        const recentTransactions = transactions.slice(-10).reverse();
        
        recentTransactions.forEach(tx => {
            const typeClass = tx.type === 'buy' ? 'positive' : 'negative';
            const typeText = tx.type === 'buy' ? '買入' : '賣出';
            
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${tx.date}</td>
                <td>${tx.symbol} ${tx.name}</td>
                <td class="${typeClass}">${typeText}</td>
                <td>${tx.price.toFixed(2)}</td>
                <td>${tx.shares.toLocaleString()}</td>
                <td>${tx.total.toLocaleString()}</td>
            `;
        });
    } catch (error) {
        console.error('載入交易記錄失敗:', error);
    }
}

function setupChecklist() {
    const checkboxes = document.querySelectorAll('#checklist input[type="checkbox"]');
    const proceedBtn = document.getElementById('proceed-btn');
    
    if (checkboxes && proceedBtn) {
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const allChecked = Array.from(checkboxes).every(cb => cb.checked);
                proceedBtn.disabled = !allChecked;
                window.ButtonComponent.updateButton(proceedBtn, { disabled: !allChecked });
            });
        });
    }
}

function showTab(tabName) {
    document.querySelectorAll('.tab-page').forEach(page => {
        page.classList.remove('active');
    });
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    const selectedPage = document.getElementById(tabName);
    if (selectedPage) {
        selectedPage.classList.add('active');
    }
    
    if (event && event.target) {
        event.target.classList.add('active');
    }
}

// 修改 openModal 函數，整合股票選擇器重置邏輯
function openModal(modalName) {
    const modalId = modalName + '-modal';
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        
        if (modalName === 'add-transaction') {
            const dateInput = modal.querySelector('input[name="date"]');
            if (dateInput) {
                dateInput.value = new Date().toISOString().split('T')[0];
            }
            
            const symbolInput = modal.querySelector('input[name="symbol"]');
            const nameInput = modal.querySelector('input[name="name"]');
            
            if (symbolInput && nameInput && window.StockSelector) {
                // 重置股票選擇器的輸入框狀態
                window.StockSelector.resetInputState(symbolInput, nameInput);
                symbolInput.value = '';
                nameInput.value = '';
            }
        }
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
            
            if (modalId === 'add-transaction-modal') {
                const symbolInput = form.querySelector('input[name="symbol"]');
                const nameInput = form.querySelector('input[name="name"]');
                
                if (symbolInput && nameInput && window.StockSelector) {
                    window.StockSelector.resetInputState(symbolInput, nameInput);
                }
            }
        }
    }
}

// 修改 openStockTransactionModal 函數，確保與選擇器相容
function openStockTransactionModal(symbol, name) {
    openModal('add-transaction');
    
    const modal = document.getElementById('add-transaction-modal');
    const symbolInput = modal.querySelector('input[name="symbol"]');
    const nameInput = modal.querySelector('input[name="name"]');
    const priceInput = modal.querySelector('input[name="price"]');
    
    if (symbolInput && nameInput) {
        symbolInput.value = symbol;
        nameInput.value = name;
        
        // 設定為唯讀狀態
        symbolInput.setAttribute('readonly', true);
        nameInput.setAttribute('readonly', true);
        symbolInput.style.backgroundColor = '#f3f4f6';
        nameInput.style.backgroundColor = '#f3f4f6';
        
        // 如果有價格資訊，嘗試從 DataService 獲取並填入
        if (priceInput && window.DataService) {
            try {
                const stockInfo = window.DataService.getStockInfo(symbol);
                if (stockInfo && stockInfo.currentPrice > 0) {
                    priceInput.value = stockInfo.currentPrice.toFixed(2);
                }
            } catch (error) {
                console.log('無法獲取股票價格資訊:', error);
            }
        }
    }
}

function handleWatchlistSubmit(e) {
    e.preventDefault();
    
    try {
        const formData = new FormData(e.target);
        const watchStock = {
            symbol: formData.get('symbol'),
            name: formData.get('name'),
            currentPrice: 0,
            notes: formData.get('notes')
        };
        
        dataService.addToWatchlist(watchStock);
        closeModal('add-watchlist-modal');
        e.target.reset();
        alert('關注股票新增成功！');
        
    } catch (error) {
        console.error('新增關注股票失敗:', error);
        alert('新增失敗：' + error.message);
    }
}

function updateStockPrice() {
    try {
        const symbol = document.getElementById('update-symbol').value;
        const price = parseFloat(document.getElementById('update-price').value);
        
        if (!symbol || !price) {
            alert('請填寫股票代碼和價格');
            return;
        }
        
        dataService.updateStockPrice(symbol, price);
        
        document.getElementById('update-symbol').value = '';
        document.getElementById('update-price').value = '';
        document.getElementById('update-volume').value = '';
        
        alert(`${symbol} 股價更新成功！`);
        
    } catch (error) {
        console.error('更新股價失敗:', error);
        alert('更新失敗：' + error.message);
    }
}

function quickUpdatePrice() {
    try {
        const symbol = document.getElementById('quick-symbol').value;
        const price = parseFloat(document.getElementById('quick-price').value);
        
        if (!price) {
            alert('請輸入價格');
            return;
        }
        
        dataService.updateStockPrice(symbol, price);
        closeModal('update-price-modal');
        alert(`${symbol} 股價更新成功！`);
        
    } catch (error) {
        console.error('快速更新失敗:', error);
        alert('更新失敗：' + error.message);
    }
}

function removeStock(symbol) {
    if (confirm('確定要移除這檔持股嗎？')) {
        try {
            dataService.removeFromPortfolio(symbol);
            alert('持股已移除');
        } catch (error) {
            console.error('移除持股失敗:', error);
            alert('移除失敗：' + error.message);
        }
    }
}

function removeFromWatchlist(symbol) {
    if (confirm('確定要移除這檔關注股票嗎？')) {
        try {
            dataService.removeFromWatchlist(symbol);
            alert('已從關注清單移除');
        } catch (error) {
            console.error('移除關注股票失敗:', error);
            alert('移除失敗：' + error.message);
        }
    }
}

function proceedTrade() {
    alert('交易檢查已完成，可以執行交易');
    openModal('add-transaction');
}

function exportData() {
    try {
        dataService.exportData();
    } catch (error) {
        console.error('匯出資料失敗:', error);
        alert('匯出失敗：' + error.message);
    }
}

function clearAllDataTemporary() {
    const confirmMessage = '⚠️ 警告：這是臨時測試功能！\n\n' +
                          '確定要清除所有資料嗎？\n' +
                          '包括：持股記錄、交易記錄、關注清單\n\n' +
                          '此操作無法復原！';
                          
    if (confirm(confirmMessage)) {
        try {
            dataService.clearAllData();
            
            loadDashboard();
            loadPortfolio();
            loadWatchlist();
            loadTransactions();
            
            alert('✅ 所有資料已清除！\n\n' +
                  '注意：這是臨時測試功能，\n' +
                  '正式版本將不包含此按鈕。');
                  
        } catch (error) {
            console.error('清除資料失敗:', error);
            alert('清除失敗：' + error.message);
        }
    }
}

function addTransactionForStock() {
    alert('此功能將在後續版本實作');
}

function saveStockDetails() {
    alert('此功能將在後續版本實作');
}

function closeStockDetail() {
    const panel = document.getElementById('stock-detail-panel');
    if (panel) {
        panel.style.display = 'none';
    }
}

// 設為全域函數
window.handleTransactionSubmit = handleTransactionSubmit;
window.testAddTransaction = testAddTransaction;
window.loadDashboard = loadDashboard;
window.loadPortfolio = loadPortfolio;
window.loadWatchlist = loadWatchlist;
window.loadTransactions = loadTransactions;
window.showTab = showTab;
window.openModal = openModal;
window.closeModal = closeModal;
window.openStockTransactionModal = openStockTransactionModal;
window.updateStockPrice = updateStockPrice;
window.quickUpdatePrice = quickUpdatePrice;
window.removeStock = removeStock;
window.removeFromWatchlist = removeFromWatchlist;
window.proceedTrade = proceedTrade;
window.exportData = exportData;
window.clearAllDataTemporary = clearAllDataTemporary;
window.addTransactionForStock = addTransactionForStock;
window.saveStockDetails = saveStockDetails;
window.closeStockDetail = closeStockDetail;