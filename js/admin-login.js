/**
 * 安阳工学院AI新生指南 - 管理员登录页面JavaScript逻辑
 * 功能：管理员登录验证、表单校验、密码初始化
 */

// 固定管理员账号（不可修改）
const ADMIN_ACCOUNT = '15993596826';

// LocalStorage键名
const STORAGE_KEY_PASSWORD = 'adminPassword';

// 默认管理员密码
const DEFAULT_PASSWORD = 'Lyz0605013';

/**
 * 初始化管理员密码
 * 如果LocalStorage中不存在adminPassword，则初始化为默认值
 */
function initAdminPassword() {
    if (!localStorage.getItem(STORAGE_KEY_PASSWORD)) {
        localStorage.setItem(STORAGE_KEY_PASSWORD, DEFAULT_PASSWORD);
    }
}

/**
 * 获取管理员密码
 * @returns {string} 当前管理员密码
 */
function getAdminPassword() {
    return localStorage.getItem(STORAGE_KEY_PASSWORD) || DEFAULT_PASSWORD;
}

/**
 * 显示错误提示
 * @param {string} message - 错误提示信息
 */
function showError(message) {
    // 移除已存在的错误提示
    const existingError = document.querySelector('.login-error');
    if (existingError) {
        existingError.remove();
    }

    // 创建错误提示元素
    const errorDiv = document.createElement('div');
    errorDiv.className = 'login-error';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        color: #e74c3c;
        background-color: #fdecea;
        border: 1px solid #e74c3c;
        border-radius: 4px;
        padding: 10px 15px;
        margin-bottom: 15px;
        font-size: 14px;
        text-align: center;
        animation: shake 0.3s ease-in-out;
    `;

    // 插入到表单上方
    const loginForm = document.querySelector('.login-form') || document.getElementById('loginForm');
    const submitBtn = document.querySelector('.login-btn') || document.getElementById('loginBtn');
    if (loginForm && submitBtn) {
        loginForm.insertBefore(errorDiv, submitBtn);
    } else if (loginForm) {
        loginForm.insertBefore(errorDiv, loginForm.firstChild);
    }

    // 3秒后自动移除错误提示
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.style.opacity = '0';
            errorDiv.style.transition = 'opacity 0.3s ease';
            setTimeout(() => errorDiv.remove(), 300);
        }
    }, 3000);
}

/**
 * 添加输入框的聚焦和失焦样式
 * @param {string} inputId - 输入框ID
 */
function addInputFocusStyles(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    input.addEventListener('focus', function () {
        this.style.borderColor = '#3498db';
        this.style.boxShadow = '0 0 5px rgba(52, 152, 219, 0.5)';
        this.style.outline = 'none';
    });

    input.addEventListener('blur', function () {
        this.style.borderColor = '';
        this.style.boxShadow = '';
    });

    // 输入时清除错误状态
    input.addEventListener('input', function () {
        this.style.borderColor = '';
        this.style.backgroundColor = '';
        const error = document.querySelector('.login-error');
        if (error) {
            error.remove();
        }
    });
}

/**
 * 添加输入框错误样式
 * @param {string} inputId - 输入框ID
 */
function markInputError(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.style.borderColor = '#e74c3c';
    input.style.backgroundColor = '#fff5f5';
}

/**
 * 清除所有输入框的错误样式
 */
function clearInputErrors() {
    const inputs = document.querySelectorAll('.login-input, input[type="text"], input[type="password"]');
    inputs.forEach(input => {
        input.style.borderColor = '';
        input.style.backgroundColor = '';
    });
}

/**
 * 执行登录验证
 */
function handleLogin() {
    // 获取输入框元素
    const accountInput = document.getElementById('loginAccount');
    const passwordInput = document.getElementById('loginPassword');

    if (!accountInput || !passwordInput) {
        console.error('登录表单元素未找到');
        return;
    }

    const account = accountInput.value.trim();
    const password = passwordInput.value.trim();

    // 清除之前的错误样式
    clearInputErrors();
    const existingError = document.querySelector('.login-error');
    if (existingError) {
        existingError.remove();
    }

    // 验证账号是否为空
    if (!account) {
        markInputError('loginAccount');
        showError('请输入账号');
        accountInput.focus();
        return;
    }

    // 验证密码是否为空
    if (!password) {
        markInputError('loginPassword');
        showError('请输入密码');
        passwordInput.focus();
        return;
    }

    // 验证账号是否为固定管理员账号
    if (account !== ADMIN_ACCOUNT) {
        markInputError('loginAccount');
        markInputError('loginPassword');
        showError('账号或密码错误，请重新输入');
        accountInput.focus();
        accountInput.select();
        return;
    }

    // 验证密码是否匹配
    const adminPassword = getAdminPassword();
    if (password !== adminPassword) {
        markInputError('loginAccount');
        markInputError('loginPassword');
        showError('账号或密码错误，请重新输入');
        passwordInput.focus();
        passwordInput.select();
        return;
    }

    // 验证通过，跳转到管理员仪表盘
    window.location.href = 'admin-dashboard.html';
}

/**
 * 初始化页面事件绑定
 */
function initLoginPage() {
    // 初始化管理员密码
    initAdminPassword();

    // 为输入框添加聚焦样式
    addInputFocusStyles('loginAccount');
    addInputFocusStyles('loginPassword');

    // 获取登录按钮
    const loginBtn = document.getElementById('loginBtn') || document.querySelector('.login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }

    // 支持Enter键提交登录
    const accountInput = document.getElementById('loginAccount');
    const passwordInput = document.getElementById('loginPassword');

    if (accountInput) {
        accountInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                // 如果账号已输入，聚焦到密码框；否则执行登录
                if (this.value.trim()) {
                    const pwdInput = document.getElementById('loginPassword');
                    if (pwdInput) pwdInput.focus();
                } else {
                    handleLogin();
                }
            }
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                handleLogin();
            }
        });
    }

    // 页面加载完成后，聚焦到账号输入框
    if (accountInput) {
        accountInput.focus();
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initLoginPage);