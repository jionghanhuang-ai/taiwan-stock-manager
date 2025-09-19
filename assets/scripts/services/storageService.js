/**
 * 儲存服務 - 負責資料的持久化儲存
 * 解決重新整理頁面後資料消失的問題
 */
class StorageService {
    constructor() {
        this.STORAGE_KEY = 'taiwan_stock_data';
    }

    /**
     * 儲存資料到 localStorage
     * @param {Object} data - 要儲存的資料
     */
    saveData(data) {
        try {
            const jsonData = JSON.stringify(data);
            localStorage.setItem(this.STORAGE_KEY, jsonData);
            console.log('資料已儲存到 localStorage');
            return true;
        } catch (error) {
            console.error('儲存資料失敗:', error);
            return false;
        }
    }

    /**
     * 從 localStorage 載入資料
     * @returns {Object} 載入的資料，如果沒有則返回預設結構
     */
    loadData() {
        try {
            const jsonData = localStorage.getItem(this.STORAGE_KEY);
            
            if (jsonData) {
                const data = JSON.parse(jsonData);
                console.log('從 localStorage 載入資料成功');
                return data;
            } else {
                console.log('localStorage 中沒有資料，使用預設結構');
                return this.getDefaultData();
            }
        } catch (error) {
            console.error('載入資料失敗:', error);
            return this.getDefaultData();
        }
    }

    /**
     * 清除所有儲存的資料
     */
    clearData() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
            console.log('localStorage 資料已清除');
            return true;
        } catch (error) {
            console.error('清除資料失敗:', error);
            return false;
        }
    }

    /**
     * 檢查是否有儲存的資料
     * @returns {boolean}
     */
    hasStoredData() {
        return localStorage.getItem(this.STORAGE_KEY) !== null;
    }

    /**
     * 取得預設的資料結構
     * @returns {Object}
     */
    getDefaultData() {
        return {
            portfolio: [],
            watchlist: [],
            transactions: [],
            settings: {
                currency: 'TWD',
                language: 'zh-TW',
                lastUpdate: new Date().toISOString()
            }
        };
    }

    /**
     * 匯出資料為 JSON 檔案
     * @param {Object} data - 要匯出的資料
     */
    exportToJSON(data) {
        try {
            const jsonData = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `股票資料_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            URL.revokeObjectURL(url);
            return true;
        } catch (error) {
            console.error('匯出資料失敗:', error);
            return false;
        }
    }
}

// 建立全域實例
window.StorageService = new StorageService();