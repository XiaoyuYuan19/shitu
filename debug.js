// debug-helper.js - 调试辅助工具
// 在浏览器控制台中运行这些代码来帮助调试

// 1. 坐标检测工具 - 点击页面获取坐标
function enableCoordinateCapture() {
    console.log('🎯 坐标捕获模式已启用，点击页面任意位置获取坐标');
    
    const handler = function(event) {
        const x = event.clientX;
        const y = event.clientY;
        const element = event.target;
        
        console.log('📍 点击坐标:', {
            x: x,
            y: y,
            element: element.tagName,
            className: element.className,
            id: element.id,
            textContent: element.textContent?.slice(0, 30)
        });
        
        // 复制坐标到剪贴板
        navigator.clipboard.writeText(`[${x}, ${y}]`);
        console.log('✅ 坐标已复制到剪贴板');
        
        // 高亮显示点击的元素
        element.style.outline = '3px solid red';
        setTimeout(() => {
            element.style.outline = '';
        }, 2000);
        
        event.preventDefault();
        event.stopPropagation();
    };
    
    document.addEventListener('click', handler, true);
    
    // 返回停止函数
    return function stopCapture() {
        document.removeEventListener('click', handler, true);
        console.log('🛑 坐标捕获模式已停止');
    };
}

// 2. 元素查找工具
function findElementsAtPosition(x, y) {
    const element = document.elementFromPoint(x, y);
    const elements = document.elementsFromPoint(x, y);
    
    console.log(`🔍 坐标 (${x}, ${y}) 处的元素:`, {
        topElement: element,
        allElements: elements,
        clickable: elements.filter(el => {
            return el.onclick || 
                   el.tagName === 'BUTTON' || 
                   el.tagName === 'A' ||
                   el.classList.contains('btn') ||
                   el.getAttribute('role') === 'button';
        })
    });
    
    return { element, elements };
}

// 3. 游戏元素扫描工具
function scanGameElements() {
    console.log('🔍 扫描游戏页面元素...');
    
    const selectors = [
        'button',
        '.btn, .button',
        '[onclick]',
        '[role="button"]',
        'input[type="button"]',
        'input[type="submit"]',
        '.dialog',
        '.popup',
        '.modal',
        '.game-btn',
        '.clickable',
        '[data-action]'
    ];
    
    const results = {};
    
    selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
            results[selector] = Array.from(elements).map(el => {
                const rect = el.getBoundingClientRect();
                return {
                    element: el,
                    position: {
                        x: rect.left + rect.width / 2,
                        y: rect.top + rect.height / 2
                    },
                    size: {
                        width: rect.width,
                        height: rect.height
                    },
                    visible: rect.width > 0 && rect.height > 0,
                    text: el.textContent?.trim().slice(0, 20),
                    className: el.className
                };
            });
        }
    });
    
    console.table(results);
    return results;
}

// 4. 坐标验证工具
function validateCoordinates(coordinates) {
    console.log('✅ 验证坐标列表...');
    
    const results = [];
    
    Object.entries(coordinates).forEach(([name, [x, y]]) => {
        const element = document.elementFromPoint(x, y);
        const isValid = !!element;
        const isClickable = element && (
            element.onclick ||
            element.tagName === 'BUTTON' ||
            element.tagName === 'A' ||
            element.classList.contains('btn') ||
            element.getAttribute('role') === 'button'
        );
        
        results.push({
            name,
            coordinates: [x, y],
            hasElement: isValid,
            isClickable,
            elementInfo: isValid ? {
                tag: element.tagName,
                class: element.className,
                text: element.textContent?.trim().slice(0, 15)
            } : null
        });
        
        // 可视化标记
        if (element) {
            element.style.outline = isClickable ? '2px solid green' : '2px solid orange';
            element.style.outlineOffset = '2px';
            
            // 添加标签
            const label = document.createElement('div');
            label.textContent = name;
            label.style.cssText = `
                position: absolute;
                left: ${x}px;
                top: ${y - 20}px;
                background: ${isClickable ? 'green' : 'orange'};
                color: white;
                padding: 2px 6px;
                font-size: 12px;
                border-radius: 3px;
                z-index: 10000;
                pointer-events: none;
            `;
            document.body.appendChild(label);
            
            // 2秒后清除标记
            setTimeout(() => {
                element.style.outline = '';
                label.remove();
            }, 3000);
        }
    });
    
    console.table(results);
    return results;
}

// 5. 模拟点击测试
function testClick(x, y, eventTypes = ['mousedown', 'mouseup', 'click']) {
    console.log(`🖱️ 测试点击坐标 (${x}, ${y})`);
    
    const element = document.elementFromPoint(x, y);
    if (!element) {
        console.error('❌ 未找到元素');
        return false;
    }
    
    console.log('🎯 目标元素:', {
        tag: element.tagName,
        class: element.className,
        id: element.id,
        text: element.textContent?.trim().slice(0, 30)
    });
    
    // 高亮元素
    element.style.outline = '3px solid blue';
    
    let success = false;
    
    eventTypes.forEach(eventType => {
        try {
            const event = new MouseEvent(eventType, {
                bubbles: true,
                cancelable: true,
                clientX: x,
                clientY: y,
                button: 0
            });
            
            const result = element.dispatchEvent(event);
            console.log(`📡 ${eventType} 事件:`, result ? '成功' : '失败');
            success = success || result;
        } catch (error) {
            console.error(`❌ ${eventType} 事件失败:`, error);
        }
    });
    
    // 清除高亮
    setTimeout(() => {
        element.style.outline = '';
    }, 1000);
    
    return success;
}

// 6. 网页游戏特有的点击方法测试
function testGameClick(x, y) {
    console.log(`🎮 测试游戏点击 (${x}, ${y})`);
    
    const methods = [
        // 方法1: 标准鼠标事件
        () => {
            const element = document.elementFromPoint(x, y);
            if (element) {
                element.click();
                return '标准click()';
            }
            return null;
        },
        
        // 方法2: 模拟完整鼠标序列
        () => {
            const element = document.elementFromPoint(x, y);
            if (element) {
                ['mousedown', 'mouseup', 'click'].forEach(type => {
                    const event = new MouseEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        clientX: x,
                        clientY: y
                    });
                    element.dispatchEvent(event);
                });
                return '完整鼠标序列';
            }
            return null;
        },
        
        // 方法3: 触摸事件（移动端游戏）
        () => {
            const element = document.elementFromPoint(x, y);
            if (element) {
                ['touchstart', 'touchend'].forEach(type => {
                    const event = new TouchEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        touches: [{
                            clientX: x,
                            clientY: y,
                            target: element
                        }]
                    });
                    element.dispatchEvent(event);
                });
                return '触摸事件序列';
            }
            return null;
        },
        
        // 方法4: 指针事件
        () => {
            const element = document.elementFromPoint(x, y);
            if (element) {
                ['pointerdown', 'pointerup'].forEach(type => {
                    const event = new PointerEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        clientX: x,
                        clientY: y,
                        pointerId: 1
                    });
                    element.dispatchEvent(event);
                });
                return '指针事件序列';
            }
            return null;
        }
    ];
    
    const results = [];
    methods.forEach((method, index) => {
        try {
            const result = method();
            results.push(`方法${index + 1}: ${result || '失败'}`);
            console.log(`✅ 方法${index + 1}:`, result || '失败');
        } catch (error) {
            results.push(`方法${index + 1}: 错误 - ${error.message}`);
            console.error(`❌ 方法${index + 1}:`, error.message);
        }
    });
    
    return results;
}

// 使用示例
console.log(`
🔧 师途助手调试工具已加载！

使用方法:
1. enableCoordinateCapture() - 启用坐标捕获
2. findElementsAtPosition(x, y) - 查找指定坐标的元素
3. scanGameElements() - 扫描页面游戏元素
4. validateCoordinates(coords) - 验证坐标有效性
5. testClick(x, y) - 测试点击坐标
6. testGameClick(x, y) - 测试游戏专用点击方法

示例:
const stopCapture = enableCoordinateCapture(); // 启用坐标捕获
// ... 点击页面获取坐标
// stopCapture(); // 停止捕获

testClick(910, 469); // 测试点击坐标
`);

// 导出到全局作用域
window.shituDebugHelper = {
    enableCoordinateCapture,
    findElementsAtPosition,
    scanGameElements,
    validateCoordinates,
    testClick,
    testGameClick
};