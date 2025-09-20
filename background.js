// background.js - Chrome插件后台服务脚本
class ShituBackground {
    constructor() {
        this.init();
    }

    init() {
        console.log('[师途助手] 后台服务已启动');
        
        // 监听插件安装事件
        chrome.runtime.onInstalled.addListener((details) => {
            this.onInstalled(details);
        });

        // 监听消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
        });

        // 监听标签页更新
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            this.onTabUpdated(tabId, changeInfo, tab);
        });

        // 监听标签页激活
        chrome.tabs.onActivated.addListener((activeInfo) => {
            this.onTabActivated(activeInfo);
        });
    }

    onInstalled(details) {
        if (details.reason === 'install') {
            // 首次安装
            console.log('[师途助手] 首次安装，初始化设置');
            this.setDefaultSettings();
            
            // 显示欢迎页面
            chrome.tabs.create({
                url: chrome.runtime.getURL('welcome.html')
            });
        } else if (details.reason === 'update') {
            // 更新
            console.log('[师途助手] 插件已更新到版本', chrome.runtime.getManifest().version);
        }
    }

    async setDefaultSettings() {
        const defaultSettings = {
            shituSettings: {
                autoSave: true,
                soundAlert: true,
                smartWait: true,
                debugMode: false,
                autoStart: false,
                loopCount: -1, // -1表示无限循环
                taskDelay: 1000, // 任务间延迟(毫秒)
                retryCount: 3 // 重试次数
            },
            currentSaveSlot: 1,
            statistics: {
                totalRuns: 0,
                successfulRuns: 0,
                totalUptime: 0,
                lastRunTime: null
            }
        };

        try {
            await chrome.storage.local.set(defaultSettings);
            console.log('[师途助手] 默认设置已保存');
        } catch (error) {
            console.error('[师途助手] 保存默认设置失败:', error);
        }
    }

    handleMessage(message, sender, sendResponse) {
        switch (message.type) {
            case 'GET_SETTINGS':
                this.getSettings(sendResponse);
                return true; // 异步响应

            case 'SAVE_SETTINGS':
                this.saveSettings(message.settings, sendResponse);
                return true;

            case 'GET_STATISTICS':
                this.getStatistics(sendResponse);
                return true;

            case 'UPDATE_STATISTICS':
                this.updateStatistics(message.stats, sendResponse);
                return true;

            case 'LOG_MESSAGE':
                this.handleLog(message, sender);
                break;

            case 'NOTIFICATION':
                this.showNotification(message);
                break;

            case 'BADGE_UPDATE':
                this.updateBadge(message.text, message.color);
                break;

            case 'SCRIPT_STATUS':
                this.handleScriptStatus(message, sender);
                break;

            case 'TASK_UPDATE':
                this.handleTaskUpdate(message, sender);
                break;

            case 'GAME_STATUS':
                this.handleGameStatus(message, sender);
                break;

            default:
                console.log('[师途助手] 未处理的消息类型:', message.type);
        }
    }

    handleScriptStatus(message, sender) {
        console.log(`[师途助手] 脚本状态更新: ${message.status}`);
        if (message.status === '运行中') {
            this.updateBadge('▶', '#4CAF50');
        } else if (message.status === '已停止') {
            this.updateBadge('⏹', '#FF5722');
        }
    }

    handleTaskUpdate(message, sender) {
        console.log(`[师途助手] 任务状态更新: ${message.taskName} - ${message.status}`);
        // 可以在这里添加任务完成通知
        if (message.status === 'completed') {
            this.showNotification({
                title: '师途助手',
                message: `${message.taskName}任务已完成`,
                type: 'basic',
                iconUrl: 'icon48.png'
            });
        }
    }

    handleGameStatus(message, sender) {
        console.log(`[师途助手] 游戏状态更新: ${message.status}`);
        if (message.status === '已连接') {
            this.updateBadge('●', '#4CAF50');
        } else {
            this.updateBadge('○', '#FFC107');
        }
    }

    async getSettings(sendResponse) {
        try {
            const result = await chrome.storage.local.get(['shituSettings', 'currentSaveSlot']);
            sendResponse({ success: true, settings: result });
        } catch (error) {
            console.error('[师途助手] 获取设置失败:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async saveSettings(settings, sendResponse) {
        try {
            await chrome.storage.local.set(settings);
            console.log('[师途助手] 设置已保存:', settings);
            sendResponse({ success: true });
        } catch (error) {
            console.error('[师途助手] 保存设置失败:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async getStatistics(sendResponse) {
        try {
            const result = await chrome.storage.local.get(['statistics']);
            sendResponse({ success: true, statistics: result.statistics || {} });
        } catch (error) {
            console.error('[师途助手] 获取统计失败:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async updateStatistics(stats, sendResponse) {
        try {
            const result = await chrome.storage.local.get(['statistics']);
            const currentStats = result.statistics || {};
            
            const updatedStats = {
                ...currentStats,
                ...stats,
                lastUpdateTime: Date.now()
            };
            
            await chrome.storage.local.set({ statistics: updatedStats });
            console.log('[师途助手] 统计数据已更新:', updatedStats);
            
            if (sendResponse) {
                sendResponse({ success: true, statistics: updatedStats });
            }
        } catch (error) {
            console.error('[师途助手] 更新统计失败:', error);
            if (sendResponse) {
                sendResponse({ success: false, error: error.message });
            }
        }
    }

    handleLog(message, sender) {
        const timestamp = new Date().toISOString();
        const tabId = sender.tab ? sender.tab.id : 'unknown';
        
        console.log(`[师途助手] [${timestamp}] [Tab:${tabId}] [${message.level.toUpperCase()}] ${message.message}`);
        
        // 如果是错误日志，可以发送通知
        if (message.level === 'error') {
            this.showNotification({
                title: '师途助手 - 错误',
                message: message.message,
                type: 'basic',
                iconUrl: 'icon48.png'
            });
        }
    }

    showNotification(options) {
        const notificationOptions = {
            type: options.type || 'basic',
            iconUrl: options.iconUrl || 'icon48.png',
            title: options.title || '师途助手',
            message: options.message || ''
        };

        chrome.notifications.create('', notificationOptions, (notificationId) => {
            if (chrome.runtime.lastError) {
                console.error('[师途助手] 创建通知失败:', chrome.runtime.lastError);
            } else {
                console.log('[师途助手] 通知已显示:', notificationId);
                
                // 5秒后清除通知
                setTimeout(() => {
                    chrome.notifications.clear(notificationId);
                }, 5000);
            }
        });
    }

    updateBadge(text, color = '#4CAF50') {
        chrome.action.setBadgeText({ text: text });
        chrome.action.setBadgeBackgroundColor({ color: color });
    }

    onTabUpdated(tabId, changeInfo, tab) {
        // 当标签页加载完成且是师途游戏页面时
        if (changeInfo.status === 'complete' && 
            tab.url && 
            tab.url.includes('avg.163.com/game/detail/32351')) {
            
            console.log('[师途助手] 检测到师途游戏页面:', tab.url);
            
            // 更新徽章
            this.updateBadge('●', '#2196F3');
            
            // 可以在这里注入额外的脚本或发送消息
            chrome.tabs.sendMessage(tabId, {
                type: 'PAGE_READY'
            }, (response) => {
                if (chrome.runtime.lastError) {
                    // 忽略错误，可能是页面还没准备好
                    console.log('[师途助手] 页面尚未准备好接收消息');
                } else {
                    console.log('[师途助手] 游戏页面已准备就绪');
                }
            });
        }
    }

    onTabActivated(activeInfo) {
        // 检查激活的标签页是否是师途游戏
        chrome.tabs.get(activeInfo.tabId, (tab) => {
            if (chrome.runtime.lastError) return;
            
            if (tab.url && tab.url.includes('avg.163.com/game/detail/32351')) {
                this.updateBadge('●', '#4CAF50');
            } else {
                this.updateBadge('');
            }
        });
    }

    // 定期清理存储数据
    async cleanupStorage() {
        try {
            const result = await chrome.storage.local.get(null);
            const keys = Object.keys(result);
            
            console.log('[师途助手] 当前存储数据键数量:', keys.length);
            
            // 如果存储的键太多，清理一些旧数据
            if (keys.length > 100) {
                const oldKeys = keys.filter(key => key.startsWith('temp_') || key.startsWith('log_'));
                if (oldKeys.length > 0) {
                    await chrome.storage.local.remove(oldKeys);
                    console.log('[师途助手] 已清理', oldKeys.length, '个旧数据');
                }
            }
        } catch (error) {
            console.error('[师途助手] 清理存储失败:', error);
        }
    }

    // 启动定期任务
    startPeriodicTasks() {
        // 每30分钟清理一次存储
        setInterval(() => {
            this.cleanupStorage();
        }, 30 * 60 * 1000);
    }
}

// 初始化后台服务
const shituBackground = new ShituBackground();
shituBackground.startPeriodicTasks();