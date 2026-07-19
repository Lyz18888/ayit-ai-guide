/**
 * 安阳工学院AI新生指南 - 用户首页JavaScript逻辑
 * 功能：AI对话、快捷问题、公告弹窗、底部导航跳转
 */

// ============================================================
// LocalStorage 数据键名约定
// ============================================================
// aiName        - AI显示名称，默认"安工小梁"
// aiAvatar      - AI头像base64
// knowledgeBase - JSON数组 [{id, keywords: "关键词1,关键词2", reply: "回复内容"}]
// announcements - JSON数组 [{id, title, content, isTop, date, isPinned}]
// ============================================================

// ============================================================
// 内置默认问答知识库（首次使用时自动填充，无需管理员设置）
// ============================================================
const DEFAULT_KNOWLEDGE_BASE = [
    { id: 'default-01', keywords: '宿舍几人间,宿舍,寝室,住宿条件', reply: '安阳工学院学生宿舍主要分为四人间和六人间。四人间为上床下桌，六人间为上下铺。宿舍内配有空调、阳台、独立卫生间（部分宿舍楼）。具体宿舍分配由学校统一安排，入学时即可知晓。' },
    { id: 'default-02', keywords: '空调,有无空调,宿舍空调,教室空调', reply: '安阳工学院学生宿舍已全面安装空调，教室和图书馆也均配备空调设施，夏季冬季均可正常使用。' },
    { id: 'default-03', keywords: '军训时长,军训,军训几天,军训多久', reply: '安阳工学院新生军训一般为14天（两周），具体时间安排以入学后学校通知为准。军训期间需穿着统一军训服装，做好防晒防暑准备。' },
    { id: 'default-04', keywords: '转专业,能否转专业,换专业,专业调整', reply: '安阳工学院允许学生在大一结束时申请转专业。需满足以下条件：① 第一学年成绩排名在本专业前30%；② 通过转入专业的考核（笔试+面试）；③ 无违纪违规记录。具体政策以教务处通知为准。' },
    { id: 'default-05', keywords: '食堂,食堂环境,吃饭,餐厅,饭菜,美食', reply: '安阳工学院共有多个学生食堂，包括第一食堂、第二食堂和民族餐厅。食堂菜品丰富多样，涵盖各地风味，价格实惠。食堂环境整洁明亮，配有空调和免费汤品。' },
    { id: 'default-06', keywords: '快递,快递位置,快递站,取快递,邮寄', reply: '安阳工学院校内设有快递服务中心，位于学生宿舍区附近。主要快递公司（顺丰、京东、中通、圆通、韵达、极兔等）均可送达。快递到达后会发送取件码短信，凭码到快递站取件。' },
    { id: 'default-07', keywords: '奖学金,奖学金种类,奖学金金额,奖助学金,助学金', reply: '安阳工学院设有多种奖助学金：① 国家奖学金（8000元/年）；② 国家励志奖学金（5000元/年）；③ 国家助学金（2000-4000元/年）；④ 校级奖学金（一等2000元、二等1000元、三等500元）；⑤ 企业奖学金等。具体申请条件和流程入学后由辅导员通知。' },
    { id: 'default-08', keywords: '报到材料,报到,开学,入学,录取通知书,报到需要带什么', reply: '新生报到需携带以下材料：① 录取通知书原件；② 身份证原件及复印件（正反面）；③ 高考准考证；④ 近期一寸免冠照片8-10张（蓝底）；⑤ 个人档案（部分省份由高中直接邮寄）；⑥ 团员证及团组织关系材料；⑦ 户口迁移证明（如需迁移户口）；⑧ 助学贷款相关材料（办理助学贷款的同学）。' },
    { id: 'default-09', keywords: '缴费,学费,缴费流程,缴费方式,学费多少', reply: '安阳工学院学费可通过以下方式缴纳：① 微信/支付宝扫码支付（推荐）；② 银行卡转账（详见录取通知书中的缴费须知）；③ 现场缴费（入学当天）。学费标准因专业而异，普通本科约4000-5000元/年，艺术类专业约8000元/年。住宿费约800-1200元/年。' },
    { id: 'default-10', keywords: '电脑,带电脑,能否带电脑,笔记本电脑', reply: '安阳工学院允许学生携带电脑到校，宿舍和图书馆均有网络接口和WiFi覆盖。电脑对于完成课程作业、查阅资料、学习编程等非常有用。建议携带笔记本电脑，方便在教室和图书馆使用。' },
    { id: 'default-11', keywords: '校园卡,校园一卡通,饭卡,水卡,洗澡卡', reply: '安阳工学院实行校园一卡通，集食堂消费、图书馆借阅、门禁通行、热水供应等功能于一体。入学时统一发放，可通过校内充值点或线上充值。' },
    { id: 'default-12', keywords: '图书馆,自习室,图书馆开放时间,借书', reply: '安阳工学院图书馆藏书丰富，设有多个自习区域和电子阅览室。开放时间：周一至周日 7:00-22:00（节假日另行通知）。凭校园一卡通即可入馆和借阅图书。' },
    { id: 'default-13', keywords: '地址,学校地址,安阳工学院在哪,位置,校区', reply: '安阳工学院地址：河南省安阳市文峰区黄河大道西段。学校位于安阳市区，交通便利，周边有公交站和商业区。' },
    { id: 'default-14', keywords: '校历,开学时间,放假,寒暑假,上课时间', reply: '安阳工学院每学年分为秋季和春季两个学期。秋季学期一般9月初开学，春节前放假；春季学期一般2月底开学，7月初放假。具体时间以学校发布的校历为准。' },
    { id: 'default-15', keywords: '学生会,社团,学生组织,加入社团,课外活动', reply: '安阳工学院有丰富的学生组织和社团，包括学生会、团委、青年志愿者协会以及各类兴趣社团（文学社、舞蹈社、音乐社、篮球社、摄影社等）。开学后会有"百团大战"招新活动，欢迎同学们踊跃参加。' },
    { id: 'default-16', keywords: '医务室,看病,医院,医保,校医院', reply: '安阳工学院校内设有医务室，可处理常见疾病和轻微外伤。学校为在校生统一办理大学生医保，住院费用可按比例报销。医务室位于学生宿舍区附近。' },
    { id: 'default-17', keywords: '洗澡,澡堂,浴室,热水,洗澡时间', reply: '安阳工学院学生宿舍楼内配有公共浴室和热水供应系统，热水供应时间为每天6:00-8:00、12:00-14:00、17:00-23:00。部分宿舍楼为独立卫生间带淋浴。' },
    { id: 'default-18', keywords: 'WiFi,无线网,校园网,网络,上网', reply: '安阳工学院校园内覆盖WiFi无线网络（AYIT-WIFI），宿舍、教室、图书馆等区域均可连接。新生入学后需办理校园网账号，按套餐收费。' },
    { id: 'default-19', keywords: '银行卡,学费卡,缴费卡,建设银行', reply: '安阳工学院新生入学时需办理一张建设银行卡，用于学费缴纳、奖学金发放和日常消费。建议提前在家乡办理或入学后统一办理。' },
    { id: 'default-20', keywords: '请假,请假流程,事假,病假,离校', reply: '安阳工学院学生请假需提前向辅导员提交书面申请，说明请假原因和时长。病假需附医院证明。请假3天以内由辅导员审批，3天以上需学院领导审批。' },
    { id: 'default-21', keywords: '跑操,早操,晨跑,早自习', reply: '安阳工学院大一新生一般需要参加早操或早自习，具体安排由各学院自行规定。出勤情况计入综合素质评价。' },
    { id: 'default-22', keywords: '四级,英语四级,四六级,英语考试,英语四级考试', reply: '安阳工学院学生可在大一下学期开始报名参加全国大学英语四六级考试（CET-4/CET-6）。学校一般会组织考前辅导，建议同学们提前准备。' },
    { id: 'default-23', keywords: '考研,研究生,考研准备,考研率', reply: '安阳工学院鼓励学生考研深造，学校设有考研自习室，各学院也会组织考研辅导和经验分享会。近年来考研率逐年提升，多名学生考入985/211高校。' },
    { id: 'default-24', keywords: '就业,找工作,毕业去向,就业率', reply: '安阳工学院高度重视毕业生就业工作，每年举办春秋两季大型校园招聘会，邀请众多企业进校招聘。学校与多家企业建立了校企合作关系，为学生提供实习和就业机会。' },
    { id: 'default-25', keywords: '助学贷款,生源地贷款,贷款,学费贷款', reply: '安阳工学院支持生源地信用助学贷款。新生可凭录取通知书到户籍所在地县（市、区）的学生资助管理中心办理。贷款金额最高可达12000元/年，贷款期限最长可达20年。' }
];

/**
 * 初始化默认知识库（仅在首次使用时填充）
 * 这样AI无需管理员配置即可回答常见问题
 */
function initDefaultKnowledgeBase() {
    const existing = localStorage.getItem('knowledgeBase');
    if (!existing || JSON.parse(existing).length === 0) {
        localStorage.setItem('knowledgeBase', JSON.stringify(DEFAULT_KNOWLEDGE_BASE));
        console.log('[安工小梁] 已加载内置默认知识库，共' + DEFAULT_KNOWLEDGE_BASE.length + '条常见问答');
    }
}

// 预设快捷问题列表
const QUICK_QUESTIONS = [
    '宿舍几人间',
    '有无空调',
    '军训时长',
    '能否转专业',
    '食堂环境',
    '快递位置',
    '奖学金',
    '报到材料',
    '缴费流程',
    '能否带电脑'
];

/**
 * 获取AI显示名称，如果localStorage中未设置则返回默认值
 * @returns {string} AI显示名称
 */
function getAiName() {
    return localStorage.getItem('aiName') || '安工小梁';
}

/**
 * 获取AI头像，如果localStorage中未设置则返回空字符串
 * @returns {string} AI头像base64或空字符串
 */
function getAiAvatar() {
    return localStorage.getItem('aiAvatar') || '';
}

/**
 * 获取知识库数据
 * @returns {Array} 知识库数组
 */
function getKnowledgeBase() {
    try {
        const data = localStorage.getItem('knowledgeBase');
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error('读取知识库失败:', e);
        return [];
    }
}

/**
 * 获取公告数据
 * @returns {Array} 公告数组
 */
function getAnnouncements() {
    try {
        const data = localStorage.getItem('announcements');
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error('读取公告失败:', e);
        return [];
    }
}

/**
 * 关键词模糊匹配，根据用户输入在知识库中查找匹配的回复
 * @param {string} userInput - 用户输入内容
 * @returns {string} 匹配到的回复内容，未匹配则返回默认提示
 */
function matchReply(userInput) {
    const knowledgeBase = getKnowledgeBase();
    // 将用户输入转为小写，用于不区分大小写匹配
    const inputLower = userInput.toLowerCase();

    for (const item of knowledgeBase) {
        if (!item.keywords) continue;
        // 将关键词字符串按逗号分割为数组
        const keywords = item.keywords.split(',').map(k => k.trim());
        // 遍历每个关键词，检查用户输入是否包含该关键词（不区分大小写）
        for (const keyword of keywords) {
            if (keyword && inputLower.includes(keyword.toLowerCase())) {
                return item.reply;
            }
        }
    }

    // 未匹配到任何关键词，返回默认提示
    return '换个问题试试吧，这个功能有点复杂，会通知小梁学长进行更新内容';
}

/**
 * 判断字符串是否为有效的data:image格式
 * @param {string} str - 待检测字符串
 * @returns {boolean}
 */
function isValidDataImage(str) {
    return str && typeof str === 'string' && str.startsWith('data:image/');
}

/**
 * 创建AI头像的img元素
 * @param {string} src - 图片base64或emoji
 * @returns {HTMLElement} 头像元素
 */
function createAvatarElement(src) {
    const el = document.createElement('div');
    el.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;';
    if (isValidDataImage(src)) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = 'AI头像';
        img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
        // 图片加载失败时显示默认图标
        img.onerror = function () {
            el.textContent = '🤖';
        };
        el.appendChild(img);
    } else {
        el.textContent = src || '🤖';
    }
    return el;
}

/**
 * 添加一条消息到消息列表
 * @param {string} type - 消息类型 'user' 或 'ai'
 * @param {string} content - 消息内容
 * @param {string} [avatar] - 头像内容（仅AI消息使用）
 */
function appendMessage(type, content, avatar) {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    // 创建消息元素
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message ' + type;

    // 创建头像元素
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'message-avatar';
    if (type === 'ai') {
        // AI消息使用配置的头像或默认图标
        const avatarEl = createAvatarElement(avatar || '🤖');
        avatarDiv.appendChild(avatarEl);
    } else {
        // 用户消息使用默认用户图标
        avatarDiv.textContent = '👤';
    }

    // 创建气泡元素
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.textContent = content;

    // 组装消息
    messageDiv.appendChild(avatarDiv);
    messageDiv.appendChild(bubbleDiv);
    messagesContainer.appendChild(messageDiv);

    // 滚动到底部
    scrollToBottom();
}

/**
 * 滚动消息列表到底部
 */
function scrollToBottom() {
    const messagesContainer = document.getElementById('chatMessages');
    if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

/**
 * 显示AI输入中的加载提示
 */
function showTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');
    if (!messagesContainer) return;

    const typingDiv = document.createElement('div');
    typingDiv.className = 'message ai';
    typingDiv.id = 'typingIndicator';

    // 创建头像元素
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'message-avatar';
    const avatarEl = createAvatarElement(getAiAvatar() || '🤖');
    avatarDiv.appendChild(avatarEl);

    // 创建气泡（打字指示器）
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    bubbleDiv.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';

    typingDiv.appendChild(avatarDiv);
    typingDiv.appendChild(bubbleDiv);
    messagesContainer.appendChild(typingDiv);
    scrollToBottom();
}

/**
 * 移除AI输入中的加载提示
 */
function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

/**
 * 发送用户消息
 * 创建用户消息气泡，等待500ms后获取AI回复并显示
 */
function sendMessage() {
    const input = document.getElementById('chatInput');
    if (!input) return;

    const text = input.value.trim();
    if (!text) return;

    // 清空输入框
    input.value = '';

    // 添加用户消息
    appendMessage('user', text);

    // 显示AI正在输入指示器
    showTypingIndicator();

    // 延迟500ms模拟AI思考
    setTimeout(() => {
        // 移除输入指示器
        removeTypingIndicator();

        // 获取AI回复
        const reply = matchReply(text);
        // 添加AI回复消息
        appendMessage('ai', reply, getAiAvatar() || '🤖');
    }, 500);
}

/**
 * 检查是否有置顶公告，有则显示公告弹窗
 */
function checkAnnouncement() {
    const announcements = getAnnouncements();
    // 查找置顶公告（isPinned为true的公告）
    const pinnedAnnouncement = announcements.find(item => item.isPinned === true);

    if (pinnedAnnouncement) {
        showAnnouncementModal(pinnedAnnouncement);
    }
}

/**
 * 显示公告弹窗
 * @param {Object} announcement - 公告对象
 */
function showAnnouncementModal(announcement) {
    const overlay = document.getElementById('announcementOverlay');
    const titleEl = document.getElementById('announcementModalTitle');
    const contentEl = document.getElementById('announcementModalContent');
    const timeEl = document.getElementById('announcementModalTime');

    if (!overlay || !titleEl || !contentEl) return;

    // 填充公告标题和内容
    titleEl.textContent = announcement.title || '公告';
    contentEl.innerHTML = announcement.content || '暂无内容';
    if (timeEl) {
        timeEl.textContent = announcement.date || '';
    }

    // 显示弹窗
    overlay.classList.add('show');
}

/**
 * 关闭公告弹窗
 */
function closeAnnouncementModal() {
    const overlay = document.getElementById('announcementOverlay');
    if (overlay) {
        overlay.classList.remove('show');
    }
}

/**
 * 初始化快捷问题标签
 */
function initQuickQuestions() {
    const container = document.getElementById('quickQuestions');
    if (!container) return;

    // 清空容器
    container.innerHTML = '';

    // 遍历预设快捷问题列表，创建标签
    QUICK_QUESTIONS.forEach(question => {
        const tag = document.createElement('span');
        tag.className = 'chat-quick-question';
        tag.textContent = question;
        // 点击标签时，将问题填入输入框并自动发送
        tag.addEventListener('click', function () {
            const input = document.getElementById('chatInput');
            if (input) {
                input.value = this.textContent;
                sendMessage();
            }
        });
        container.appendChild(tag);
    });
}

/**
 * 初始化底部导航Tab跳转
 */
function initTabBar() {
    // 定义Tab索引与对应的页面路径映射
    const tabPages = [
        { index: 0, url: 'pages/report-material.html' },
        { index: 1, url: 'pages/campus-guide.html' },
        { index: 2, url: 'pages/traffic-route.html' },
        { index: 3, url: 'pages/policy-answer.html' },
        { index: 4, url: 'pages/senior-consult.html' }
    ];

    tabPages.forEach(item => {
        // 使用data-tab-index属性查找对应的Tab元素
        const tab = document.querySelector(`.tab-bar-item[data-tab-index="${item.index}"]`);
        if (tab) {
            tab.addEventListener('click', function () {
                window.location.href = item.url;
            });
        }
    });
}

/**
 * 初始化页面
 */
function initPage() {
    // 显示AI名称
    const nameEl = document.getElementById('aiName');
    if (nameEl) {
        nameEl.textContent = getAiName();
    }

    // 显示AI头像
    const avatarEl = document.getElementById('aiAvatar');
    const avatar = getAiAvatar();
    if (avatarEl) {
        avatarEl.innerHTML = '';
        if (isValidDataImage(avatar)) {
            const img = document.createElement('img');
            img.src = avatar;
            img.alt = 'AI头像';
            img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
            img.onerror = function () { avatarEl.textContent = '🤖'; };
            avatarEl.appendChild(img);
        } else {
            avatarEl.textContent = '🤖';
        }
    }

    // 发送初始欢迎消息
    setTimeout(() => {
        appendMessage('ai', `同学你好，我是${getAiName()}，安阳工学院专属 AI 新生助手。报到材料、宿舍、军训、学费、校区路线、奖助学金、转专业等入学相关问题都可以直接向我提问。`, getAiAvatar() || '🤖');
    }, 300);

    // 检查是否有置顶公告
    setTimeout(() => {
        checkAnnouncement();
    }, 500);
}

// ============================================================
// 跨页面实时同步机制（BroadcastChannel + storage事件）
// 管理员后台操作后，用户端页面自动更新
// ============================================================

// 创建广播频道
const syncChannel = new BroadcastChannel('ayit-sync');

/**
 * 写入数据并广播到其他页面
 * @param {string} key - 键名
 * @param {*} val - 值
 */
function setData(key, val) {
    try {
        if (typeof val === 'object') {
            localStorage.setItem(key, JSON.stringify(val));
        } else {
            localStorage.setItem(key, val);
        }
        // 广播到其他页面
        syncChannel.postMessage({ key: key, value: val, timestamp: Date.now() });
    } catch (e) {
        console.error('保存数据失败:', e);
    }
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
 * 获取当前用户的校园卡预约ID
 */
function getMyCardReservationId() {
    return localStorage.getItem('myCardReservationId') || '';
}

/**
 * 保存当前用户的校园卡预约ID
 */
function setMyCardReservationId(id) {
    localStorage.setItem('myCardReservationId', id);
}

/**
 * 清除当前用户的校园卡预约ID
 */
function clearMyCardReservationId() {
    localStorage.removeItem('myCardReservationId');
}

/**
 * 获取当前用户的军训服预约ID
 */
function getMyUniformReservationId() {
    return localStorage.getItem('myUniformReservationId') || '';
}

/**
 * 保存当前用户的军训服预约ID
 */
function setMyUniformReservationId(id) {
    localStorage.setItem('myUniformReservationId', id);
}

/**
 * 清除当前用户的军训服预约ID
 */
function clearMyUniformReservationId() {
    localStorage.removeItem('myUniformReservationId');
}

/**
 * 处理数据变化，更新UI
 * @param {string} key - 变化的键名
 * @param {*} value - 变化的值
 */
function handleDataChange(key, value) {
    switch (key) {
        case 'aiName':
            // 更新AI名称显示
            const nameEl = document.getElementById('aiName');
            if (nameEl) nameEl.textContent = value || '安工小梁';
            break;
        case 'aiAvatar':
            // 更新AI头像显示
            const avatarEl = document.getElementById('aiAvatar');
            if (avatarEl) {
                avatarEl.innerHTML = '';
                if (isValidDataImage(value)) {
                    const img = document.createElement('img');
                    img.src = value;
                    img.alt = 'AI头像';
                    img.style.cssText = 'width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;';
                    img.onerror = function () { avatarEl.textContent = '🤖'; };
                    avatarEl.appendChild(img);
                } else {
                    avatarEl.textContent = '🤖';
                }
            }
            break;
        case 'campusCardImage':
        case 'uniformImage':
            // 更新预约图片显示
            loadReservationImages();
            break;
        case 'reservationCard':
        case 'reservationUniform':
            // 更新我的预约状态
            renderMyReservation();
            break;
        case 'announcements':
            // 检查公告
            checkAnnouncement();
            break;
        case 'campusServiceInfo':
            // 更新校园服务信息
            renderCampusServiceInfo();
            break;
    }
}

/**
 * 初始化同步监听器
 */
function initSyncListener() {
    // BroadcastChannel 监听（跨标签页）
    syncChannel.onmessage = function(e) {
        if (e.data && e.data.key) {
            handleDataChange(e.data.key, e.data.value);
        }
    };

    // storage 事件监听（跨标签页，其他标签页写入localStorage时触发）
    window.addEventListener('storage', function(e) {
        if (e.key) {
            try {
                const value = e.newValue ? JSON.parse(e.newValue) : null;
                handleDataChange(e.key, value);
            } catch (ex) {
                handleDataChange(e.key, e.newValue);
            }
        }
    });
}

/**
 * 获取服务器同步配置（从localStorage读取，与管理员共享）
 */
function getServerConfig() {
    try {
        const config = localStorage.getItem('serverSyncConfig');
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
 * 服务器同步 - 从服务器下载指定数据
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
        xhr.timeout = 3000;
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
        xhr.ontimeout = function () { callback(null); };
        xhr.send();
    } catch (e) {
        callback(null);
    }
}

/**
 * 服务器同步 - 从服务器恢复所有数据到本地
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
        xhr.timeout = 5000;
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
        xhr.ontimeout = function () {
            console.warn('服务器连接超时，使用本地数据');
            if (callback) callback();
        };
        xhr.send();
    } catch (e) {
        console.warn('服务器同步异常:', e);
        if (callback) callback();
    }
}

/**
 * 初始化服务器同步（页面加载时从服务器获取最新数据）
 */
function initServerSync() {
    const serverUrl = getServerUrl();
    if (!serverUrl) return;

    serverRestoreAll(function () {
        // 服务器数据恢复后，刷新UI
        handleDataChange('aiName', getData('aiName', '安工小梁'));
        handleDataChange('aiAvatar', getData('aiAvatar', ''));
        renderCampusServiceInfo();
        loadReservationImages();
        renderMyReservation();
        checkAnnouncement();
    });
}

// ============================================================
// 校园卡 & 军训服预约功能
// ============================================================

/**
 * 渲染校园服务信息
 */
function renderCampusServiceInfo() {
    const container = document.getElementById('campusServiceInfo');
    if (!container) return;

    const defaultServices = [
        { label: '招生办电话', value: '0372-2909888', type: 'normal' },
        { label: '学生处电话', value: '0372-2909889', type: 'normal' },
        { label: '后勤服务中心', value: '0372-2909890', type: 'normal' },
        { label: '校园报警电话', value: '0372-2909110', type: 'danger' }
    ];

    const services = getData('campusServiceInfo', defaultServices);
    if (!Array.isArray(services) || services.length === 0) {
        container.innerHTML = '<div style="padding:10px;color:#999;font-size:13px;text-align:center;">暂无校园服务信息</div>';
        return;
    }

    let html = '';
    services.forEach(function(item, index) {
        const color = item.type === 'danger' ? 'var(--danger)' : 'var(--primary)';
        const borderTop = index > 0 ? 'border-top:1px solid var(--border-light);' : '';
        html += '<div style="display:flex;justify-content:space-between;padding:4px 0;' + borderTop + '">';
        html += '<span>' + (item.label || '') + '</span>';
        html += '<span style="color:' + color + ';font-weight:600;">' + (item.value || '') + '</span>';
        html += '</div>';
    });

    container.innerHTML = html;
}

/**
 * 加载预约图片（校园卡和军训服样式）
 */
function loadReservationImages() {
    const campusCardImg = getData('campusCardImage', '');
    const uniformImg = getData('uniformImage', '');
    
    const cardDisplay = document.getElementById('campusCardImageDisplay');
    const uniformDisplay = document.getElementById('uniformImageDisplay');
    
    if (cardDisplay) {
        if (campusCardImg) {
            cardDisplay.innerHTML = '<img src="' + campusCardImg + '" alt="校园卡样式" style="max-width:100%;max-height:150px;object-fit:contain;border-radius:6px;">';
        } else {
            cardDisplay.innerHTML = '<div style="color:#999;font-size:12px;text-align:center;padding:10px;">暂无图片</div>';
        }
    }
    
    if (uniformDisplay) {
        if (uniformImg) {
            uniformDisplay.innerHTML = '<img src="' + uniformImg + '" alt="军训服样式" style="max-width:100%;max-height:150px;object-fit:contain;border-radius:6px;">';
        } else {
            uniformDisplay.innerHTML = '<div style="color:#999;font-size:12px;text-align:center;padding:10px;">暂无图片</div>';
        }
    }
}

/**
 * 提交校园卡预约
 */
function submitCardReservation() {
    const name = document.getElementById('cardName');
    const phone = document.getElementById('cardPhone');
    
    if (!name || !phone) return;
    
    const nameVal = name.value.trim();
    const phoneVal = phone.value.trim();
    
    if (!nameVal) {
        alert('请输入姓名');
        name.focus();
        return;
    }
    if (!phoneVal) {
        alert('请输入联系方式');
        phone.focus();
        return;
    }
    
    // 检查是否已有校园卡预约
    const myCardId = getMyCardReservationId();
    if (myCardId) {
        const reservations = getData('reservationCard', []);
        const existing = reservations.find(r => r.id === myCardId && r.status === 'active');
        if (existing) {
            alert('您已提交过校园卡预约，如需重新预约请先撤销当前预约');
            return;
        }
    }

    const reservations = getData('reservationCard', []);
    const newReservation = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        name: nameVal,
        phone: phoneVal,
        userId: Date.now().toString(36) + Math.random().toString(36).substr(2, 8),
        status: 'active',
        timestamp: new Date().toLocaleString('zh-CN')
    };

    reservations.push(newReservation);
    setData('reservationCard', reservations);

    // 保存当前用户的校园卡预约ID
    setMyCardReservationId(newReservation.id);
    
    // 清空表单
    name.value = '';
    phone.value = '';
    
    // 更新显示
    renderMyReservation();
    alert('校园卡预约提交成功！');
}

/**
 * 提交军训服预约
 */
function submitUniformReservation() {
    const name = document.getElementById('uniformName');
    const phone = document.getElementById('uniformPhone');
    const size = document.getElementById('uniformSize');
    const shoeSize = document.getElementById('uniformShoeSize');
    
    if (!name || !phone || !size || !shoeSize) return;
    
    const nameVal = name.value.trim();
    const phoneVal = phone.value.trim();
    const sizeVal = size.value.trim();
    const shoeSizeVal = shoeSize.value.trim();
    
    if (!nameVal) {
        alert('请输入姓名');
        name.focus();
        return;
    }
    if (!phoneVal) {
        alert('请输入联系方式');
        phone.focus();
        return;
    }
    if (!sizeVal) {
        alert('请输入衣服尺码');
        size.focus();
        return;
    }
    if (!shoeSizeVal) {
        alert('请输入鞋码');
        shoeSize.focus();
        return;
    }
    
    // 检查是否已有军训服预约
    const myUniformId = getMyUniformReservationId();
    if (myUniformId) {
        const reservations = getData('reservationUniform', []);
        const existing = reservations.find(r => r.id === myUniformId && r.status === 'active');
        if (existing) {
            alert('您已提交过军训服预约，如需重新预约请先撤销');
            return;
        }
    }

    const reservations = getData('reservationUniform', []);
    const newReservation = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        name: nameVal,
        phone: phoneVal,
        clothingSize: sizeVal,
        shoeSize: shoeSizeVal,
        userId: Date.now().toString(36) + Math.random().toString(36).substr(2, 8),
        status: 'active',
        timestamp: new Date().toLocaleString('zh-CN')
    };

    reservations.push(newReservation);
    setData('reservationUniform', reservations);

    // 保存当前用户的军训服预约ID
    setMyUniformReservationId(newReservation.id);
    
    // 清空表单
    name.value = '';
    phone.value = '';
    size.value = '';
    shoeSize.value = '';
    
    // 更新显示
    renderMyReservation();
    alert('军训服预约提交成功！');
}

/**
 * 渲染我的预约状态
 */
function renderMyReservation() {
    const statusDiv = document.getElementById('myReservationStatus');
    const cancelBtn = document.getElementById('cancelReservationBtn');

    if (!statusDiv) return;

    const myCardId = getMyCardReservationId();
    const myUniformId = getMyUniformReservationId();

    // 查找预约
    const cardReservations = getData('reservationCard', []);
    const uniformReservations = getData('reservationUniform', []);

    const myCard = myCardId ? cardReservations.find(r => r.id === myCardId) : null;
    const myUniform = myUniformId ? uniformReservations.find(r => r.id === myUniformId) : null;

    // 清理失效的ID
    if (myCardId && !myCard) clearMyCardReservationId();
    if (myUniformId && !myUniform) clearMyUniformReservationId();

    let html = '';
    let hasActive = false;

    if (myCard) {
        const statusText = myCard.status === 'active' ? '<span style="color:#4CAF50;font-weight:600;">已预约</span>' : '<span style="color:#f44336;font-weight:600;">已撤销</span>';
        html += '<div style="padding:10px 0;border-bottom:1px solid var(--border-light);">';
        html += '<div style="font-weight:600;font-size:13px;display:flex;justify-content:space-between;align-items:center;">';
        html += '<span>校园卡预约</span>';
        if (myCard.status === 'active') {
            html += '<button onclick="cancelCardReservation()" style="font-size:12px;padding:4px 10px;background:#f44336;color:#fff;border:none;border-radius:4px;cursor:pointer;">撤销</button>';
        }
        html += '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">姓名：' + myCard.name + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">联系方式：' + myCard.phone + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">预约时间：' + myCard.timestamp + '</div>';
        html += '<div style="font-size:12px;margin-top:4px;">' + statusText + '</div>';
        html += '</div>';
        if (myCard.status === 'active') hasActive = true;
    }

    if (myUniform) {
        const statusText = myUniform.status === 'active' ? '<span style="color:#4CAF50;font-weight:600;">已预约</span>' : '<span style="color:#f44336;font-weight:600;">已撤销</span>';
        html += '<div style="padding:10px 0;border-bottom:1px solid var(--border-light);">';
        html += '<div style="font-weight:600;font-size:13px;display:flex;justify-content:space-between;align-items:center;">';
        html += '<span>军训服预约</span>';
        if (myUniform.status === 'active') {
            html += '<button onclick="cancelUniformReservation()" style="font-size:12px;padding:4px 10px;background:#f44336;color:#fff;border:none;border-radius:4px;cursor:pointer;">撤销</button>';
        }
        html += '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">姓名：' + myUniform.name + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">联系方式：' + myUniform.phone + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">衣服尺码：' + myUniform.clothingSize + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">鞋码：' + myUniform.shoeSize + '</div>';
        html += '<div style="font-size:12px;color:var(--text-muted);">预约时间：' + myUniform.timestamp + '</div>';
        html += '<div style="font-size:12px;margin-top:4px;">' + statusText + '</div>';
        html += '</div>';
        if (myUniform.status === 'active') hasActive = true;
    }

    if (!myCard && !myUniform) {
        html = '<div style="color:#999;font-size:13px;text-align:center;padding:10px;">您还没有预约，请填写上方表单</div>';
    }

    statusDiv.innerHTML = html || '<div style="color:#999;font-size:13px;text-align:center;padding:10px;">您还没有预约，请填写上方表单</div>';

    if (cancelBtn) {
        cancelBtn.style.display = 'none';
    }
}

/**
 * 撤销校园卡预约
 */
function cancelCardReservation() {
    const myCardId = getMyCardReservationId();
    if (!myCardId) {
        alert('没有找到可撤销的校园卡预约');
        return;
    }

    if (!confirm('确定要撤销校园卡预约吗？')) return;

    let reservations = getData('reservationCard', []);
    const index = reservations.findIndex(r => r.id === myCardId && r.status === 'active');

    if (index !== -1) {
        reservations[index].status = 'cancelled';
        reservations[index].cancelTime = new Date().toLocaleString('zh-CN');
        setData('reservationCard', reservations);
        clearMyCardReservationId();
        renderMyReservation();
        alert('校园卡预约已撤销');
    } else {
        alert('没有找到可撤销的校园卡预约');
    }
}

/**
 * 撤销军训服预约
 */
function cancelUniformReservation() {
    const myUniformId = getMyUniformReservationId();
    if (!myUniformId) {
        alert('没有找到可撤销的军训服预约');
        return;
    }

    if (!confirm('确定要撤销军训服预约吗？')) return;

    let reservations = getData('reservationUniform', []);
    const index = reservations.findIndex(r => r.id === myUniformId && r.status === 'active');

    if (index !== -1) {
        reservations[index].status = 'cancelled';
        reservations[index].cancelTime = new Date().toLocaleString('zh-CN');
        setData('reservationUniform', reservations);
        clearMyUniformReservationId();
        renderMyReservation();
        alert('军训服预约已撤销');
    } else {
        alert('没有找到可撤销的军训服预约');
    }
}



// ============================================================
// 页面加载完成后初始化
// ============================================================
document.addEventListener('DOMContentLoaded', function () {
    // 初始化默认知识库（首次使用时自动填充25条常见问答）
    initDefaultKnowledgeBase();

    // 页面初始化
    initPage();

    // 初始化同步监听器（实时接收管理员后台的更新）
    initSyncListener();

    // 初始化服务器同步（从服务器获取最新数据，跨设备同步）
    initServerSync();

    // 渲染校园服务信息
    renderCampusServiceInfo();

    // 加载预约图片
    loadReservationImages();

    // 渲染我的预约状态
    renderMyReservation();

    // 初始化快捷问题标签
    initQuickQuestions();

    // 初始化底部导航Tab跳转
    initTabBar();

    // 发送按钮点击事件
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    // 输入框Enter键发送事件
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                sendMessage();
            }
        });
    }

    // 公告弹窗关闭按钮事件
    const closeBtn = document.getElementById('announcementCloseBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeAnnouncementModal);
    }

    // 公告弹窗遮罩层点击关闭
    const overlay = document.getElementById('announcementOverlay');
    if (overlay) {
        overlay.addEventListener('click', function (event) {
            // 仅当点击的是遮罩层本身（而非弹窗内容）时关闭
            if (event.target === this) {
                closeAnnouncementModal();
            }
        });
    }
});