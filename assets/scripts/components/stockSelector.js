/**
 * 股票選擇器組件
 * 提供關注股票和歷史交易股票的選擇功能
 */
class StockSelector {
    constructor() {
        this.dataService = window.DataService;
        this.isOpen = false;
        this.dropdown = null;
        this.currentInput = null;
    }

    /**
     * 創建股票選擇器
     * @param {HTMLElement} symbolInput - 股票代碼輸入框
     * @param {HTMLElement} nameInput - 股票名稱輸入框
     * @param {HTMLElement} priceInput - 股票價格輸入框（可選）
     */
    create(symbolInput, nameInput, priceInput = null) {
        // 創建容器包裹輸入框
        const container = document.createElement('div');
        container.className = 'stock-selector-container';
        
        // 將輸入框包裹在容器中
        symbolInput.parentNode.insertBefore(container, symbolInput);
        container.appendChild(symbolInput);
        
        // 創建下拉按鈕
        const dropdownBtn = document.createElement('button');
        dropdownBtn.type = 'button';
        dropdownBtn.className = 'stock-selector-btn';
        dropdownBtn.innerHTML = '▼';
        dropdownBtn.title = '選擇股票';
        
        container.appendChild(dropdownBtn);
        
        // 創建下拉選單
        const dropdown = document.createElement('div');
        dropdown.className = 'stock-selector-dropdown';
        dropdown.style.display = 'none';
        container.appendChild(dropdown);
        
        this.dropdown = dropdown;
        
        // 綁定事件
        dropdownBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleDropdown(symbolInput, nameInput, priceInput);
        });
        
        // 點擊其他地方關閉下拉選單
        document.addEventListener('click', (e) => {
            if (!container.contains(e.target)) {
                this.closeDropdown();
            }
        });
        
        return container;
    }

    /**
     * 切換下拉選單顯示狀態
     */
    toggleDropdown(symbolInput, nameInput, priceInput) {
        if (this.isOpen) {
            this.closeDropdown();
        } else {
            this.openDropdown(symbolInput, nameInput, priceInput);
        }
    }

    /**
     * 開啟下拉選單
     */
    openDropdown(symbolInput, nameInput, priceInput) {
        this.currentInput = { symbolInput, nameInput, priceInput };
        this.isOpen = true;
        this.dropdown.style.display = 'block';
        this.loadStockOptions();
    }

    /**
     * 關閉下拉選單
     */
    closeDropdown() {
        this.isOpen = false;
        if (this.dropdown) {
            this.dropdown.style.display = 'none';
        }
        this.currentInput = null;
    }

    /**
     * 載入股票選項
     */
    loadStockOptions() {
        try {
            const options = this.dataService.getStockSelectorOptions();
            this.renderOptions(options);
        } catch (error) {
            console.error('載入股票選項失敗:', error);
            this.dropdown.innerHTML = '<div class="stock-option error">載入失敗</div>';
        }
    }

    /**
     * 渲染選項
     */
    renderOptions(options) {
        this.dropdown.innerHTML = '';

        // 關注股票區域
        if (options.watchlist.length > 0) {
            const watchlistSection = document.createElement('div');
            watchlistSection.className = 'stock-section';
            
            const watchlistTitle = document.createElement('div');
            watchlistTitle.className = 'stock-section-title';
            watchlistTitle.textContent = '關注中的股票';
            watchlistSection.appendChild(watchlistTitle);

            options.watchlist.forEach(stock => {
                const option = this.createStockOption(stock, 'watchlist');
                watchlistSection.appendChild(option);
            });

            this.dropdown.appendChild(watchlistSection);
        }

        // 歷史交易股票區域
        if (options.historical.length > 0) {
            const historicalSection = document.createElement('div');
            historicalSection.className = 'stock-section';
            
            const historicalTitle = document.createElement('div');
            historicalTitle.className = 'stock-section-title';
            historicalTitle.textContent = '交易過的股票';
            historicalSection.appendChild(historicalTitle);

            options.historical.forEach(stock => {
                const option = this.createStockOption(stock, 'historical');
                historicalSection.appendChild(option);
            });

            this.dropdown.appendChild(historicalSection);
        }

        // 新增其他選項
        const otherSection = document.createElement('div');
        otherSection.className = 'stock-section';
        
        const otherOption = document.createElement('div');
        otherOption.className = 'stock-option other';
        otherOption.innerHTML = '<span class="stock-symbol">+</span><span class="stock-name">新增其他股票</span>';
        otherOption.addEventListener('click', () => this.selectOtherStock());
        
        otherSection.appendChild(otherOption);
        this.dropdown.appendChild(otherSection);

        // 如果沒有任何選項
        if (options.watchlist.length === 0 && options.historical.length === 0) {
            const emptySection = document.createElement('div');
            emptySection.className = 'stock-section';
            emptySection.innerHTML = '<div class="stock-option empty">尚無股票資料</div>';
            this.dropdown.insertBefore(emptySection, otherSection);
        }
    }

    /**
     * 創建股票選項元素
     */
    createStockOption(stock, type) {
        const option = document.createElement('div');
        option.className = `stock-option ${type}`;
        option.innerHTML = `
            <span class="stock-symbol">${stock.symbol}</span>
            <span class="stock-name">${stock.name}</span>
            ${stock.currentPrice > 0 ? `<span class="stock-price">$${stock.currentPrice.toFixed(2)}</span>` : ''}
        `;
        
        option.addEventListener('click', () => this.selectStock(stock));
        return option;
    }

    /**
     * 選擇股票
     */
    selectStock(stock) {
        if (!this.currentInput) return;

        const { symbolInput, nameInput, priceInput } = this.currentInput;
        
        // 填入股票資訊
        symbolInput.value = stock.symbol;
        nameInput.value = stock.name;
        
        // 如果有價格輸入框且股票有價格資料，則填入
        if (priceInput && stock.currentPrice > 0) {
            priceInput.value = stock.currentPrice.toFixed(2);
        }

        // 設為唯讀狀態（表示是從選擇器選擇的）
        symbolInput.setAttribute('readonly', true);
        nameInput.setAttribute('readonly', true);
        symbolInput.style.backgroundColor = '#f3f4f6';
        nameInput.style.backgroundColor = '#f3f4f6';

        // 觸發 change 事件
        symbolInput.dispatchEvent(new Event('change', { bubbles: true }));
        nameInput.dispatchEvent(new Event('change', { bubbles: true }));

        this.closeDropdown();
    }

    /**
     * 選擇新增其他股票
     */
    selectOtherStock() {
        if (!this.currentInput) return;

        const { symbolInput, nameInput, priceInput } = this.currentInput;
        
        // 清空輸入框
        symbolInput.value = '';
        nameInput.value = '';
        if (priceInput) {
            priceInput.value = '';
        }

        // 移除唯讀狀態
        symbolInput.removeAttribute('readonly');
        nameInput.removeAttribute('readonly');
        symbolInput.style.backgroundColor = '';
        nameInput.style.backgroundColor = '';

        // 聚焦到股票代碼輸入框
        symbolInput.focus();

        this.closeDropdown();
    }

    /**
     * 重置輸入框狀態
     */
    resetInputState(symbolInput, nameInput) {
        symbolInput.removeAttribute('readonly');
        nameInput.removeAttribute('readonly');
        symbolInput.style.backgroundColor = '';
        nameInput.style.backgroundColor = '';
    }
}

// 建立全域實例
window.StockSelector = new StockSelector();