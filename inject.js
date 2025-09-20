// inject.js - 注入到游戏页面的脚本，可以访问页面的JavaScript上下文
(function() {
    'use strict';
    
    console.log('[师途助手] 注入脚本已加载');
    
    // 创建与content script的通信桥梁
    class GameBridge {
        constructor() {
            this.gameData = null;
            this.isGameReady = false;
            this.setupBridge();
            this.detectGame();
        }
        
        setupBridge() {
            // 监听来自content script的消息
            window.addEventListener('SHITU_CONTENT_MESSAGE', (event) => {
                this.handleContentMessage(event.detail);
            });
            
            // 向content script发送消息的函数
            this.sendToContent = (type, data) => {
                window.dispatchEvent(new CustomEvent('SHITU_INJECT_MESSAGE', {
                    detail: { type, data }
                }));
            };
        }
        
        handleContentMessage(message) {
            switch (message.type) {
                case 'GET_GAME_DATA':
                    this.sendGameData();
                    break;
                    
                case 'EXECUTE_GAME_ACTION':
                    this.executeGameAction(message.data);
                    break;
                    
                case 'CHECK_GAME_STATE':
                    this.checkGameState();
                    break;
                    
                case 'FIND_ELEMENT':
                    this.findGameElement(message.data);
                    break;
            }
        }
        
        detectGame() {
            // 检测游戏是否已加载
            const checkInterval = setInterval(() => {
                // 尝试检测游戏的特征元素或变量
                if (this.isGameLoaded()) {
                    this.isGameReady = true;
                    this.initializeGameHooks();
                    this.sendToContent('GAME_READY', { ready: true });
                    clearInterval(checkInterval);
                    console.log('[师途助手] 游戏检测完成');
                }
            }, 1000);
            
            // 30秒后停止检测
            setTimeout(() => {
                clearInterval(checkInterval);
                if (!this.isGameReady) {
                    console.log('[师途助手] 游戏检测超时');
                    this.sendToContent('GAME_READY', { ready: false, error: 'timeout' });
                }
            }, 30000);
        }
        
        isGameLoaded() {
            // 检测游戏是否加载完成的逻辑
            // 可以检查特定的DOM元素、全局变量或API
            
            // 检查是否有游戏容器
            const gameContainer = document.querySelector('#game-container, .game-main, canvas');
            if (!gameContainer) return false;
            
            // 检查是否有游戏相关的全局变量
            if (typeof window.game !== 'undefined' || 
                typeof window.Game !== 'undefined' ||
                typeof window.gameInstance !== 'undefined') {
                return true;
            }
            
            // 检查页面标题或URL
            if (document.title.includes('师途') || window.location.href.includes('32351')) {
                return true;
            }
            
            return false;
        }
        
        initializeGameHooks() {
            // 在游戏加载后初始化钩子和监听器
            this.hookGameEvents();
            this.createGameObserver();
        }
        
        hookGameEvents() {
            // 监听游戏内的事件
            try {
                // 监听点击事件
                document.addEventListener('click', (event) => {
                    this.onGameClick(event);
                }, true);
                
                // 监听游戏状态变化
                this.observeGameState();
                
                // 如果游戏有特定的事件系统，可以在这里监听
                if (window.game && window.game.on) {
                    window.game.on('stateChange', (state) => {
                        this.sendToContent('GAME_STATE_CHANGE', { state });
                    });
                }
            } catch (error) {
                console.error('[师途助手] 设置游戏钩子失败:', error);
            }
        }
        
        createGameObserver() {
            // 创建DOM观察器来监听游戏界面变化
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'childList') {
                        // 检查是否有新的游戏元素添加
                        this.checkForGameElements(mutation.addedNodes);
                    } else if (mutation.type === 'attributes') {
                        // 检查属性变化
                        this.checkAttributeChanges(mutation);
                    }
                });
            });
            
            // 开始观察
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['class', 'style', 'data-state']
            });
            
            this.gameObserver = observer;
        }
        
        checkForGameElements(nodes) {
            nodes.forEach(node => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // 检查是否是游戏相关元素
                    if (node.classList && (
                        node.classList.contains('dialog') ||
                        node.classList.contains('popup') ||
                        node.classList.contains('battle') ||
                        node.classList.contains('task')
                    )) {
                        this.sendToContent('GAME_ELEMENT_DETECTED', {
                            type: 'new_element',
                            element: {
                                tagName: node.tagName,
                                className: node.className,
                                id: node.id
                            }
                        });
                    }
                }
            });
        }
        
        checkAttributeChanges(mutation) {
            const element = mutation.target;
            if (element.classList && element.classList.contains('game-state')) {
                this.sendToContent('GAME_STATE_CHANGE', {
                    type: 'attribute_change',
                    attribute: mutation.attributeName,
                    newValue: element.getAttribute(mutation.attributeName)
                });
            }
        }
        
        onGameClick(event) {
            // 记录游戏内的点击事件
            const target = event.target;
            const clickData = {
                x: event.clientX,
                y: event.clientY,
                element: {
                    tagName: target.tagName,
                    className: target.className,
                    id: target.id,
                    textContent: target.textContent?.slice(0, 50) // 限制长度
                },
                timestamp: Date.now()
            };
            
            this.sendToContent('GAME_CLICK', clickData);
        }
        
        observeGameState() {
            // 定期检查游戏状态
            setInterval(() => {
                if (this.isGameReady) {
                    const gameState = this.getCurrentGameState();
                    this.sendToContent('GAME_STATE_UPDATE', gameState);
                }
            }, 5000); // 每5秒检查一次
        }
        
        getCurrentGameState() {
            // 获取当前游戏状态
            try {
                const state = {
                    timestamp: Date.now(),
                    url: window.location.href,
                    title: document.title,
                    visibilityState: document.visibilityState,
                    activeElements: this.getActiveGameElements(),
                    gameVariables: this.getGameVariables()
                };
                
                return state;
            } catch (error) {
                console.error('[师途助手] 获取游戏状态失败:', error);
                return null;
            }
        }
        
        getActiveGameElements() {
            // 获取当前活动的游戏元素
            const elements = [];
            
            // 查找可能的游戏按钮和对话框
            const gameButtons = document.querySelectorAll(
                '.btn, .button, [onclick], [data-action], .dialog-btn'
            );
            
            gameButtons.forEach(btn => {
                if (this.isElementVisible(btn)) {
                    elements.push({
                        type: 'button',
                        text: btn.textContent?.trim(),
                        position: this.getElementPosition(btn),
                        className: btn.className
                    });
                }
            });
            
            return elements.slice(0, 20); // 限制数量
        }
        
        getGameVariables() {
            // 尝试获取游戏的全局变量
            const variables = {};
            
            try {
                // 常见的游戏变量名
                const gameVarNames = ['game', 'Game', 'gameInstance', 'player', 'gameData'];
                
                gameVarNames.forEach(varName => {
                    if (typeof window[varName] !== 'undefined') {
                        // 只获取基本信息，避免循环引用
                        variables[varName] = {
                            type: typeof window[varName],
                            isObject: typeof window[varName] === 'object',
                            hasData: window[varName] !== null
                        };
                    }
                });
            } catch (error) {
                console.error('[师途助手] 获取游戏变量失败:', error);
            }
            
            return variables;
        }
        
        isElementVisible(element) {
            const style = window.getComputedStyle(element);
            return style.display !== 'none' && 
                   style.visibility !== 'hidden' && 
                   style.opacity !== '0';
        }
        
        getElementPosition(element) {
            const rect = element.getBoundingClientRect();
            return {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
                width: rect.width,
                height: rect.height
            };
        }
        
        sendGameData() {
            const gameData = {
                isReady: this.isGameReady,
                currentState: this.getCurrentGameState(),
                elements: this.getActiveGameElements()
            };
            
            this.sendToContent('GAME_DATA_RESPONSE', gameData);
        }
        
        executeGameAction(action) {
            try {
                switch (action.type) {
                    case 'click':
                        this.simulateClick(action.target, action.position);
                        break;
                        
                    case 'input':
                        this.simulateInput(action.target, action.value);
                        break;
                        
                    case 'scroll':
                        this.simulateScroll(action.direction, action.amount);
                        break;
                        
                    case 'key':
                        this.simulateKeyPress(action.key);
                        break;
                        
                    default:
                        console.warn('[师途助手] 未知的游戏动作类型:', action.type);
                }
                
                this.sendToContent('ACTION_RESULT', { success: true, action });
            } catch (error) {
                console.error('[师途助手] 执行游戏动作失败:', error);
                this.sendToContent('ACTION_RESULT', { success: false, action, error: error.message });
            }
        }
        
        simulateClick(target, position) {
            let element;
            
            if (target.selector) {
                element = document.querySelector(target.selector);
            } else if (position) {
                element = document.elementFromPoint(position.x, position.y);
            }
            
            if (element) {
                // 创建更真实的点击事件
                const events = ['mousedown', 'mouseup', 'click'];
                events.forEach(eventType => {
                    const event = new MouseEvent(eventType, {
                        bubbles: true,
                        cancelable: true,
                        clientX: position?.x || 0,
                        clientY: position?.y || 0
                    });
                    element.dispatchEvent(event);
                });
            }
        }
        
        simulateInput(target, value) {
            const element = document.querySelector(target.selector);
            if (element && element.tagName === 'INPUT') {
                element.value = value;
                element.dispatchEvent(new Event('input', { bubbles: true }));
                element.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
        
        simulateScroll(direction, amount) {
            const scrollAmount = amount || 100;
            const deltaY = direction === 'down' ? scrollAmount : -scrollAmount;
            
            window.dispatchEvent(new WheelEvent('wheel', {
                deltaY: deltaY,
                bubbles: true
            }));
        }
        
        simulateKeyPress(key) {
            const events = ['keydown', 'keyup'];
            events.forEach(eventType => {
                const event = new KeyboardEvent(eventType, {
                    key: key,
                    bubbles: true,
                    cancelable: true
                });
                document.dispatchEvent(event);
            });
        }
        
        checkGameState() {
            const state = {
                isReady: this.isGameReady,
                hasGameElements: document.querySelectorAll('.game-element, .btn, .dialog').length > 0,
                canInteract: document.visibilityState === 'visible'
            };
            
            this.sendToContent('GAME_STATE_RESPONSE', state);
        }
        
        findGameElement(criteria) {
            try {
                let elements = [];
                
                if (criteria.selector) {
                    elements = Array.from(document.querySelectorAll(criteria.selector));
                } else if (criteria.text) {
                    // 通过文本内容查找
                    elements = Array.from(document.querySelectorAll('*')).filter(el => {
                        return el.textContent && el.textContent.includes(criteria.text);
                    });
                } else if (criteria.attribute) {
                    // 通过属性查找
                    elements = Array.from(document.querySelectorAll(`[${criteria.attribute}]`));
                }
                
                const results = elements.map(el => ({
                    position: this.getElementPosition(el),
                    visible: this.isElementVisible(el),
                    text: el.textContent?.trim(),
                    className: el.className,
                    tagName: el.tagName
                }));
                
                this.sendToContent('ELEMENT_FOUND', { elements: results, criteria });
            } catch (error) {
                console.error('[师途助手] 查找元素失败:', error);
                this.sendToContent('ELEMENT_FOUND', { elements: [], criteria, error: error.message });
            }
        }
    }
    
    // 初始化游戏桥梁
    const gameBridge = new GameBridge();
    window.shituGameBridge = gameBridge;
    
    console.log('[师途助手] 游戏桥梁已初始化');
})();