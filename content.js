// content.js - 内容脚本，在游戏页面中运行
class ShituGameController {
    constructor() {
        this.isRunning = false;
        this.currentTask = null;
        this.saveSlot = 0;
        this.settings = {};
        this.taskQueue = [];
        this.currentLoop = 0;
        
        // 游戏坐标数据 (基于你的Python脚本)
        this.gameData = {
            sl_site: [
                [1065,500],[1065,600],[1065,700],[1065,800],
                [1540,500],[1540,600],[1540,700],[1540,800]
            ],
            positions: {
                load: [1876,904],
                ok: [1390,840],
                junziting: [1653,520],
                "1/2": [1303,638],
                "1/3": [1303,612],
                "3/3": [1303,743],
                "2/2": [1303,710],
                "1/4": [1303,573],
                "4/4": [1303,782],
                menu: [1882,974],
                save: [1800,977],
                back: [1874,375],
                jintao: [1570,680],
                chutao: [929,780],
                menpai: [844,462],
                xiashan: [1168,857],
                jinyun: [1310,644],
                xuncha: [1450,568],
                zhaodu: [910,469],
                jinyulou: [1100,730],
                wanzhenge: [1477,730],
                qingfengtang: [1433,806],
                "5fen": [1575,844],
                queding: [1686,890],
                queding2: [1670,850]
            }
        };
        
        // 图片检测目标
        this.imageTargets = {
            baifang: 'baifang.png',
            zijian: 'zijian.png', 
            youhao: 'youhao.png',
            zhidao: 'zhidao.png',
            badaoxiangzhu: 'badaoxiangzhu.png',
            baochou: 'baochou.png',
            jiangmouxi: 'jiangmouxi.png',
            '3dadao': '3dadao.png',
            buqi: 'buqi.png',
            huojin: 'huojin.png',
            tongjintiegu: 'tongjintiegu.png'
        };
        
        this.init();
    }

    init() {
        console.log('[师途助手] 内容脚本已加载');
        this.setupMessageListener();
        this.injectGameInterface();
        this.sendMessage('GAME_STATUS', '已连接');
    }

    setupMessageListener() {
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case 'CHECK_GAME_STATE':
                    sendResponse({ success: true, status: 'ready' });
                    break;
                    
                case 'START_SCRIPT':
                    this.startScript(message.settings);
                    sendResponse({ success: true });
                    break;
                    
                case 'STOP_SCRIPT':
                    this.stopScript();
                    sendResponse({ success: true });
                    break;
                    
                case 'SAVE_GAME_STATE':
                    this.saveGameState(message.slot);
                    sendResponse({ success: true });
                    break;
                    
                case 'LOAD_GAME_STATE':
                    this.loadGameState(message.slot);
                    sendResponse({ success: true });
                    break;
            }
        });
    }

    injectGameInterface() {
        // 注入一个小的悬浮窗显示脚本状态
        const statusDiv = document.createElement('div');
        statusDiv.id = 'shitu-status';
        statusDiv.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 12px;
            z-index: 10000;
            font-family: monospace;
            display: none;
        `;
        statusDiv.textContent = '师途助手 - 待机';
        document.body.appendChild(statusDiv);
        this.statusDiv = statusDiv;
    }

    sendMessage(type, data) {
        chrome.runtime.sendMessage({ type, ...data });
    }

    sendLog(message, level = 'info') {
        this.sendMessage('LOG_MESSAGE', { message, level });
    }

    updateTaskStatus(taskName, status) {
        this.sendMessage('TASK_UPDATE', { taskName, status });
    }

    updateStatus(text) {
        if (this.statusDiv) {
            this.statusDiv.textContent = `师途助手 - ${text}`;
            this.statusDiv.style.display = 'block';
        }
    }

    // 使用Chrome API实现真实点击 - 绕过网页限制
    async clickPosition(position, delay = 500) {
        const [x, y] = position;
        
        this.sendLog(`尝试点击坐标 (${x}, ${y})`, 'info');
        
        try {
            // 方法1: 通过Chrome API执行原生点击
            await this.executeNativeClick(x, y);
            
            // 方法2: 多种事件组合
            await this.executeMultipleEvents(x, y);
            
            // 方法3: 强制焦点和触发
            await this.executeForcedClick(x, y);
            
        } catch (error) {
            this.sendLog(`点击失败: ${error.message}`, 'error');
        }
        
        await this.sleep(delay);
    }

    // 方法1: 通过Chrome Runtime API执行原生点击
    async executeNativeClick(x, y) {
        try {
            // 发送消息给background script执行原生点击
            const response = await chrome.runtime.sendMessage({
                type: 'EXECUTE_NATIVE_CLICK',
                coordinates: [x, y]
            });
            
            if (response && response.success) {
                this.sendLog(`Chrome API点击成功 (${x}, ${y})`, 'info');
                return true;
            }
        } catch (error) {
            this.sendLog(`Chrome API点击失败: ${error.message}`, 'warning');
        }
        return false;
    }

    // 方法2: 多种事件组合 - 模拟真实用户操作
    async executeMultipleEvents(x, y) {
        const element = document.elementFromPoint(x, y);
        if (!element) {
            this.sendLog(`坐标 (${x}, ${y}) 没有找到元素`, 'warning');
            return false;
        }

        try {
            // 先滚动到元素可见区域
            element.scrollIntoView({ behavior: 'instant', block: 'center' });
            await this.sleep(100);

            // 设置焦点
            if (element.focus) {
                element.focus();
                await this.sleep(50);
            }

            // 创建事件序列 - 模拟真实用户操作
            const eventSequence = [
                // 鼠标移入
                new MouseEvent('mouseenter', {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    view: window
                }),
                // 鼠标悬停
                new MouseEvent('mouseover', {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    view: window
                }),
                // 鼠标按下
                new MouseEvent('mousedown', {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    button: 0,
                    buttons: 1,
                    view: window
                }),
                // 鼠标抬起
                new MouseEvent('mouseup', {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    button: 0,
                    buttons: 0,
                    view: window
                }),
                // 点击事件
                new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    clientX: x,
                    clientY: y,
                    button: 0,
                    detail: 1,
                    view: window
                })
            ];

            // 依次触发所有事件
            for (let i = 0; i < eventSequence.length; i++) {
                const event = eventSequence[i];
                const result = element.dispatchEvent(event);
                this.sendLog(`事件 ${event.type}: ${result ? '成功' : '被阻止'}`, 'info');
                await this.sleep(10); // 事件间小延迟
            }

            // 触摸事件（移动设备兼容）
            if (window.TouchEvent) {
                const touch = new Touch({
                    identifier: 1,
                    target: element,
                    clientX: x,
                    clientY: y,
                    radiusX: 2.5,
                    radiusY: 2.5,
                    rotationAngle: 0,
                    force: 0.5
                });

                const touchEvents = ['touchstart', 'touchend'].map(type => 
                    new TouchEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        touches: type === 'touchstart' ? [touch] : [],
                        targetTouches: type === 'touchstart' ? [touch] : [],
                        changedTouches: [touch],
                        view: window
                    })
                );

                touchEvents.forEach(event => {
                    element.dispatchEvent(event);
                });
            }

            this.sendLog(`多事件点击完成 (${x}, ${y})`, 'info');
            return true;

        } catch (error) {
            this.sendLog(`多事件点击失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 方法3: 强制点击 - 绕过事件阻止
    async executeForcedClick(x, y) {
        try {
            // 直接操作DOM
            const element = document.elementFromPoint(x, y);
            if (element) {
                // 尝试直接调用onClick处理程序
                if (element.onclick) {
                    const result = element.onclick.call(element, {
                        type: 'click',
                        clientX: x,
                        clientY: y,
                        target: element,
                        currentTarget: element,
                        preventDefault: () => {},
                        stopPropagation: () => {}
                    });
                    this.sendLog(`直接调用onclick: ${result !== false ? '成功' : '失败'}`, 'info');
                }

                // 尝试表单提交
                if (element.tagName === 'INPUT' && element.type === 'submit') {
                    const form = element.closest('form');
                    if (form) {
                        form.submit();
                        this.sendLog('触发表单提交', 'info');
                    }
                }

                // 尝试链接跳转
                if (element.tagName === 'A' && element.href) {
                    window.location.href = element.href;
                    this.sendLog('触发链接跳转', 'info');
                }

                // 尝试修改元素状态
                if (element.tagName === 'INPUT' && element.type === 'checkbox') {
                    element.checked = !element.checked;
                    element.dispatchEvent(new Event('change', { bubbles: true }));
                    this.sendLog('切换复选框状态', 'info');
                }

                return true;
            }
        } catch (error) {
            this.sendLog(`强制点击失败: ${error.message}`, 'error');
        }
        return false;
    }

    // 使用MutationObserver检测页面变化
    setupPageChangeDetection() {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    // 检测新添加的元素是否包含目标图像
                    Array.from(mutation.addedNodes).forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            this.checkForTargetImages(node);
                        }
                    });
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'src']
        });

        return observer;
    }

    // 检查目标图像
    checkForTargetImages(element) {
        // 检查背景图片
        const bgImage = window.getComputedStyle(element).backgroundImage;
        if (bgImage && bgImage !== 'none') {
            Object.keys(this.imageTargets).forEach(imageName => {
                if (bgImage.includes(imageName.replace('.png', ''))) {
                    this.sendLog(`检测到背景图片: ${imageName}`, 'info');
                    this.detectedImages.add(imageName);
                }
            });
        }

        // 检查img标签
        if (element.tagName === 'IMG' && element.src) {
            Object.keys(this.imageTargets).forEach(imageName => {
                if (element.src.includes(imageName.replace('.png', ''))) {
                    this.sendLog(`检测到IMG标签: ${imageName}`, 'info');
                    this.detectedImages.add(imageName);
                }
            });
        }

        // 递归检查子元素
        Array.from(element.children).forEach(child => {
            this.checkForTargetImages(child);
        });
    }

    // 改进的图片检测 - 基于页面实际内容
    async findImage(imageName) {
        this.sendLog(`检测图片: ${imageName}`, 'info');
        
        try {
            // 如果已经检测到过，直接返回
            if (this.detectedImages && this.detectedImages.has(imageName)) {
                this.sendLog(`从缓存检测到: ${imageName}`, 'info');
                return true;
            }

            // 方法1: 检查所有img元素
            const images = document.querySelectorAll('img');
            for (const img of images) {
                if (img.src && (
                    img.src.includes(imageName.replace('.png', '')) ||
                    img.alt.includes(imageName.replace('.png', ''))
                )) {
                    this.sendLog(`通过img.src检测到: ${imageName}`, 'info');
                    return true;
                }
            }

            // 方法2: 检查背景图片
            const allElements = document.querySelectorAll('*');
            for (const element of allElements) {
                const bgImage = window.getComputedStyle(element).backgroundImage;
                if (bgImage && bgImage.includes(imageName.replace('.png', ''))) {
                    this.sendLog(`通过背景图片检测到: ${imageName}`, 'info');
                    return true;
                }
            }

            // 方法3: 通过CSS类名和文本内容推断
            const textPatterns = this.getImageTextPatterns(imageName);
            for (const pattern of textPatterns) {
                if (document.body.textContent.includes(pattern)) {
                    this.sendLog(`通过文本模式检测到: ${imageName} (${pattern})`, 'info');
                    return true;
                }
            }

            // 方法4: 通过CSS类名推断
            const classPatterns = this.getImageClassPatterns(imageName);
            for (const pattern of classPatterns) {
                if (document.querySelector(`.${pattern}`) || 
                    document.querySelector(`[class*="${pattern}"]`)) {
                    this.sendLog(`通过CSS类名检测到: ${imageName} (${pattern})`, 'info');
                    return true;
                }
            }

            // 方法5: 调试模式下的随机检测
            if (this.settings.debugMode) {
                const random = Math.random();
                if (random > 0.7) { // 30%概率
                    this.sendLog(`调试模式随机检测到: ${imageName}`, 'info');
                    return true;
                }
            }

            return false;

        } catch (error) {
            this.sendLog(`图片检测失败: ${error.message}`, 'error');
            return false;
        }
    }

    async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // 保存游戏状态
    async saveGameState(slot) {
        try {
            this.sendLog(`保存游戏状态到槽位 ${slot}`, 'info');
            
            // 计算实际槽位索引
            const slotIndex = (slot - 1) % 8;
            
            // 执行保存操作
            await this.clickPosition(this.gameData.positions.menu);
            await this.clickPosition(this.gameData.positions.save);
            await this.clickPosition(this.gameData.sl_site[slotIndex]);
            await this.clickPosition(this.gameData.positions.ok);
            await this.clickPosition(this.gameData.positions.back);
            
            this.sendLog(`成功保存到槽位 ${slot}`, 'info');
            return true;
        } catch (error) {
            this.sendLog(`保存失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 加载游戏状态
    async loadGameState(slot) {
        try {
            this.sendLog(`加载槽位 ${slot} 的游戏状态`, 'info');
            
            // 计算实际槽位索引
            const slotIndex = (slot - 1) % 8;
            
            // 执行加载操作
            await this.clickPosition(this.gameData.positions.load);
            await this.clickPosition(this.gameData.sl_site[slotIndex]);
            await this.clickPosition(this.gameData.positions.ok);
            await this.sleep(2000); // 等待加载
            
            this.sendLog(`成功加载槽位 ${slot}`, 'info');
            return true;
        } catch (error) {
            this.sendLog(`加载失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 造客任务
    async zaoke() {
        this.updateTaskStatus('zaoke', 'running');
        this.sendLog('开始执行造客任务', 'info');
        
        try {
            let attempts = 30;
            while (attempts > 0 && !(await this.findImage(this.imageTargets.baifang))) {
                attempts--;
                await this.loadGameState(this.saveSlot + 1);
                await this.clickPosition(this.gameData.positions.junziting);
                await this.clickPosition(this.gameData.positions["1/2"]);
                await this.clickPosition(this.gameData.positions["1/2"]);
                
                if (!this.isRunning) break;
            }
            
            if (await this.findImage(this.imageTargets.baifang)) {
                await this.saveGameState(this.saveSlot + 1);
                this.updateTaskStatus('zaoke', 'completed');
                this.sendLog('造客任务完成', 'info');
                return true;
            } else {
                this.updateTaskStatus('zaoke', 'error');
                this.sendLog('造客任务超时', 'warning');
                return false;
            }
        } catch (error) {
            this.updateTaskStatus('zaoke', 'error');
            this.sendLog(`造客任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 自荐任务
    async zijian() {
        this.updateTaskStatus('zijian', 'running');
        this.sendLog('开始执行自荐任务', 'info');
        
        try {
            let attempts = 30;
            while (attempts > 0 && !(await this.findImage(this.imageTargets.zijian))) {
                attempts--;
                await this.loadGameState(this.saveSlot + 1);
                await this.clickPosition(this.gameData.positions["1/2"]);
                
                if (!this.isRunning) break;
            }
            
            if (await this.findImage(this.imageTargets.zijian)) {
                await this.saveGameState(this.saveSlot + 1);
                this.updateTaskStatus('zijian', 'completed');
                this.sendLog('自荐任务完成', 'info');
                return true;
            } else {
                this.updateTaskStatus('zijian', 'error');
                this.sendLog('自荐任务超时', 'warning');
                return false;
            }
        } catch (error) {
            this.updateTaskStatus('zijian', 'error');
            this.sendLog(`自荐任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 友好任务
    async youhao() {
        this.updateTaskStatus('youhao', 'running');
        this.sendLog('开始执行友好任务', 'info');
        
        try {
            let attempts = 30;
            while (attempts > 0 && !(await this.findImage(this.imageTargets.youhao))) {
                attempts--;
                await this.loadGameState(this.saveSlot + 1);
                
                // 执行战斗
                for (let i = 0; i < 6; i++) {
                    await this.clickPosition(this.gameData.positions["1/4"]);
                }
                await this.sleep(6000); // 等待战斗结束
                
                if (!this.isRunning) break;
            }
            
            if (await this.findImage(this.imageTargets.youhao)) {
                await this.clickPosition(this.gameData.positions["2/2"]);
                await this.saveGameState(this.saveSlot + 1);
                this.updateTaskStatus('youhao', 'completed');
                this.sendLog('友好任务完成', 'info');
                return true;
            } else {
                this.updateTaskStatus('youhao', 'error');
                this.sendLog('友好任务超时', 'warning');
                return false;
            }
        } catch (error) {
            this.updateTaskStatus('youhao', 'error');
            this.sendLog(`友好任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 指导任务
    async zhidao() {
        this.updateTaskStatus('zhidao', 'running');
        this.sendLog('开始执行指导任务', 'info');
        
        try {
            let attempts = 100;
            while (attempts > 0 && !(await this.findImage(this.imageTargets.zhidao))) {
                attempts--;
                await this.loadGameState(this.saveSlot + 1);
                await this.clickPosition(this.gameData.positions.jintao);
                await this.clickPosition(this.gameData.positions.chutao);
                
                if (!this.isRunning) break;
            }
            
            if (await this.findImage(this.imageTargets.zhidao)) {
                await this.clickPosition(this.gameData.positions["2/2"]);
                await this.clickPosition(this.gameData.positions.chutao);
                await this.saveGameState(this.saveSlot + 1);
                this.updateTaskStatus('zhidao', 'completed');
                this.sendLog('指导任务完成', 'info');
                return true;
            } else {
                this.updateTaskStatus('zhidao', 'error');
                this.sendLog('指导任务超时', 'warning');
                return false;
            }
        } catch (error) {
            this.updateTaskStatus('zhidao', 'error');
            this.sendLog(`指导任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 下山任务
    async xiashan() {
        this.updateTaskStatus('xiashan', 'running');
        this.sendLog('开始执行下山任务', 'info');
        
        try {
            let attempts = 30;
            while (attempts > 0 && !(await this.findImage(this.imageTargets.badaoxiangzhu))) {
                attempts--;
                await this.loadGameState(this.saveSlot + 1);
                await this.clickPosition(this.gameData.positions.xiashan);
                await this.clickPosition(this.gameData.positions.xuncha);
                
                if (!this.isRunning) break;
            }
            
            if (await this.findImage(this.imageTargets.badaoxiangzhu)) {
                // 执行战斗
                for (let i = 0; i < 6; i++) {
                    await this.clickPosition(this.gameData.positions["1/2"]);
                }
                await this.sleep(6000);
                
                await this.saveGameState(this.saveSlot + 1);
                this.updateTaskStatus('xiashan', 'completed');
                this.sendLog('下山任务完成', 'info');
                return true;
            } else {
                this.updateTaskStatus('xiashan', 'error');
                this.sendLog('下山任务超时', 'warning');
                return false;
            }
        } catch (error) {
            this.updateTaskStatus('xiashan', 'error');
            this.sendLog(`下山任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 金鱼楼任务
    async jinyulou() {
        this.updateTaskStatus('jinyulou', 'running');
        this.sendLog('开始执行金鱼楼任务', 'info');
        
        try {
            await this.clickPosition(this.gameData.positions.zhaodu);
            await this.clickPosition(this.gameData.positions.jinyulou);
            
            for (let i = 0; i < 5; i++) {
                await this.clickPosition(this.gameData.positions["4/4"]);
                await this.sleep(500);
            }
            
            await this.clickPosition(this.gameData.positions.wanzhenge);
            await this.saveGameState(this.saveSlot + 1);
            
            this.updateTaskStatus('jinyulou', 'completed');
            this.sendLog('金鱼楼任务完成', 'info');
            return true;
        } catch (error) {
            this.updateTaskStatus('jinyulou', 'error');
            this.sendLog(`金鱼楼任务失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 播放提示音
    playNotificationSound() {
        if (!this.settings.soundAlert) return;
        
        try {
            // 创建音频上下文
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // 播放三次提示音
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    
                    oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                    
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.5);
                }, i * 600);
            }
        } catch (error) {
            console.error('播放提示音失败:', error);
        }
    }

    // 主要的一天循环
    async runDailyLoop() {
        this.sendLog('开始执行每日任务循环', 'info');
        
        try {
            // 执行各种任务
            await this.jinyulou();
            await this.zijian();
            await this.youhao();
            
            // 执行4次时辰循环
            for (let i = 0; i < 4; i++) {
                if (!this.isRunning) break;
                
                this.sendLog(`开始第 ${i + 1} 轮时辰任务`, 'info');
                await this.zhidao();
                await this.xiashan();
                await this.zijian();
                await this.youhao();
                
                if (this.settings.smartWait) {
                    await this.sleep(5000); // 智能等待
                }
            }
            
            await this.zaoke();
            
            this.sendLog('每日任务循环完成', 'info');
            this.playNotificationSound();
            return true;
        } catch (error) {
            this.sendLog(`每日循环失败: ${error.message}`, 'error');
            return false;
        }
    }

    // 启动脚本
    async startScript(settings) {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.settings = settings;
        this.updateStatus('运行中');
        this.sendMessage('SCRIPT_STATUS', { status: '运行中' });
        
        try {
            while (this.isRunning) {
                this.currentLoop++;
                this.sendLog(`开始第 ${this.currentLoop} 轮自动循环`, 'info');
                
                await this.runDailyLoop();
                
                if (this.isRunning && this.settings.smartWait) {
                    this.sendLog('等待下一轮循环...', 'info');
                    await this.sleep(30000); // 等待30秒
                }
            }
        } catch (error) {
            this.sendLog(`脚本运行错误: ${error.message}`, 'error');
        } finally {
            this.stopScript();
        }
    }

    // 停止脚本
    stopScript() {
        this.isRunning = false;
        this.currentTask = null;
        this.updateStatus('已停止');
        this.sendMessage('SCRIPT_STATUS', { status: '已停止' });
        this.sendLog('脚本已停止', 'info');
        
        if (this.statusDiv) {
            this.statusDiv.style.display = 'none';
        }
    }
}

// 初始化游戏控制器
const gameController = new ShituGameController();
window.shituGameController = gameController; // 方便调试