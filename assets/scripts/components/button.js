/**
 * Button 組件 - 可重複使用的按鈕系統
 * 統一管理所有按鈕的樣式和行為
 */
class ButtonComponent {
    constructor() {
        this.defaultConfig = {
            text: '按鈕',
            type: 'primary', // primary, success, danger, secondary
            size: 'normal', // small, normal, large
            disabled: false,
            loading: false,
            icon: null,
            onClick: () => {}
        };
    }

    /**
     * 建立按鈕元素
     * @param {Object} config - 按鈕配置
     * @returns {HTMLButtonElement}
     */
    create(config = {}) {
        const options = { ...this.defaultConfig, ...config };
        
        // 建立按鈕元素
        const button = document.createElement('button');
        
        // 設定基本屬性
        button.className = this.getButtonClasses(options);
        button.disabled = options.disabled || options.loading;
        button.setAttribute('data-button-type', options.type);
        
        // 設定按鈕內容
        this.setButtonContent(button, options);
        
        // 綁定點擊事件
        this.attachClickHandler(button, options);
        
        return button;
    }

    /**
     * 快速建立常用按鈕
     */
    createAddTransactionButton(customConfig = {}) {
        return this.create({
            text: '新增交易',
            type: 'primary',
            icon: '+',
            onClick: () => {
                // 一般的新增交易，打開空白表單
                if (window.openModal) {
                    window.openModal('add-transaction');
                }
            },
            ...customConfig
        });
    }

    createUpdateTransactionButton(symbol, name, customConfig = {}) {
        return this.create({
            text: '更新交易',
            type: 'success',
            icon: '↻',
            onClick: () => {
                // 特定股票的更新交易，預填股票資訊
                if (window.openStockTransactionModal) {
                    window.openStockTransactionModal(symbol, name);
                }
            },
            ...customConfig
        });
    }

    createRemoveButton(onRemove, customConfig = {}) {
        return this.create({
            text: '移除',
            type: 'danger',
            icon: '×',
            onClick: onRemove,
            ...customConfig
        });
    }

    createExportButton(customConfig = {}) {
        return this.create({
            text: '匯出資料',
            type: 'success',
            icon: '↓',
            onClick: () => exportData(),
            ...customConfig
        });
    }

    createClearDataButton(customConfig = {}) {
        return this.create({
            text: '清除所有資料 (臨時)',
            type: 'danger',
            icon: '🗑',
            onClick: () => {
                const confirmMessage = '⚠️ 警告：這是臨時測試功能！\n\n' +
                                      '確定要清除所有資料嗎？\n' +
                                      '包括：持股記錄、交易記錄、關注清單\n\n' +
                                      '此操作無法復原！';
                                      
                if (confirm(confirmMessage)) {
                    try {
                        // 使用 DataService 清除所有資料
                        window.DataService.clearAllData();
                        
                        // 重新載入所有頁面 - 觸發全域函數
                        if (window.loadDashboard) window.loadDashboard();
                        if (window.loadPortfolio) window.loadPortfolio();
                        if (window.loadWatchlist) window.loadWatchlist();
                        if (window.loadTransactions) window.loadTransactions();
                        
                        alert('✅ 所有資料已清除！\n\n' +
                              '注意：這是臨時測試功能，\n' +
                              '正式版本將不包含此按鈕。');
                              
                    } catch (error) {
                        console.error('清除資料失敗:', error);
                        alert('清除失敗：' + error.message);
                    }
                }
            },
            ...customConfig
        });
    }

    createCancelButton(customConfig = {}) {
        return this.create({
            text: '取消',
            type: 'secondary',
            onClick: () => {
                if (customConfig.modal) {
                    closeModal(customConfig.modal);
                }
            },
            ...customConfig
        });
    }

    createSubmitButton(customConfig = {}) {
        return this.create({
            text: '確認',
            type: 'success',
            ...customConfig
        });
    }

    /**
     * 取得按鈕的 CSS 類別
     * @param {Object} options - 按鈕選項
     * @returns {string}
     */
    getButtonClasses(options) {
        let classes = ['btn'];
        
        // 添加類型樣式
        switch (options.type) {
            case 'success':
                classes.push('btn-success');
                break;
            case 'danger':
                classes.push('btn-danger');
                break;
            case 'secondary':
                classes.push('btn-secondary');
                break;
            default:
                // primary 使用預設樣式
                break;
        }
        
        // 添加尺寸樣式
        if (options.size === 'small') {
            classes.push('btn-small');
        } else if (options.size === 'large') {
            classes.push('btn-large');
        }
        
        // 添加狀態樣式
        if (options.disabled) {
            classes.push('btn-disabled');
        }
        
        if (options.loading) {
            classes.push('btn-loading');
        }
        
        return classes.join(' ');
    }

    /**
     * 設定按鈕內容（文字和圖示）
     * @param {HTMLButtonElement} button - 按鈕元素
     * @param {Object} options - 按鈕選項
     */
    setButtonContent(button, options) {
        let content = '';
        
        // 加入圖示
        if (options.icon && !options.loading) {
            content += `<span class="btn-icon">${options.icon}</span>`;
        }
        
        // 加入載入動畫
        if (options.loading) {
            content += `<span class="btn-loading-spinner">⟳</span>`;
        }
        
        // 加入文字
        content += `<span class="btn-text">${options.text}</span>`;
        
        button.innerHTML = content;
    }

    /**
     * 綁定點擊事件處理器
     * @param {HTMLButtonElement} button - 按鈕元素
     * @param {Object} options - 按鈕選項
     */
    attachClickHandler(button, options) {
        button.addEventListener('click', (event) => {
            // 防止重複點擊
            if (button.disabled || options.loading) {
                event.preventDefault();
                return;
            }
            
            try {
                // 執行點擊回調
                options.onClick(event, button);
            } catch (error) {
                console.error('按鈕點擊處理發生錯誤:', error);
            }
        });
    }

    /**
     * 更新按鈕狀態
     * @param {HTMLButtonElement} button - 按鈕元素
     * @param {Object} updates - 要更新的屬性
     */
    updateButton(button, updates) {
        if (updates.disabled !== undefined) {
            button.disabled = updates.disabled;
        }
        
        if (updates.text !== undefined) {
            const textSpan = button.querySelector('.btn-text');
            if (textSpan) {
                textSpan.textContent = updates.text;
            }
        }
        
        if (updates.loading !== undefined) {
            if (updates.loading) {
                button.classList.add('btn-loading');
                button.disabled = true;
                
                // 更新內容顯示載入動畫
                const iconSpan = button.querySelector('.btn-icon');
                if (iconSpan) {
                    iconSpan.innerHTML = '⟳';
                    iconSpan.className = 'btn-loading-spinner';
                }
            } else {
                button.classList.remove('btn-loading');
                button.disabled = false;
            }
        }
    }

    /**
     * 批量建立按鈕群組
     * @param {Array} buttonConfigs - 按鈕配置陣列
     * @returns {DocumentFragment}
     */
    createButtonGroup(buttonConfigs) {
        const fragment = document.createDocumentFragment();
        const container = document.createElement('div');
        container.className = 'button-group';
        
        buttonConfigs.forEach(config => {
            const button = this.create(config);
            container.appendChild(button);
        });
        
        fragment.appendChild(container);
        return fragment;
    }

    /**
     * 替換現有按鈕
     * @param {HTMLElement} oldButton - 舊按鈕
     * @param {Object} config - 新按鈕配置
     */
    replaceButton(oldButton, config) {
        const newButton = this.create(config);
        oldButton.parentNode.replaceChild(newButton, oldButton);
        return newButton;
    }
}

// 建立全域實例
window.ButtonComponent = new ButtonComponent();

// 建立便利函數供全域使用
window.createButton = (config) => window.ButtonComponent.create(config);
window.createAddTransactionButton = (config) => window.ButtonComponent.createAddTransactionButton(config);
window.createUpdateTransactionButton = (symbol, name, config) => window.ButtonComponent.createUpdateTransactionButton(symbol, name, config);
window.createRemoveButton = (onRemove, config) => window.ButtonComponent.createRemoveButton(onRemove, config);
window.createExportButton = (config) => window.ButtonComponent.createExportButton(config);
window.createClearDataButton = (config) => window.ButtonComponent.createClearDataButton(config);

// CSS 樣式（如果需要額外的按鈕樣式）
if (!document.getElementById('button-component-styles')) {
    const styles = document.createElement('style');
    styles.id = 'button-component-styles';
    styles.textContent = `
        .btn-secondary {
            background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
            box-shadow: 0 4px 15px rgba(107, 114, 128, 0.2);
        }
        
        .btn-secondary:hover {
            background: linear-gradient(135deg, #4b5563 0%, #374151 100%);
            box-shadow: 0 8px 25px rgba(107, 114, 128, 0.3);
        }
        
        .btn-small {
            padding: 8px 16px;
            font-size: 12px;
        }
        
        .btn-large {
            padding: 16px 32px;
            font-size: 16px;
        }
        
        .btn-disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        
        .btn-loading {
            cursor: wait;
        }
        
        .btn-icon {
            margin-right: 8px;
            display: inline-block;
        }
        
        .btn-loading-spinner {
            margin-right: 8px;
            display: inline-block;
            animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        
        .btn-text {
            display: inline-block;
        }
    `;
    document.head.appendChild(styles);
}