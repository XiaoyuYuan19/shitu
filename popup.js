// popup.js - 插件前端逻辑控制
class ShituAssistant {
    constructor() {
        this.isRunning = false;
        this.currentSaveSlot = 1;
        this.settings = {
            autoSave: true,
            soundAlert: true,
            smartWait: true,
            debugMode: false
        };
        
        this.taskStatus = {
            zaoke: 'waiting',
            zijian: 'waiting', 
            youhao: 'waiting',
            zhidao: 'waiting',
            xiashan: 'waiting',
            jinyulou: 'waiting'
        };

        this.init();
    }

    async init() {
        console.log('[师途助手] 初始化插件界面');
        
        // 加载设置
        await this.loadSettings();
        
        // 绑定事件
        this.bindEvents();
        
        // 初始化UI
        this.updateUI();
        
        // 检查游戏状态
        this.checkGameStatus();
        
        // 监听消息
        this.setupMessageListener();
        
        this.log('插件界面初始化完成', 'info');
    }

    bindEvents() {
        // 控制按钮事件
        document.getElementById('startBtn').addEventListener('click', () => this.startScript());
        document.getElementById('stopBtn').addEventListener('click', () => this.stopScript());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveGameState());
        document.getElementById('loadBtn').addEventListener('click', () => this.loadGameState());

        // 设置开关事件
        document.querySelectorAll('.toggle-switch').forEach(toggle => {
            toggle.addEventListener('click', (e) => this.toggleSetting(e.target));
        });
    }

    setupMessageListener() {
        // 监听来自content script的消息
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            if (message.type === 'TASK_UPDATE') {
                this.updateTaskStatus(message.taskName, message.status);
            } else if (message.type === 'LOG_MESSAGE') {
                this.log(message.message, message.level);
            } else if (message.type === 'SCRIPT_STATUS') {
                this.updateScriptStatus(message.status);
            } else if (message.type === 'GAME_STATUS') {
                this.updateGameStatus(message.status);
            }
        });
    }

    async checkGameStatus() {
        try {
            // 获取当前标签页
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (tab && tab.url && tab.url.includes('avg.163.com')) {
                this.updateGameStatus('已连接');
                
                // 向content script发送检查消息
                chrome.tabs.sendMessage(tab.id, { 
                    type: 'CHECK_GAME_STATE' 
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        this.updateGameStatus('需要刷新');
                        this.log('请刷新游戏页面后重试', 'warning');
                    }
                });
            } else {
                this.updateGameStatus('未连接');
                this.log('请打开师途游戏页面', 'warning');
            }
        } catch (error) {
            console.error('[师途助手] 检查游戏状态失败:', error);
            this.updateGameStatus('检查失败');
        }
    }

    async startScript() {
        if (this.isRunning) return;
        
        this.log('正在启动自动脚本...', 'info');
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (!tab || !tab.url.includes('avg.163.com')) {
                this.log('请先打开师途游戏页面', 'error');
                return;
            }

            // 发送启动消息到content script
            chrome.tabs.sendMessage(tab.id, {
                type: 'START_SCRIPT',
                settings: this.settings
            }, (response) => {
                if (chrome.runtime.lastError) {
                    this.log('启动失败：' + chrome.runtime.lastError.message, 'error');
                    return;
                }
                
                if (response && response.success) {
                    this.isRunning = true;
                    this.updateScriptStatus('运行中');
                    this.log('自动脚本已启动', 'info');
                    
                    // 播放提示音
                    if (this.settings.soundAlert) {
                        this.playNotificationSound();
                    }
                } else {
                    this.log('启动失败：' + (response?.error || '未知错误'), 'error');
                }
            });
            
        } catch (error) {
            console.error('[师途助手] 启动脚本失败:', error);
            this.log('启动失败：' + error.message, 'error');
        }
    }

    async stopScript() {
        if (!this.isRunning) return;
        
        this.log('正在停止脚本...', 'info');
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            chrome.tabs.sendMessage(tab.id, {
                type: 'STOP_SCRIPT'
            }, (response) => {
                this.isRunning = false;
                this.updateScriptStatus('已停止');
                this.resetTaskStatus();
                this.log('脚本已停止', 'info');
            });
            
        } catch (error) {
            console.error('[师途助手] 停止脚本失败:', error);
            this.log('停止失败：' + error.message, 'error');
        }
    }

    async saveGameState() {
        this.log('正在保存游戏状态...', 'info');
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            chrome.tabs.sendMessage(tab.id, {
                type: 'SAVE_GAME_STATE',
                slot: this.currentSaveSlot
            }, (response) => {
                if (response && response.success) {
                    this.log(`游戏状态已保存到槽位 ${this.currentSaveSlot}`, 'info');
                    
                    // 切换到下一个槽位
                    this.currentSaveSlot = (this.currentSaveSlot % 8) + 1;
                    this.updateSaveSlotDisplay();
                } else {
                    this.log('保存失败：' + (response?.error || '未知错误'), 'error');
                }
            });
            
        } catch (error) {
            console.error('[师途助手] 保存状态失败:', error);
            this.log('保存失败：' + error.message, 'error');
        }
    }

    async loadGameState() {
        this.log('正在加载游戏状态...', 'info');
        
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            chrome.tabs.sendMessage(tab.id, {
                type: 'LOAD_GAME_STATE',
                slot: this.currentSaveSlot
            }, (response) => {
                if (response && response.success) {
                    this.log(`已加载槽位 ${this.currentSaveSlot} 的游戏状态`, 'info');
                } else {
                    this.log('加载失败：' + (response?.error || '未知错误'), 'error');
                }
            });
            
        } catch (error) {
            console.error('[师途助手] 加载状态失败:', error);
            this.log('加载失败：' + error.message, 'error');
        }
    }

    toggleSetting(element) {
        const settingName = element.dataset.setting;
        const isActive = element.classList.contains('active');
        
        if (isActive) {
            element.classList.remove('active');
            this.settings[settingName] = false;
        } else {
            element.classList.add('active');
            this.settings[settingName] = true;
        }
        
        // 保存设置
        this.saveSettings();
        
        this.log(`${settingName} 设置已${this.settings[settingName] ? '开启' : '关闭'}`, 'info');
    }

    updateTaskStatus(taskName, status) {
        this.taskStatus[taskName] = status;
        
        const statusElement = document.getElementById(`task-${taskName}`);
        if (statusElement) {
            statusElement.textContent = this.getStatusText(status);
            statusElement.className = `task-status ${status}`;
        }
        
        if (this.settings.debugMode) {
            this.log(`任务 ${taskName}: ${this.getStatusText(status)}`, 'info');
        }
    }

    getStatusText(status) {
        const statusMap = {
            waiting: '等待',
            running: '运行中',
            completed: '完成',
            error: '错误',
            paused: '暂停'
        };
        return statusMap[status] || status;
    }

    resetTaskStatus() {
        Object.keys(this.taskStatus).forEach(taskName => {
            this.updateTaskStatus(taskName, 'waiting');
        });
    }

    updateScriptStatus(status) {
        const statusElement = document.getElementById('scriptStatus');
        if (statusElement) {
            statusElement.textContent = status;
        }
        
        // 更新按钮状态
        const startBtn = document.getElementById('startBtn');
        const stopBtn = document.getElementById('stopBtn');
        
        if (status === '运行中') {
            startBtn.disabled = true;
            stopBtn.disabled = false;
        } else {
            startBtn.disabled = false;
            stopBtn.disabled = true;
        }
    }

    updateGameStatus(status) {
        const statusElement = document.getElementById('gameStatus');
        if (statusElement) {
            statusElement.textContent = status;
        }
    }

    updateSaveSlotDisplay() {
        const slotElement = document.getElementById('saveSlot');
        if (slotElement) {
            slotElement.textContent = `槽位 ${this.currentSaveSlot}`;
        }
    }

    updateUI() {
        // 更新设置开关状态
        document.querySelectorAll('.toggle-switch').forEach(toggle => {
            const settingName = toggle.dataset.setting;
            if (this.settings[settingName]) {
                toggle.classList.add('active');
            } else {
                toggle.classList.remove('active');
            }
        });
        
        // 更新存档槽位显示
        this.updateSaveSlotDisplay();
        
        // 更新脚本状态
        this.updateScriptStatus('未运行');
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.local.get(['shituSettings', 'currentSaveSlot']);
            
            if (result.shituSettings) {
                this.settings = { ...this.settings, ...result.shituSettings };
            }
            
            if (result.currentSaveSlot) {
                this.currentSaveSlot = result.currentSaveSlot;
            }
            
        } catch (error) {
            console.error('[师途助手] 加载设置失败:', error);
        }
    }

    async saveSettings() {
        try {
            await chrome.storage.local.set({
                shituSettings: this.settings,
                currentSaveSlot: this.currentSaveSlot
            });
        } catch (error) {
            console.error('[师途助手] 保存设置失败:', error);
        }
    }

    log(message, level = 'info') {
        const logPanel = document.getElementById('logPanel');
        if (!logPanel) return;
        
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${level}`;
        logEntry.textContent = `[${timestamp}] ${message}`;
        
        logPanel.appendChild(logEntry);
        
        // 限制日志条数
        while (logPanel.children.length > 50) {
            logPanel.removeChild(logPanel.firstChild);
        }
        
        // 滚动到底部
        logPanel.scrollTop = logPanel.scrollHeight;
        
        // 控制台输出
        console.log(`[师途助手] ${message}`);
    }

    playNotificationSound() {
        // 创建音频提示
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // 播放三次短促的提示音
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.1);
            }, i * 150);
        }
    }
}

// 当popup加载完成时初始化
document.addEventListener('DOMContentLoaded', () => {
    const assistant = new ShituAssistant();
    window.shituAssistant = assistant; // 方便调试
});