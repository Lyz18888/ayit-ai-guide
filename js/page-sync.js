/**
 * 子页面数据同步脚本
 * 页面打开时自动从服务器拉取最新数据，解决新设备访问时内容为空的问题
 */
(function() {
    'use strict';

    // 获取服务器同步配置
    function getServerConfig() {
        try {
            var config = localStorage.getItem('serverSyncConfig');
            return config ? JSON.parse(config) : null;
        } catch (e) {
            return null;
        }
    }

    // 获取服务器URL
    function getServerUrl() {
        var config = getServerConfig();
        if (config && config.serverUrl) {
            return config.serverUrl.replace(/\/+$/, '');
        }
        // 自动检测当前服务器地址
        if (window.location.origin && !window.location.origin.startsWith('file://')) {
            return window.location.origin.replace(/\/+$/, '');
        }
        return null;
    }

    // 保存数据到localStorage
    function setLocalData(key, value) {
        try {
            if (typeof value === 'object') {
                localStorage.setItem(key, JSON.stringify(value));
            } else {
                localStorage.setItem(key, value);
            }
            return true;
        } catch (e) {
            console.error('保存本地数据失败:', e);
            return false;
        }
    }

    // 安全解析JSON
    function safeParse(str) {
        if (!str) return null;
        try {
            return JSON.parse(str);
        } catch (e) {
            return null;
        }
    }

    // 从服务器恢复所有数据
    function serverRestoreAll(callback) {
        var serverUrl = getServerUrl();
        if (!serverUrl) {
            if (callback) callback();
            return;
        }

        var xhr = new XMLHttpRequest();
        xhr.open('GET', serverUrl + '/api/data', true);
        xhr.timeout = 5000;
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    var allData = JSON.parse(xhr.responseText);
                    var count = 0;
                    for (var key in allData) {
                        if (allData.hasOwnProperty(key)) {
                            var parsed = safeParse(allData[key]);
                            if (parsed !== null) {
                                setLocalData(key, parsed);
                            } else {
                                setLocalData(key, allData[key]);
                            }
                            count++;
                        }
                    }
                    console.log('[PageSync] 从服务器恢复 ' + count + ' 条数据');
                } catch (e) {
                    console.warn('[PageSync] 解析服务器数据失败:', e);
                }
            }
            if (callback) callback();
        };
        xhr.onerror = function() {
            console.warn('[PageSync] 服务器连接失败，使用本地数据');
            if (callback) callback();
        };
        xhr.ontimeout = function() {
            console.warn('[PageSync] 服务器连接超时，使用本地数据');
            if (callback) callback();
        };
        xhr.send();
    }

    // 页面加载完成后自动同步
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            serverRestoreAll();
        });
    } else {
        serverRestoreAll();
    }
})();
