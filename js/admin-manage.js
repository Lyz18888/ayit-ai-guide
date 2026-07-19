/**
 * 安阳工学院AI新生指南 - 管理员后台管理JavaScript
 * 核心功能文件
 */

// ===================== 工具函数 =====================

// 跨页面实时同步广播通道
const syncChannel = new BroadcastChannel('ayit-sync');

// 服务器同步配置（从localStorage读取）
const SERVER_CONFIG_KEY = 'serverSyncConfig';
const DEFAULT_SERVER_URL = 'http://localhost:3000';

/**
 * 压缩图片 - 将图片缩放至指定尺寸并转为JPEG base64
 * @param {File} file - 原始图片文件
 * @param {number} maxWidth - 最大宽度
 * @param {number} maxHeight - 最大高度
 * @param {number} quality - JPEG质量 0-1
 * @param {function} callback - 回调函数，接收压缩后的base64字符串
 */
function compressImage(file, maxWidth, maxHeight, quality, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            // 等比缩放
            if (width > maxWidth) {
                height = Math.round(height * maxWidth / width);
                width = maxWidth;
            }
            if (height > maxHeight) {
                width = Math.round(width * maxHeight / height);
                height = maxHeight;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            // 转为JPEG base64（JPEG比PNG体积小很多）
            const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            callback(compressedBase64);
        };
        img.src = e.target.result;
    };
    reader.onerror = function () {
        // 如果压缩失败，退回原始文件读取
        const fallback = new FileReader();
        fallback.onload = function (e2) { callback(e2.target.result); };
        fallback.readAsDataURL(file);
    };
    reader.readAsDataURL(file);
}

/**
 * 获取服务器同步配置
 */
function getServerConfig() {
    try {
        const config = localStorage.getItem(SERVER_CONFIG_KEY);
        return config ? JSON.parse(config) : null;
    } catch (e) {
        return null;
    }
}

/**
 * 获取服务器URL
 */
function getServerUrl() {
    const config = getServerConfig();
    if (config && config.serverUrl) {
        return config.serverUrl.replace(/\/+$/, '');
    }
    // 自动检测是否在本地服务器环境下运行
    if (window.location.origin && !window.location.origin.startsWith('file://')) {
        return window.location.origin.replace(/\/+$/, '');
    }
    return null;
}

/**
 * 保存服务器同步配置
 */
function saveServerConfig(serverUrl) {
    localStorage.setItem(SERVER_CONFIG_KEY, JSON.stringify({
        serverUrl: serverUrl
    }));
}

/**
 * 服务器同步 - 上传单个数据到服务器
 * @param {string} key - 数据键名
 * @param {*} value - 数据值
 */
function serverSyncUpload(key, value) {
    const serverUrl = getServerUrl();
    if (!serverUrl) return;

    try {
        var xhr = new XMLHttpRequest();
        xhr.open('PUT', serverUrl + '/api/data/' + encodeURIComponent(key), true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onload = function () {
            if (xhr.status === 200) {
                console.log('服务器同步成功:', key);
            } else {
                console.warn('服务器同步失败:', xhr.status, xhr.responseText);
            }
        };
        xhr.onerror = function () {
            console.warn('服务器同步网络错误');
        };
        xhr.send(JSON.stringify({ value: typeof value === 'string' ? value : JSON.stringify(value) }));
    } catch (e) {
        console.warn('服务器同步异常:', e);
    }
}

/**
 * 服务器同步 - 从服务器下载单个数据
 * @param {string} key - 数据键名
 * @param {function} callback - 回调函数，接收数据值
 */
function serverSyncDownload(key, callback) {
    const serverUrl = getServerUrl();
    if (!serverUrl) {
        callback(null);
        return;
    }

    try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', serverUrl + '/api/data/' + encodeURIComponent(key), true);
        xhr.onload = function () {
            if (xhr.status === 200) {
                try {
                    var resp = JSON.parse(xhr.responseText);
                    callback(resp.value);
                } catch (e) {
                    callback(null);
                }
            } else {
                callback(null);
            }
        };
        xhr.onerror = function () { callback(null); };
        xhr.send();
    } catch (e) {
        callback(null);
    }
}

/**
 * 从服务器恢复所有数据到localStorage
 */
function serverRestoreAll(callback) {
    const serverUrl = getServerUrl();
    if (!serverUrl) {
        if (callback) callback();
        return;
    }

    try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', serverUrl + '/api/data', true);
        xhr.onload = function () {
            if (xhr.status === 200) {
                try {
                    var allData = JSON.parse(xhr.responseText);
                    var count = 0;
                    for (var key in allData) {
                        if (allData.hasOwnProperty(key)) {
                            try {
                                var parsed = JSON.parse(allData[key]);
                                localStorage.setItem(key, JSON.stringify(parsed));
                            } catch (e) {
                                localStorage.setItem(key, allData[key]);
                            }
                            count++;
                        }
                    }
                    console.log('从服务器恢复 ' + count + ' 条数据');
                } catch (e) {
                    console.warn('解析服务器数据失败:', e);
                }
            }
            if (callback) callback();
        };
        xhr.onerror = function () {
            console.warn('服务器连接失败，使用本地数据');
            if (callback) callback();
        };
        xhr.send();
    } catch (e) {
        console.warn('服务器同步异常:', e);
        if (callback) callback();
    }
}

/**
 * 生成唯一ID
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * 安全读取localStorage
 * @param {string} key - 键名
 * @param {*} defaultVal - 默认值
 */
function getData(key, defaultVal) {
    try {
        const data = localStorage.getItem(key);
        if (data === null || data === undefined) {
            return defaultVal;
        }
        // 尝试解析JSON，如果失败则返回原始字符串
        try {
            return JSON.parse(data);
        } catch (e) {
            return data;
        }
    } catch (e) {
        console.error('读取localStorage失败:', e);
        return defaultVal;
    }
}

/**
 * 保存到localStorage
 * @param {string} key - 键名
 * @param {*} val - 要保存的值
 */
function setData(key, val) {
    try {
        if (typeof val === 'object') {
            localStorage.setItem(key, JSON.stringify(val));
        } else {
            localStorage.setItem(key, val);
        }
        // 广播到其他页面（用户端实时更新）
        try {
            syncChannel.postMessage({ key: key, value: val, timestamp: Date.now() });
        } catch (e) {
            // 广播失败不影响主流程
        }
        // 服务器同步（跨设备数据同步）
        serverSyncUpload(key, val);
    } catch (e) {
        console.error('保存到localStorage失败:', e);
        showToast('保存失败，请检查存储空间', 'error');
    }
}

/**
 * 显示提示消息
 * @param {string} msg - 消息内容
 * @param {string} type - 类型：success/error/info
 */
function showToast(msg, type) {
    // 移除已有的toast
    const existingToast = document.querySelector('.admin-toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'admin-toast';
    toast.textContent = msg;

    // 根据类型设置样式
    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        info: '#2196F3'
    };
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 24px;
        background: ${colors[type] || colors.info};
        color: #fff;
        border-radius: 8px;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideInRight 0.3s ease;
        max-width: 350px;
        word-wrap: break-word;
    `;

    document.body.appendChild(toast);

    // 3秒后自动移除
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===================== 1. AI助手形象设置 =====================

/**
 * 加载AI助手设置
 */
function loadAISettings() {
    const aiNameEl = document.getElementById('ai-name');
    const avatarPreviewEl = document.getElementById('avatar-preview');

    const aiName = getData('aiName', '安工小梁');
    const aiAvatar = getData('aiAvatar', '');

    if (aiNameEl) {
        aiNameEl.value = aiName;
    }

    if (avatarPreviewEl) {
        if (aiAvatar) {
            avatarPreviewEl.innerHTML = `<img src="${aiAvatar}" alt="AI头像" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        } else {
            // 默认占位SVG头像
            avatarPreviewEl.innerHTML = `
                <svg viewBox="0 0 100 100" style="width:100%;height:100%;">
                    <circle cx="50" cy="50" r="50" fill="#e0e0e0"/>
                    <circle cx="50" cy="40" r="18" fill="#bdbdbd"/>
                    <ellipse cx="50" cy="75" rx="30" ry="18" fill="#bdbdbd"/>
                </svg>
            `;
        }
    }
}

/**
 * 保存AI名称设置
 */
function saveAISettings() {
    const aiNameEl = document.getElementById('ai-name');
    if (!aiNameEl) return;

    const name = aiNameEl.value.trim();
    if (!name) {
        showToast('请输入AI名称', 'error');
        return;
    }

    setData('aiName', name);
    showToast('AI名称保存成功', 'success');
}

/**
 * 上传头像
 * @param {HTMLInputElement} input - 文件上传input元素
 */
function uploadAvatar(input) {
    const file = input.files && input.files[0];
    if (!file) return;

    // 检查文件类型
    if (!file.type.match('image.*')) {
        showToast('请选择图片文件', 'error');
        return;
    }

    compressImage(file, 200, 200, 0.8, function (compressedBase64) {
        setData('aiAvatar', compressedBase64);

        // 预览显示
        const avatarPreviewEl = document.getElementById('avatar-preview');
        if (avatarPreviewEl) {
            avatarPreviewEl.innerHTML = `<img src="${compressedBase64}" alt="AI头像" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        }

        showToast('头像上传成功', 'success');
    });

    // 重置input，允许重复上传同一文件
    input.value = '';
}

// ===================== 2. AI问答知识库管理 =====================

/**
 * 加载知识库列表
 */
function loadKnowledgeBase() {
    const tableBody = document.querySelector('#knowledge-table tbody');
    if (!tableBody) return;

    const knowledgeBase = getData('knowledgeBase', []);

    if (knowledgeBase.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;padding:30px;">暂无问答数据，请添加</td></tr>';
        return;
    }

    tableBody.innerHTML = knowledgeBase.map(item => `
        <tr>
            <td><input type="checkbox" class="knowledge-checkbox" value="${item.id}"></td>
            <td>${escapeHtml(item.keywords || '')}</td>
            <td>${escapeHtml(item.reply || '')}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editKnowledge('${item.id}')">编辑</button>
                <button class="btn btn-sm btn-danger" onclick="deleteKnowledge('${item.id}')">删除</button>
            </td>
        </tr>
    `).join('');

    // 更新全选复选框状态
    const selectAllCheckbox = document.getElementById('select-all-knowledge');
    if (selectAllCheckbox) {
        selectAllCheckbox.checked = false;
    }
}

/**
 * 新增问答
 */
function addKnowledge() {
    const keywordsEl = document.getElementById('knowledge-keywords');
    const replyEl = document.getElementById('knowledge-reply');

    if (!keywordsEl || !replyEl) return;

    const keywords = keywordsEl.value.trim();
    const reply = replyEl.value.trim();

    if (!keywords) {
        showToast('请输入关键词', 'error');
        return;
    }
    if (!reply) {
        showToast('请输入回复内容', 'error');
        return;
    }

    const knowledgeBase = getData('knowledgeBase', []);

    const newItem = {
        id: generateId(),
        keywords: keywords,
        reply: reply
    };

    knowledgeBase.push(newItem);
    setData('knowledgeBase', knowledgeBase);

    // 清空表单
    keywordsEl.value = '';
    replyEl.value = '';

    loadKnowledgeBase();
    showToast('问答添加成功', 'success');
}

/**
 * 编辑问答
 * @param {string} id - 问答ID
 */
function editKnowledge(id) {
    const knowledgeBase = getData('knowledgeBase', []);
    const item = knowledgeBase.find(item => item.id === id);
    if (!item) {
        showToast('未找到该问答', 'error');
        return;
    }

    // 创建编辑弹窗
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); z-index: 9999;
        display: flex; align-items: center; justify-content: center;
    `;

    overlay.innerHTML = `
        <div class="modal-content" style="
            background: #fff; border-radius: 12px; padding: 30px;
            width: 90%; max-width: 500px; max-height: 80vh; overflow-y: auto;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        ">
            <h3 style="margin:0 0 20px;color:#333;">编辑问答</h3>
            <div style="margin-bottom:15px;">
                <label style="display:block;margin-bottom:5px;font-weight:500;color:#555;">关键词（多个用逗号分隔）</label>
                <input type="text" id="edit-knowledge-keywords" value="${escapeHtml(item.keywords)}"
                    style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box;">
            </div>
            <div style="margin-bottom:20px;">
                <label style="display:block;margin-bottom:5px;font-weight:500;color:#555;">回复内容</label>
                <textarea id="edit-knowledge-reply" rows="4"
                    style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;">${escapeHtml(item.reply)}</textarea>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
                <button onclick="this.closest('.modal-overlay').remove()"
                    style="padding:8px 20px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer;">取消</button>
                <button onclick="saveEditKnowledge('${id}')"
                    style="padding:8px 20px;border:none;border-radius:6px;background:#4A90D9;color:#fff;cursor:pointer;">保存</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
}

/**
 * 保存编辑后的问答
 * @param {string} id - 问答ID
 */
function saveEditKnowledge(id) {
    const keywordsEl = document.getElementById('edit-knowledge-keywords');
    const replyEl = document.getElementById('edit-knowledge-reply');

    if (!keywordsEl || !replyEl) return;

    const keywords = keywordsEl.value.trim();
    const reply = replyEl.value.trim();

    if (!keywords) {
        showToast('请输入关键词', 'error');
        return;
    }
    if (!reply) {
        showToast('请输入回复内容', 'error');
        return;
    }

    const knowledgeBase = getData('knowledgeBase', []);
    const index = knowledgeBase.findIndex(item => item.id === id);
    if (index === -1) {
        showToast('未找到该问答', 'error');
        return;
    }

    knowledgeBase[index].keywords = keywords;
    knowledgeBase[index].reply = reply;
    setData('knowledgeBase', knowledgeBase);

    // 关闭弹窗
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) overlay.remove();

    loadKnowledgeBase();
    showToast('问答编辑成功', 'success');
}

/**
 * 删除单条问答
 * @param {string} id - 问答ID
 */
function deleteKnowledge(id) {
    if (!confirm('确定要删除该问答吗？')) return;

    let knowledgeBase = getData('knowledgeBase', []);
    knowledgeBase = knowledgeBase.filter(item => item.id !== id);
    setData('knowledgeBase', knowledgeBase);

    loadKnowledgeBase();
    showToast('问答已删除', 'success');
}

/**
 * 批量删除选中的问答
 */
function batchDeleteKnowledge() {
    const checkboxes = document.querySelectorAll('.knowledge-checkbox:checked');
    if (checkboxes.length === 0) {
        showToast('请先选择要删除的问答', 'error');
        return;
    }

    if (!confirm(`确定要删除选中的 ${checkboxes.length} 条问答吗？`)) return;

    const ids = new Set(Array.from(checkboxes).map(cb => cb.value));
    let knowledgeBase = getData('knowledgeBase', []);
    knowledgeBase = knowledgeBase.filter(item => !ids.has(item.id));
    setData('knowledgeBase', knowledgeBase);

    loadKnowledgeBase();
    showToast(`已删除 ${ids.size} 条问答`, 'success');
}

/**
 * 全选/取消全选知识库复选框
 */
function toggleSelectAllKnowledge() {
    const selectAll = document.getElementById('select-all-knowledge');
    const checkboxes = document.querySelectorAll('.knowledge-checkbox');
    checkboxes.forEach(cb => {
        cb.checked = selectAll.checked;
    });
}

/**
 * AI调试 - 测试匹配逻辑
 */
function testAI() {
    const testInput = document.getElementById('test-ai-input');
    const resultEl = document.getElementById('test-ai-result');
    if (!testInput || !resultEl) return;

    const question = testInput.value.trim();
    if (!question) {
        resultEl.innerHTML = '<span style="color:#999;">请输入测试问题</span>';
        return;
    }

    const knowledgeBase = getData('knowledgeBase', []);
    const result = matchReply(question, knowledgeBase);

    resultEl.innerHTML = `
        <div style="margin-bottom:8px;color:#666;">
            <strong>你的问题：</strong>${escapeHtml(question)}
        </div>
        <div style="color:#333;">
            <strong>AI回复：</strong>${escapeHtml(result)}
        </div>
    `;
}

/**
 * 匹配回复逻辑
 * @param {string} question - 用户问题
 * @param {Array} knowledgeBase - 知识库数组
 * @returns {string} 匹配到的回复
 */
function matchReply(question, knowledgeBase) {
    if (!question || !knowledgeBase || knowledgeBase.length === 0) {
        return '换个问题试试吧，这个功能有点复杂，会通知小梁学长进行更新内容';
    }

    const lowerQuestion = question.toLowerCase();

    for (const item of knowledgeBase) {
        if (!item.keywords) continue;
        const keywords = item.keywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k);
        for (const keyword of keywords) {
            if (keyword && lowerQuestion.includes(keyword)) {
                return item.reply;
            }
        }
    }

    return '换个问题试试吧，这个功能有点复杂，会通知小梁学长进行更新内容';
}

// ===================== 3. 五大功能页面图文管理 =====================

/**
 * 加载页面图文内容
 * @param {string} pageKey - 页面键名
 */
function loadPageContent(pageKey) {
    const container = document.querySelector(`#${pageKey}-content`);
    if (!container) return;

    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });

    // 渲染文本列表
    renderPageTexts(pageKey, data.texts || []);
    // 渲染图片列表
    renderPageImages(pageKey, data.images || []);
}

/**
 * 渲染页面文本列表
 * @param {string} pageKey - 页面键名
 * @param {Array} texts - 文本数组
 */
function renderPageTexts(pageKey, texts) {
    const textListEl = document.querySelector(`#${pageKey}-content .text-list`);
    if (!textListEl) return;

    if (!texts || texts.length === 0) {
        textListEl.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">暂无文本内容</div>';
        return;
    }

    textListEl.innerHTML = texts.map(item => `
        <div class="text-item" style="
            display:flex;align-items:flex-start;gap:10px;
            padding:12px;margin-bottom:8px;
            background:#f8f9fa;border-radius:8px;
        ">
            <div style="flex:1;word-break:break-all;white-space:pre-wrap;">${escapeHtml(item.content)}</div>
            <div style="display:flex;gap:5px;flex-shrink:0;">
                <button class="btn btn-sm btn-primary" onclick="editPageText('${pageKey}','${item.id}')">编辑</button>
                <button class="btn btn-sm btn-danger" onclick="deletePageText('${pageKey}','${item.id}')">删除</button>
            </div>
        </div>
    `).join('');
}

/**
 * 渲染页面图片列表
 * @param {string} pageKey - 页面键名
 * @param {Array} images - 图片数组
 */
function renderPageImages(pageKey, images) {
    const imageListEl = document.querySelector(`#${pageKey}-content .image-list`);
    if (!imageListEl) return;

    if (!images || images.length === 0) {
        imageListEl.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">暂无图片</div>';
        return;
    }

    // 按order排序
    const sorted = [...images].sort((a, b) => (a.order || 0) - (b.order || 0));

    imageListEl.innerHTML = sorted.map((item, index) => `
        <div class="image-item" data-id="${item.id}" style="
            display:inline-block;position:relative;margin:8px;
            width:150px;height:150px;border-radius:8px;overflow:hidden;
            box-shadow:0 2px 8px rgba(0,0,0,0.1);
        ">
            <img src="${item.src}" alt="页面图片" style="width:100%;height:100%;object-fit:cover;">
            <div style="
                position:absolute;top:0;left:0;right:0;
                background:rgba(0,0,0,0.5);color:#fff;
                padding:2px 6px;font-size:12px;
            ">#${index + 1}</div>
            <button onclick="deletePageImage('${pageKey}','${item.id}')" style="
                position:absolute;top:2px;right:2px;
                width:24px;height:24px;border:none;border-radius:50%;
                background:rgba(255,0,0,0.7);color:#fff;
                cursor:pointer;font-size:14px;line-height:24px;text-align:center;
            ">×</button>
            <div style="
                position:absolute;bottom:0;left:0;right:0;
                display:flex;gap:2px;
            ">
                <button onclick="moveImage('${pageKey}','${item.id}','up')" style="
                    flex:1;border:none;background:rgba(0,0,0,0.5);color:#fff;
                    cursor:pointer;font-size:12px;padding:2px;
                " ${index === 0 ? 'disabled style="flex:1;border:none;background:rgba(0,0,0,0.2);color:#999;font-size:12px;padding:2px;"' : ''}>▲</button>
                <button onclick="moveImage('${pageKey}','${item.id}','down')" style="
                    flex:1;border:none;background:rgba(0,0,0,0.5);color:#fff;
                    cursor:pointer;font-size:12px;padding:2px;
                " ${index === sorted.length - 1 ? 'disabled style="flex:1;border:none;background:rgba(0,0,0,0.2);color:#999;font-size:12px;padding:2px;"' : ''}>▼</button>
            </div>
        </div>
    `).join('');
}

/**
 * 新增页面文本
 * @param {string} pageKey - 页面键名
 */
function addPageText(pageKey) {
    const textarea = document.querySelector(`#${pageKey}-content .text-input`);
    if (!textarea) return;

    const content = textarea.value.trim();
    if (!content) {
        showToast('请输入文本内容', 'error');
        return;
    }

    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    if (!data.texts) data.texts = [];

    data.texts.push({
        id: generateId(),
        content: content
    });

    setData(`pageContent_${pageKey}`, data);

    textarea.value = '';
    renderPageTexts(pageKey, data.texts);
    showToast('文本添加成功', 'success');
}

/**
 * 编辑页面文本
 * @param {string} pageKey - 页面键名
 * @param {string} id - 文本ID
 */
function editPageText(pageKey, id) {
    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    const texts = data.texts || [];
    const item = texts.find(t => t.id === id);
    if (!item) {
        showToast('未找到该文本', 'error');
        return;
    }

    // 创建编辑弹窗
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); z-index: 9999;
        display: flex; align-items: center; justify-content: center;
    `;

    overlay.innerHTML = `
        <div class="modal-content" style="
            background: #fff; border-radius: 12px; padding: 30px;
            width: 90%; max-width: 500px; box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        ">
            <h3 style="margin:0 0 20px;color:#333;">编辑文本</h3>
            <textarea id="edit-page-text" rows="5" style="
                width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;
                font-size:14px;resize:vertical;box-sizing:border-box;
            ">${escapeHtml(item.content)}</textarea>
            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;">
                <button onclick="this.closest('.modal-overlay').remove()"
                    style="padding:8px 20px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer;">取消</button>
                <button onclick="saveEditPageText('${pageKey}','${id}')"
                    style="padding:8px 20px;border:none;border-radius:6px;background:#4A90D9;color:#fff;cursor:pointer;">保存</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
}

/**
 * 保存编辑后的页面文本
 * @param {string} pageKey - 页面键名
 * @param {string} id - 文本ID
 */
function saveEditPageText(pageKey, id) {
    const textarea = document.getElementById('edit-page-text');
    if (!textarea) return;

    const content = textarea.value.trim();
    if (!content) {
        showToast('请输入文本内容', 'error');
        return;
    }

    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    const texts = data.texts || [];
    const index = texts.findIndex(t => t.id === id);
    if (index === -1) {
        showToast('未找到该文本', 'error');
        return;
    }

    texts[index].content = content;
    data.texts = texts;
    setData(`pageContent_${pageKey}`, data);

    // 关闭弹窗
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) overlay.remove();

    renderPageTexts(pageKey, texts);
    showToast('文本编辑成功', 'success');
}

/**
 * 删除页面文本
 * @param {string} pageKey - 页面键名
 * @param {string} id - 文本ID
 */
function deletePageText(pageKey, id) {
    if (!confirm('确定要删除该文本吗？')) return;

    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    const texts = (data.texts || []).filter(t => t.id !== id);
    data.texts = texts;
    setData(`pageContent_${pageKey}`, data);

    renderPageTexts(pageKey, texts);
    showToast('文本已删除', 'success');
}

/**
 * 上传页面图片
 * @param {string} pageKey - 页面键名
 * @param {HTMLInputElement} file - 文件上传input元素
 */
function uploadPageImage(pageKey, file) {
    if (!file || !file.files || !file.files[0]) return;

    const fileObj = file.files[0];
    if (!fileObj.type.match('image.*')) {
        showToast('请选择图片文件', 'error');
        return;
    }

    compressImage(fileObj, 800, 600, 0.85, function (compressedBase64) {
        const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
        if (!data.images) data.images = [];

        const maxOrder = data.images.reduce((max, img) => Math.max(max, img.order || 0), -1);

        data.images.push({
            id: generateId(),
            src: compressedBase64,
            order: maxOrder + 1
        });

        setData(`pageContent_${pageKey}`, data);
        renderPageImages(pageKey, data.images);
        showToast('图片上传成功', 'success');
    });

    // 重置input，允许重复上传同一文件
    file.value = '';
}

/**
 * 删除页面图片
 * @param {string} pageKey - 页面键名
 * @param {string} id - 图片ID
 */
function deletePageImage(pageKey, id) {
    if (!confirm('确定要删除该图片吗？')) return;

    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    data.images = (data.images || []).filter(img => img.id !== id);
    setData(`pageContent_${pageKey}`, data);

    renderPageImages(pageKey, data.images);
    showToast('图片已删除', 'success');
}

/**
 * 移动图片顺序
 * @param {string} pageKey - 页面键名
 * @param {string} id - 图片ID
 * @param {string} direction - 方向：up/down
 */
function moveImage(pageKey, id, direction) {
    const data = getData(`pageContent_${pageKey}`, { texts: [], images: [] });
    let images = data.images || [];

    // 按order排序
    images.sort((a, b) => (a.order || 0) - (b.order || 0));

    const index = images.findIndex(img => img.id === id);
    if (index === -1) return;

    if (direction === 'up' && index > 0) {
        // 交换order值
        const tempOrder = images[index].order;
        images[index].order = images[index - 1].order;
        images[index - 1].order = tempOrder;
    } else if (direction === 'down' && index < images.length - 1) {
        const tempOrder = images[index].order;
        images[index].order = images[index + 1].order;
        images[index + 1].order = tempOrder;
    } else {
        return;
    }

    data.images = images;
    setData(`pageContent_${pageKey}`, data);
    renderPageImages(pageKey, images);
}

// ===================== 4. 公告通知管理 =====================

/**
 * 加载公告列表
 */
function loadAnnouncements() {
    const tableBody = document.querySelector('#announcement-table tbody');
    if (!tableBody) return;

    const announcements = getData('announcements', []);

    if (announcements.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#999;padding:30px;">暂无公告通知</td></tr>';
        return;
    }

    // 按置顶和日期排序
    const sorted = [...announcements].sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.date) - new Date(a.date);
    });

    tableBody.innerHTML = sorted.map(item => `
        <tr>
            <td>${item.isPinned ? '📌 ' : ''}${escapeHtml(item.title)}</td>
            <td>${escapeHtml(item.content)}</td>
            <td>${item.date || ''}</td>
            <td>${item.isPinned ? '是' : '否'}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editAnnouncement('${item.id}')">编辑</button>
                <button class="btn btn-sm btn-danger" onclick="deleteAnnouncement('${item.id}')">删除</button>
            </td>
        </tr>
    `).join('');
}

/**
 * 新增公告
 */
function addAnnouncement() {
    const titleEl = document.getElementById('announcement-title');
    const contentEl = document.getElementById('announcement-content');
    const isPinnedEl = document.getElementById('announcement-pinned');

    if (!titleEl || !contentEl) return;

    const title = titleEl.value.trim();
    const content = contentEl.value.trim();
    const isPinned = isPinnedEl ? isPinnedEl.checked : false;

    if (!title) {
        showToast('请输入公告标题', 'error');
        return;
    }
    if (!content) {
        showToast('请输入公告内容', 'error');
        return;
    }

    const announcements = getData('announcements', []);

    announcements.push({
        id: generateId(),
        title: title,
        content: content,
        isPinned: isPinned,
        date: new Date().toLocaleDateString('zh-CN')
    });

    setData('announcements', announcements);

    // 清空表单
    titleEl.value = '';
    contentEl.value = '';
    if (isPinnedEl) isPinnedEl.checked = false;

    loadAnnouncements();
    showToast('公告添加成功', 'success');
}

/**
 * 编辑公告
 * @param {string} id - 公告ID
 */
function editAnnouncement(id) {
    const announcements = getData('announcements', []);
    const item = announcements.find(a => a.id === id);
    if (!item) {
        showToast('未找到该公告', 'error');
        return;
    }

    // 创建编辑弹窗
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); z-index: 9999;
        display: flex; align-items: center; justify-content: center;
    `;

    overlay.innerHTML = `
        <div class="modal-content" style="
            background: #fff; border-radius: 12px; padding: 30px;
            width: 90%; max-width: 500px; max-height: 80vh; overflow-y: auto;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        ">
            <h3 style="margin:0 0 20px;color:#333;">编辑公告</h3>
            <div style="margin-bottom:15px;">
                <label style="display:block;margin-bottom:5px;font-weight:500;color:#555;">标题</label>
                <input type="text" id="edit-announcement-title" value="${escapeHtml(item.title)}"
                    style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;box-sizing:border-box;">
            </div>
            <div style="margin-bottom:15px;">
                <label style="display:block;margin-bottom:5px;font-weight:500;color:#555;">内容</label>
                <textarea id="edit-announcement-content" rows="4"
                    style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;">${escapeHtml(item.content)}</textarea>
            </div>
            <div style="margin-bottom:20px;">
                <label>
                    <input type="checkbox" id="edit-announcement-pinned" ${item.isPinned ? 'checked' : ''}>
                    <span style="font-weight:500;color:#555;">置顶显示</span>
                </label>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
                <button onclick="this.closest('.modal-overlay').remove()"
                    style="padding:8px 20px;border:1px solid #ddd;border-radius:6px;background:#fff;cursor:pointer;">取消</button>
                <button onclick="saveEditAnnouncement('${id}')"
                    style="padding:8px 20px;border:none;border-radius:6px;background:#4A90D9;color:#fff;cursor:pointer;">保存</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
}

/**
 * 保存编辑后的公告
 * @param {string} id - 公告ID
 */
function saveEditAnnouncement(id) {
    const titleEl = document.getElementById('edit-announcement-title');
    const contentEl = document.getElementById('edit-announcement-content');
    const isPinnedEl = document.getElementById('edit-announcement-pinned');

    if (!titleEl || !contentEl) return;

    const title = titleEl.value.trim();
    const content = contentEl.value.trim();
    const isPinned = isPinnedEl ? isPinnedEl.checked : false;

    if (!title) {
        showToast('请输入公告标题', 'error');
        return;
    }
    if (!content) {
        showToast('请输入公告内容', 'error');
        return;
    }

    const announcements = getData('announcements', []);
    const index = announcements.findIndex(a => a.id === id);
    if (index === -1) {
        showToast('未找到该公告', 'error');
        return;
    }

    announcements[index].title = title;
    announcements[index].content = content;
    announcements[index].isPinned = isPinned;
    setData('announcements', announcements);

    // 关闭弹窗
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) overlay.remove();

    loadAnnouncements();
    showToast('公告编辑成功', 'success');
}

/**
 * 删除公告
 * @param {string} id - 公告ID
 */
function deleteAnnouncement(id) {
    if (!confirm('确定要删除该公告吗？')) return;

    let announcements = getData('announcements', []);
    announcements = announcements.filter(a => a.id !== id);
    setData('announcements', announcements);

    loadAnnouncements();
    showToast('公告已删除', 'success');
}

// ===================== 5. 分享工具 =====================

let qrCodeInstance = null;

/**
 * 获取分享URL（优先使用部署地址，回退到当前页面URL）
 * 确保手机端扫码和链接可以正常访问
 */
function getShareUrl() {
    const deployUrl = getData('deployUrl', '');
    if (deployUrl) {
        // 确保不以/结尾
        return deployUrl.replace(/\/+$/, '');
    }
    // 回退到当前页面URL
    return window.location.href;
}

/**
 * 保存部署地址
 */
function saveDeployUrl() {
    const input = document.getElementById('deployUrl');
    if (!input) return;

    const url = input.value.trim();
    if (!url) {
        showToast('请输入部署地址', 'error');
        return;
    }

    // 验证URL格式
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        showToast('请输入以 http:// 或 https:// 开头的完整网址', 'error');
        return;
    }

    setData('deployUrl', url);
    loadShareSettings();
    showToast('部署地址保存成功！二维码和链接将使用此地址', 'success');
}

/**
 * 加载分享设置
 */
function loadShareSettings() {
    const deployUrlInput = document.getElementById('deployUrl');
    const siteLinkInput = document.getElementById('siteLink');

    const deployUrl = getData('deployUrl', '');
    if (deployUrlInput && deployUrl) {
        deployUrlInput.value = deployUrl;
    }

    // 更新链接显示
    if (siteLinkInput) {
        if (deployUrl) {
            siteLinkInput.value = deployUrl;
        } else {
            // 如果未设置部署地址，检测是否在本地服务器运行或已部署到公网服务
            const currentUrl = window.location.href;
            const urlObj = new URL(currentUrl);
            if (currentUrl.startsWith('http://localhost') || currentUrl.startsWith('http://127.0.0.1')) {
                // 提取协议和主机部分，拼接根路径
                siteLinkInput.value = urlObj.origin + '/';
            } else if (currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1') || currentUrl.startsWith('http://')) {
                // 已部署到公网，自动使用当前URL
                siteLinkInput.value = urlObj.origin + '/';
            } else {
                siteLinkInput.value = '请先设置部署地址';
            }
        }
    }

    // 加载服务器同步配置
    loadServerSettings();
}

/**
 * 保存服务器同步配置
 */
function saveServerSettings() {
    const serverUrl = document.getElementById('serverUrl').value.trim();

    if (!serverUrl) {
        showToast('请输入服务器地址', 'error');
        return;
    }

    // 验证URL格式
    if (!serverUrl.startsWith('http://') && !serverUrl.startsWith('https://')) {
        showToast('请输入以 http:// 或 https:// 开头的完整网址', 'error');
        return;
    }

    saveServerConfig(serverUrl);

    // 保存后测试连接
    testServerConnection();

    // 同步当前所有数据到服务器
    serverSyncAllData();
    showToast('服务器配置保存成功，数据已上传', 'success');
}

/**
 * 加载服务器同步配置到界面
 */
function loadServerSettings() {
    const config = getServerConfig();
    const serverUrlEl = document.getElementById('serverUrl');

    if (config && config.serverUrl) {
        if (serverUrlEl) serverUrlEl.value = config.serverUrl;
        const statusEl = document.getElementById('serverStatus');
        if (statusEl) {
            statusEl.innerHTML = '✅ 服务器已配置: ' + config.serverUrl;
        }
    } else {
        // 自动检测当前服务器地址
        const autoUrl = getServerUrl();
        if (autoUrl && serverUrlEl) {
            serverUrlEl.value = autoUrl;
            // 自动保存服务器配置（无需手动点击保存）
            saveServerConfig(autoUrl);
            const statusEl = document.getElementById('serverStatus');
            if (statusEl) {
                statusEl.innerHTML = '✅ 已自动连接服务器: ' + autoUrl;
            }
            // 自动测试连接并上传数据
            setTimeout(function () {
                testServerConnection();
                serverSyncAllData(true);
            }, 500);
        }
    }
}

/**
 * 测试服务器连接
 * @param {boolean} silent - 静默模式，不弹出提示
 */
function testServerConnection(silent) {
    const statusEl = document.getElementById('serverStatus');
    if (!statusEl) return;

    const serverUrl = document.getElementById('serverUrl').value.trim();

    if (!serverUrl) {
        statusEl.innerHTML = '❌ 请先填写服务器地址';
        return;
    }

    if (!serverUrl.startsWith('http://') && !serverUrl.startsWith('https://')) {
        statusEl.innerHTML = '❌ 服务器地址格式错误，请以 http:// 或 https:// 开头';
        return;
    }

    statusEl.innerHTML = '⏳ 正在测试连接...';

    saveServerConfig(serverUrl);

    try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', serverUrl.replace(/\/+$/, '') + '/api/health', true);
        xhr.timeout = 5000;
        xhr.onload = function () {
            if (xhr.status === 200) {
                statusEl.innerHTML = '✅ 服务器连接成功！跨设备数据同步已就绪。';
                if (!silent) showToast('服务器连接成功', 'success');
            } else {
                statusEl.innerHTML = '❌ 连接失败：HTTP ' + xhr.status;
            }
        };
        xhr.onerror = function () {
            statusEl.innerHTML = '❌ 无法连接到服务器，请确认服务器已启动（运行 server.js）';
        };
        xhr.ontimeout = function () {
            statusEl.innerHTML = '❌ 连接超时，请检查服务器是否已启动';
        };
        xhr.send();
    } catch (e) {
        statusEl.innerHTML = '❌ 连接异常：' + e.message;
    }
}

/**
 * 同步所有数据到服务器（使用批量上传，更高效）
 * @param {boolean} silent - 静默模式，不弹出提示（用于自动同步）
 */
function serverSyncAllData(silent) {
    const serverUrl = getServerUrl();
    if (!serverUrl) {
        if (!silent) showToast('请先配置服务器地址', 'error');
        return;
    }

    const keys = [
        'aiName', 'aiAvatar', 'knowledgeBase', 'announcements',
        'campusCardImage', 'uniformImage', 'reservationCard', 'reservationUniform',
        'pageContent_report-material', 'pageContent_campus-guide', 'pageContent_traffic-route',
        'pageContent_policy-answer', 'pageContent_senior-consult',
        'adminPassword', 'deployUrl'
    ];

    // 收集所有数据
    var payload = {};
    keys.forEach(function (key) {
        const value = getData(key, null);
        if (value !== null) {
            payload[key] = typeof value === 'string' ? value : JSON.stringify(value);
        }
    });

    // 批量上传
    try {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', serverUrl + '/api/data', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onload = function () {
            if (xhr.status === 200) {
                var resp = JSON.parse(xhr.responseText);
                if (!silent) {
                    showToast('已上传 ' + (resp.count || Object.keys(payload).length) + ' 条数据到服务器', 'success');
                }
                console.log('服务器同步完成，已上传 ' + (resp.count || Object.keys(payload).length) + ' 条数据');
            } else {
                if (!silent) showToast('批量上传失败，将尝试逐个上传', 'warning');
                // 逐个上传作为降级
                keys.forEach(function (key) {
                    const value = getData(key, null);
                    if (value !== null) {
                        serverSyncUpload(key, value);
                    }
                });
            }
        };
        xhr.onerror = function () {
            if (!silent) showToast('服务器连接失败，请检查服务器是否已启动', 'error');
        };
        xhr.send(JSON.stringify(payload));
    } catch (e) {
        if (!silent) showToast('上传异常: ' + e.message, 'error');
    }
}

/**
 * 生成二维码
 */
function generateQRCode() {
    const qrContainer = document.getElementById('qrcode-container');
    if (!qrContainer) return;

    const url = getShareUrl();

    // 检查是否设置了部署地址
    const deployUrl = getData('deployUrl', '');
    if (!deployUrl) {
        showToast('请先在"部署地址"中填写网站访问链接', 'error');
        return;
    }

    // 清空容器
    qrContainer.innerHTML = '';

    // 检查QRCode.js是否可用
    if (typeof QRCode === 'undefined') {
        // 动态加载QRCode.js库
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
        script.onload = function () {
            createQRCode(qrContainer, url);
        };
        script.onerror = function () {
            qrContainer.innerHTML = '<div style="color:#999;text-align:center;padding:20px;">二维码库加载失败，请检查网络连接</div>';
            showToast('二维码库加载失败', 'error');
        };
        document.head.appendChild(script);
    } else {
        createQRCode(qrContainer, url);
    }
}

/**
 * 创建二维码实例
 * @param {HTMLElement} container - 容器元素
 * @param {string} url - 链接地址
 */
function createQRCode(container, url) {
    try {
        qrCodeInstance = new QRCode(container, {
            text: url,
            width: 200,
            height: 200,
            colorDark: '#333333',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
        showToast('二维码生成成功，手机扫码即可访问', 'success');
    } catch (e) {
        console.error('二维码生成失败:', e);
        container.innerHTML = '<div style="color:#999;text-align:center;padding:20px;">二维码生成失败</div>';
    }
}

/**
 * 复制链接到剪贴板
 */
function copyLink() {
    const url = getShareUrl();
    const deployUrl = getData('deployUrl', '');
    if (!deployUrl) {
        showToast('请先在"部署地址"中填写网站访问链接', 'error');
        return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            showToast('链接已复制到剪贴板', 'success');
        }).catch(() => {
            fallbackCopyLink(url);
        });
    } else {
        fallbackCopyLink(url);
    }
}

/**
 * 降级方案：使用textarea复制链接
 * @param {string} text - 要复制的文本
 */
function fallbackCopyLink(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showToast('链接已复制到剪贴板', 'success');
    } catch (e) {
        showToast('复制失败，请手动复制', 'error');
    }
    document.body.removeChild(textarea);
}

/**
 * 下载二维码图片
 */
function downloadQRCode() {
    const qrContainer = document.getElementById('qrcode-container');
    if (!qrContainer) return;

    const canvas = qrContainer.querySelector('canvas');
    const img = qrContainer.querySelector('img');

    if (canvas) {
        const link = document.createElement('a');
        link.download = '安阳工学院AI新生指南-二维码.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('二维码下载成功', 'success');
    } else if (img) {
        const link = document.createElement('a');
        link.download = '安阳工学院AI新生指南-二维码.png';
        link.href = img.src;
        link.click();
        showToast('二维码下载成功', 'success');
    } else {
        showToast('请先生成二维码', 'error');
    }
}

// ===================== 6. 账号安全设置 =====================

/**
 * 加载安全设置信息
 */
function loadSecuritySettings() {
    const accountEl = document.getElementById('admin-account');
    const passwordHintEl = document.getElementById('password-hint');

    if (accountEl) {
        accountEl.value = '15993596826';
        accountEl.disabled = true;
    }

    // 显示密码提示信息（不显示实际密码）
    const hasPassword = getData('adminPassword', 'Lyz0605013');
    if (passwordHintEl) {
        passwordHintEl.textContent = '当前密码已设置，为保障安全不显示原文';
    }
}

/**
 * 修改密码
 * @param {string} oldPwd - 旧密码
 * @param {string} newPwd - 新密码
 */
function changePassword(oldPwd, newPwd) {
    if (!oldPwd || !newPwd) {
        showToast('请填写完整信息', 'error');
        return;
    }

    const currentPassword = getData('adminPassword', 'Lyz0605013');

    if (oldPwd !== currentPassword) {
        showToast('旧密码不正确', 'error');
        return;
    }

    if (newPwd.length < 6) {
        showToast('新密码长度不能少于6位', 'error');
        return;
    }

    if (newPwd === oldPwd) {
        showToast('新密码与旧密码相同', 'error');
        return;
    }

    setData('adminPassword', newPwd);
    showToast('密码修改成功', 'success');

    // 清空密码输入框
    const oldPwdEl = document.getElementById('old-password');
    const newPwdEl = document.getElementById('new-password');
    const confirmPwdEl = document.getElementById('confirm-password');
    if (oldPwdEl) oldPwdEl.value = '';
    if (newPwdEl) newPwdEl.value = '';
    if (confirmPwdEl) confirmPwdEl.value = '';
}

/**
 * 处理修改密码表单提交
 */
function handleChangePassword() {
    const oldPwd = document.getElementById('old-password');
    const newPwd = document.getElementById('new-password');
    const confirmPwd = document.getElementById('confirm-password');

    if (!oldPwd || !newPwd || !confirmPwd) return;

    const oldVal = oldPwd.value.trim();
    const newVal = newPwd.value.trim();
    const confirmVal = confirmPwd.value.trim();

    if (!oldVal) {
        showToast('请输入旧密码', 'error');
        return;
    }
    if (!newVal) {
        showToast('请输入新密码', 'error');
        return;
    }
    if (newVal !== confirmVal) {
        showToast('两次输入的密码不一致', 'error');
        return;
    }

    changePassword(oldVal, newVal);
}

// ===================== 辅助函数 =====================

/**
 * HTML转义，防止XSS
 * @param {string} str - 要转义的字符串
 * @returns {string} 转义后的字符串
 */
function escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===================== 7. 预约管理 =====================

/**
 * 加载校园服务信息编辑器
 */
function loadCampusServiceEditor() {
    const container = document.getElementById('campusServiceEditor');
    if (!container) return;

    const defaultServices = [
        { label: '招生办电话', value: '0372-2909888', type: 'normal' },
        { label: '学生处电话', value: '0372-2909889', type: 'normal' },
        { label: '后勤服务中心', value: '0372-2909890', type: 'normal' },
        { label: '校园报警电话', value: '0372-2909110', type: 'danger' }
    ];

    const services = getData('campusServiceInfo', defaultServices);
    renderCampusServiceEditor(services);
}

/**
 * 渲染校园服务信息编辑器
 * @param {Array} services - 服务项目数组
 */
function renderCampusServiceEditor(services) {
    const container = document.getElementById('campusServiceEditor');
    if (!container) return;

    if (!Array.isArray(services)) {
        services = [];
    }

    if (services.length === 0) {
        container.innerHTML = '<div style="color:#999;font-size:13px;">点击"添加服务项目"添加校园服务信息</div>';
        return;
    }

    let html = '';
    services.forEach(function(item, index) {
        const isDanger = item.type === 'danger';
        html += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;background:var(--bg-card);border-radius:var(--radius-md);border:1px solid var(--border-light);">';
        html += '<input type="text" class="form-input service-label" data-index="' + index + '" placeholder="名称（如：招生办电话）" value="' + (item.label || '') + '" style="flex:1;min-width:120px;font-size:13px;padding:6px 10px;">';
        html += '<input type="text" class="form-input service-value" data-index="' + index + '" placeholder="内容（如：0372-2909888）" value="' + (item.value || '') + '" style="flex:1;min-width:120px;font-size:13px;padding:6px 10px;">';
        html += '<label style="font-size:12px;display:flex;align-items:center;gap:4px;white-space:nowrap;">';
        html += '<input type="checkbox" class="service-danger" data-index="' + index + '" ' + (isDanger ? 'checked' : '') + '> 紧急';
        html += '</label>';
        html += '<button onclick="removeCampusServiceItem(' + index + ')" type="button" style="font-size:12px;padding:4px 10px;background:#f44336;color:#fff;border:none;border-radius:4px;cursor:pointer;">删除</button>';
        html += '</div>';
    });

    container.innerHTML = html;
}

/**
 * 添加校园服务信息项
 */
function addCampusServiceItem() {
    const defaultServices = [
        { label: '招生办电话', value: '0372-2909888', type: 'normal' },
        { label: '学生处电话', value: '0372-2909889', type: 'normal' },
        { label: '后勤服务中心', value: '0372-2909890', type: 'normal' },
        { label: '校园报警电话', value: '0372-2909110', type: 'danger' }
    ];

    const services = getData('campusServiceInfo', defaultServices);
    services.push({ label: '', value: '', type: 'normal' });
    renderCampusServiceEditor(services);
}

/**
 * 删除校园服务信息项
 * @param {number} index - 索引
 */
function removeCampusServiceItem(index) {
    const defaultServices = [
        { label: '招生办电话', value: '0372-2909888', type: 'normal' },
        { label: '学生处电话', value: '0372-2909889', type: 'normal' },
        { label: '后勤服务中心', value: '0372-2909890', type: 'normal' },
        { label: '校园报警电话', value: '0372-2909110', type: 'danger' }
    ];

    const services = getData('campusServiceInfo', defaultServices);
    if (Array.isArray(services) && index >= 0 && index < services.length) {
        services.splice(index, 1);
        renderCampusServiceEditor(services);
    }
}

/**
 * 保存校园服务信息
 */
function saveCampusServiceInfo() {
    const container = document.getElementById('campusServiceEditor');
    if (!container) return;

    const labelInputs = container.querySelectorAll('.service-label');
    const valueInputs = container.querySelectorAll('.service-value');
    const dangerInputs = container.querySelectorAll('.service-danger');

    const services = [];
    labelInputs.forEach(function(input, index) {
        const label = input.value.trim();
        const value = valueInputs[index] ? valueInputs[index].value.trim() : '';
        const type = dangerInputs[index] && dangerInputs[index].checked ? 'danger' : 'normal';
        if (label || value) {
            services.push({ label: label, value: value, type: type });
        }
    });

    setData('campusServiceInfo', services);
    showToast('校园服务信息保存成功', 'success');
}

/**
 * 上传校园卡图片
 * @param {HTMLInputElement} input - 文件上传input元素
 */
function uploadCampusCardImage(input) {
    const file = input.files && input.files[0];
    if (!file) return;

    if (!file.type.match('image.*')) {
        showToast('请选择图片文件', 'error');
        return;
    }

    compressImage(file, 400, 400, 0.8, function (compressedBase64) {
        setData('campusCardImage', compressedBase64);
        showToast('校园卡图片上传成功', 'success');
    });
}

/**
 * 上传军训服图片
 * @param {HTMLInputElement} input - 文件上传input元素
 */
function uploadUniformImage(input) {
    const file = input.files && input.files[0];
    if (!file) return;

    if (!file.type.match('image.*')) {
        showToast('请选择图片文件', 'error');
        return;
    }

    compressImage(file, 400, 400, 0.8, function (compressedBase64) {
        setData('uniformImage', compressedBase64);
        showToast('军训服图片上传成功', 'success');
    });
}

/**
 * 加载预约管理数据
 */
function loadReservations() {
    // 加载校园服务信息编辑器
    loadCampusServiceEditor();

    const cardReservations = getData('reservationCard', []);
    const uniformReservations = getData('reservationUniform', []);

    // 加载图片预览
    const campusCardImg = getData('campusCardImage', '');
    const uniformImg = getData('uniformImage', '');

    const cardPreview = document.getElementById('campusCardPreview');
    const uniformPreview = document.getElementById('uniformPreview');

    if (cardPreview) {
        if (campusCardImg) {
            cardPreview.innerHTML = '<img src="' + campusCardImg + '" alt="校园卡" style="width:100%;height:100%;object-fit:contain;">';
        } else {
            cardPreview.innerHTML = '<span style="color:#999;font-size:12px;">暂无图片</span>';
        }
    }

    if (uniformPreview) {
        if (uniformImg) {
            uniformPreview.innerHTML = '<img src="' + uniformImg + '" alt="军训服" style="width:100%;height:100%;object-fit:contain;">';
        } else {
            uniformPreview.innerHTML = '<span style="color:#999;font-size:12px;">暂无图片</span>';
        }
    }

    // 统计
    const activeCard = cardReservations.filter(r => r.status === 'active').length;
    const activeUniform = uniformReservations.filter(r => r.status === 'active').length;
    const cancelled = cardReservations.filter(r => r.status === 'cancelled').length +
                      uniformReservations.filter(r => r.status === 'cancelled').length;

    const cardCountEl = document.getElementById('cardReservationCount');
    const uniformCountEl = document.getElementById('uniformReservationCount');
    const cancelledCountEl = document.getElementById('cancelledReservationCount');

    if (cardCountEl) cardCountEl.textContent = activeCard;
    if (uniformCountEl) uniformCountEl.textContent = activeUniform;
    if (cancelledCountEl) cancelledCountEl.textContent = cancelled;

    // 按时间倒序排列，最新的在前面
    const sortedCard = cardReservations.slice().sort((a, b) => {
        const t1 = a.timestamp || '';
        const t2 = b.timestamp || '';
        return t2.localeCompare(t1);
    });
    const sortedUniform = uniformReservations.slice().sort((a, b) => {
        const t1 = a.timestamp || '';
        const t2 = b.timestamp || '';
        return t2.localeCompare(t1);
    });

    // 渲染校园卡预约列表
    renderCardReservationTable(sortedCard);

    // 渲染军训服预约列表
    renderUniformReservationTable(sortedUniform);
}

/**
 * 手动刷新预约数据（从服务器获取最新）
 */
function refreshReservations() {
    showToast('正在从服务器刷新数据...', 'info');
    serverRestoreAll(function () {
        loadReservations();
        showToast('预约数据已刷新', 'success');
    });
}

/**
 * 渲染校园卡预约表格
 * @param {Array} reservations - 预约数据
 */
function renderCardReservationTable(reservations) {
    const tbody = document.getElementById('cardReservationBody');
    if (!tbody) return;

    if (!reservations || reservations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#999;">暂无预约数据</td></tr>';
        return;
    }

    let html = '';
    reservations.forEach(function(r, index) {
        const statusText = r.status === 'active' ? '<span style="color:#4CAF50;font-weight:600;">已预约</span>' : '<span style="color:#f44336;font-weight:600;">已撤销</span>';
        const cancelTime = r.status === 'cancelled' && r.cancelTime ? r.cancelTime : '-';
        const deleteBtn = '<button onclick="deleteReservation(\'card\',\'' + r.id + '\')" style="padding:4px 10px;font-size:12px;border:none;border-radius:4px;background:#f44336;color:#fff;cursor:pointer;">删除</button>';
        html += '<tr>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (index + 1) + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + r.name + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + r.phone + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (r.timestamp || '') + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + statusText + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + cancelTime + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + deleteBtn + '</td>' +
            '</tr>';
    });
    tbody.innerHTML = html;
}

/**
 * 渲染军训服预约表格
 * @param {Array} reservations - 预约数据
 */
function renderUniformReservationTable(reservations) {
    const tbody = document.getElementById('uniformReservationBody');
    if (!tbody) return;

    if (!reservations || reservations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;color:#999;">暂无预约数据</td></tr>';
        return;
    }

    let html = '';
    reservations.forEach(function(r, index) {
        const statusText = r.status === 'active' ? '<span style="color:#4CAF50;font-weight:600;">已预约</span>' : '<span style="color:#f44336;font-weight:600;">已撤销</span>';
        const cancelTime = r.status === 'cancelled' && r.cancelTime ? r.cancelTime : '-';
        const deleteBtn = '<button onclick="deleteReservation(\'uniform\',\'' + r.id + '\')" style="padding:4px 10px;font-size:12px;border:none;border-radius:4px;background:#f44336;color:#fff;cursor:pointer;">删除</button>';
        html += '<tr>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (index + 1) + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + r.name + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + r.phone + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (r.clothingSize || '') + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (r.shoeSize || '') + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + (r.timestamp || '') + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + statusText + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + cancelTime + '</td>' +
            '<td style="padding:8px 12px;border-bottom:1px solid var(--border-light);">' + deleteBtn + '</td>' +
            '</tr>';
    });
    tbody.innerHTML = html;
}

/**
 * 删除预约记录
 * @param {string} type - 类型 'card' 或 'uniform'
 * @param {string} id - 预约ID
 */
function deleteReservation(type, id) {
    if (!confirm('确定要删除该预约记录吗？')) return;
    
    if (type === 'card') {
        let reservations = getData('reservationCard', []);
        reservations = reservations.filter(function(r) { return r.id !== id; });
        setData('reservationCard', reservations);
    } else {
        let reservations = getData('reservationUniform', []);
        reservations = reservations.filter(function(r) { return r.id !== id; });
        setData('reservationUniform', reservations);
    }
    
    showToast('预约记录已删除', 'success');
}

/**
 * 添加同步监听器（管理员页面接收用户端的变化，如撤销预约）
 */
function initAdminSyncListener() {
    // BroadcastChannel 监听
    syncChannel.onmessage = function(e) {
        if (e.data && e.data.key) {
            // 预约相关数据变化时刷新预约管理页面
            if (e.data.key === 'reservationCard' || e.data.key === 'reservationUniform' || 
                e.data.key === 'campusCardImage' || e.data.key === 'uniformImage') {
                // 如果当前正在显示预约管理模块，刷新数据
                const currentModule = document.getElementById('module-reservation');
                if (currentModule && currentModule.style.display !== 'none') {
                    loadReservations();
                }
            }
        }
    };

    // storage 事件监听
    window.addEventListener('storage', function(e) {
        if (e.key === 'reservationCard' || e.key === 'reservationUniform' || 
            e.key === 'campusCardImage' || e.key === 'uniformImage') {
            const currentModule = document.getElementById('module-reservation');
            if (currentModule && currentModule.style.display !== 'none') {
                loadReservations();
            }
        }
    });
}

// ===================== 8. 页面初始化 =====================

/**
 * 根据当前页面hash或URL参数判断显示哪个管理模块
 */
function initAdminPage() {
    // 获取当前页面标识
    const hash = window.location.hash.replace('#', '');
    const urlParams = new URLSearchParams(window.location.search);
    const page = hash || urlParams.get('page') || 'ai-settings';

    // 隐藏所有模块
    const modules = document.querySelectorAll('.admin-module');
    modules.forEach(mod => {
        mod.style.display = 'none';
    });

    // 显示当前模块
    const currentModule = document.getElementById(`module-${page}`);
    if (currentModule) {
        currentModule.style.display = 'block';
    }

    // 更新导航高亮
    const navLinks = document.querySelectorAll('.admin-nav-item');
    navLinks.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        if (href && (href.includes(page) || href.includes(`#${page}`) || href.includes(`#${page.replace('share-tools', 'share')}`))) {
            link.classList.add('active');
        }
    });

    // 根据页面加载对应数据
    switch (page) {
        case 'ai-settings':
            loadAISettings();
            break;
        case 'knowledge-base':
            loadKnowledgeBase();
            break;
        case 'report-material':
        case 'campus-guide':
        case 'traffic-route':
        case 'policy-answer':
        case 'senior-consult':
            loadPageContent(page);
            break;
        case 'announcements':
            loadAnnouncements();
            break;
        case 'share':
            // 加载分享设置
            loadShareSettings();
            break;
        case 'reservation':
            loadReservations();
            break;
        case 'security':
            loadSecuritySettings();
            break;
        default:
            // 默认显示AI设置
            if (currentModule) {
                currentModule.style.display = 'block';
            }
            loadAISettings();
            break;
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function () {
    initAdminPage();

    // 初始化管理员同步监听器
    initAdminSyncListener();

    // 从服务器恢复数据（跨设备同步）
    serverRestoreAll(function () {
        // 数据恢复后刷新当前页面
        const page = window.location.hash.replace('#', '') || 'ai-settings';
        if (page === 'reservation') loadReservations();
        // 更新分享设置
        if (page === 'share') loadShareSettings();
    });

    // 监听hash变化
    window.addEventListener('hashchange', initAdminPage);
});