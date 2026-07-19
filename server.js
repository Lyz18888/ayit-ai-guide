/**
 * 安阳工学院AI新生指南 - 数据同步服务器
 * 提供跨设备数据持久化和实时同步功能
 * 
 * 启动方式：双击「启动服务器.bat」即可
 * 访问地址：启动后会自动生成公网链接，复制到任何设备即可访问
 * 
 * 超简单！无需任何配置，启动即用！
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// 端口
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// 数据存储（内存 + 文件持久化）
let dataStore = {};

// 加载已保存的数据
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            dataStore = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
            console.log('已加载 ' + Object.keys(dataStore).length + ' 条数据');
        }
    } catch (e) {
        console.error('加载数据失败:', e.message);
    }
}

// 保存数据到文件
function saveData() {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(dataStore, null, 2), 'utf8');
    } catch (e) {
        console.error('保存数据失败:', e.message);
    }
}

// 初始化数据
loadData();

// 获取静态文件路径
function getFilePath(urlPath) {
    if (urlPath === '/' || urlPath === '') return path.join(__dirname, 'index.html');
    // 移除查询参数
    const cleanPath = urlPath.split('?')[0];
    return path.join(__dirname, cleanPath);
}

// MIME 类型映射
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

/**
 * 创建HTTP服务器请求处理器
 */
function createRequestHandler() {
    return (req, res) => {
        // 设置CORS头，允许跨域访问
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        // 处理OPTIONS预检请求
        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }

        const url = new URL(req.url, 'http://localhost:' + PORT);
        const pathname = url.pathname;

        // ===== API路由 =====

        // 健康检查
        if (pathname === '/api/health' || pathname === '/api/ping') {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                status: 'ok',
                time: new Date().toISOString(),
                dataCount: Object.keys(dataStore).length
            }));
            return;
        }

        // 获取所有数据
        if (pathname === '/api/data' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(dataStore));
            return;
        }

        // 获取指定键的数据
        if (pathname.startsWith('/api/data/') && req.method === 'GET') {
            const key = pathname.replace('/api/data/', '');
            const value = dataStore[key] || null;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ key: key, value: value }));
            return;
        }

        // 保存数据（批量更新）
        if (pathname === '/api/data' && req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
                try {
                    const updateData = JSON.parse(body);
                    let count = 0;
                    for (const key in updateData) {
                        if (updateData.hasOwnProperty(key)) {
                            dataStore[key] = updateData[key];
                            count++;
                        }
                    }
                    saveData();
                    console.log('已保存 ' + count + ' 条数据');
                    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ success: true, count: count }));
                } catch (e) {
                    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ error: '无效的JSON数据: ' + e.message }));
                }
            });
            return;
        }

        // 保存单个键值对
        if (pathname.startsWith('/api/data/') && req.method === 'PUT') {
            const key = pathname.replace('/api/data/', '');
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    dataStore[key] = parsed.value;
                    saveData();
                    console.log('已保存键: ' + key);
                    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ success: true }));
                } catch (e) {
                    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
                    res.end(JSON.stringify({ error: '无效的JSON数据' }));
                }
            });
            return;
        }

        // ===== 静态文件服务 =====

        const filePath = getFilePath(pathname);

        // 安全检查：确保文件在项目目录内
        const normalizedPath = path.normalize(filePath);
        if (!normalizedPath.startsWith(__dirname)) {
            res.writeHead(403);
            res.end('Forbidden');
            return;
        }

        fs.readFile(filePath, (err, content) => {
            if (err) {
                if (err.code === 'ENOENT') {
                    // 文件不存在，返回index.html（支持SPA路由）
                    fs.readFile(path.join(__dirname, 'index.html'), (err2, content2) => {
                        if (err2) {
                            res.writeHead(500);
                            res.end('Internal Server Error');
                        } else {
                            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                            res.end(content2);
                        }
                    });
                } else {
                    res.writeHead(500);
                    res.end('Internal Server Error');
                }
            } else {
                const ext = path.extname(filePath).toLowerCase();
                const contentType = MIME_TYPES[ext] || 'application/octet-stream';
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content);
            }
        });
    };
}

// ===== 内网穿透 - 自动获取公网链接 =====

// 固定子域名配置（修改这里可以自定义固定链接）
// 例如：FIXED_SUBDOMAIN = 'ayit-ai-guide' 会生成 https://ayit-ai-guide.loca.lt
const FIXED_SUBDOMAIN = 'ayit-ai-guide';

/**
 * 尝试通过 localtunnel 创建公网隧道
 * @param {number} port - 实际使用的端口号
 */
function startTunnel(port) {
    console.log('  [-] 正在生成公网链接，请稍候...');
    if (FIXED_SUBDOMAIN) {
        console.log('  [-] 尝试使用固定子域名: ' + FIXED_SUBDOMAIN);
    }
    console.log('');

    const { exec } = require('child_process');

    // 构建 localtunnel 命令，优先使用固定子域名
    let tunnelCmd = 'npx -y localtunnel --port ' + port;
    if (FIXED_SUBDOMAIN) {
        tunnelCmd += ' --subdomain ' + FIXED_SUBDOMAIN;
    }

    // 使用 localtunnel 创建隧道
    const tunnelProcess = exec(tunnelCmd, {
        cwd: __dirname,
        timeout: 30000
    });

    let tunnelUrl = null;
    let urlFound = false;
    let subdomainTaken = false;

    tunnelProcess.stdout.on('data', (data) => {
        const output = data.toString();
        const urlMatch = output.match(/https?:\/\/[^\s]+\.loca\.?lt/);
        if (urlMatch && !urlFound) {
            urlFound = true;
            tunnelUrl = urlMatch[0].trim();
            printSuccess(tunnelUrl);
        }
    });

    tunnelProcess.stderr.on('data', (data) => {
        const output = data.toString();
        const urlMatch = output.match(/https?:\/\/[^\s]+\.loca\.?lt/);
        if (urlMatch && !urlFound) {
            urlFound = true;
            tunnelUrl = urlMatch[0].trim();
            printSuccess(tunnelUrl);
        }
        // 检测子域名是否被占用
        if (output.toLowerCase().includes('subdomain') &&
            (output.toLowerCase().includes('taken') || output.toLowerCase().includes('unavailable') || output.toLowerCase().includes('in use'))) {
            subdomainTaken = true;
        }
    });

    tunnelProcess.on('error', (err) => {
        if (!urlFound) {
            console.log('  [ERR] 隧道启动失败:', err.message);
            printFallback(port);
        }
    });

    tunnelProcess.on('exit', (code) => {
        if (!urlFound && code !== 0) {
            if (FIXED_SUBDOMAIN && subdomainTaken) {
                console.log('  [WARN] 固定子域名 ' + FIXED_SUBDOMAIN + ' 已被占用，将使用随机子域名');
                startRandomTunnel(port);
            } else {
                printFallback(port);
            }
        }
    });

    setTimeout(() => {
        if (!urlFound) {
            if (FIXED_SUBDOMAIN && subdomainTaken) {
                console.log('  [WARN] 固定子域名 ' + FIXED_SUBDOMAIN + ' 不可用，将使用随机子域名');
                startRandomTunnel(port);
            } else {
                printFallback(port);
            }
        }
    }, 20000);
}

/**
 * 使用随机子域名创建隧道（备用方案）
 * @param {number} port - 实际使用的端口号
 */
function startRandomTunnel(port) {
    console.log('  [-] 正在使用随机子域名生成公网链接...');
    console.log('');

    const { exec } = require('child_process');

    const tunnelProcess = exec('npx -y localtunnel --port ' + port, {
        cwd: __dirname,
        timeout: 30000
    });

    let urlFound = false;

    tunnelProcess.stdout.on('data', (data) => {
        const output = data.toString();
        const urlMatch = output.match(/https?:\/\/[^\s]+\.loca\.?lt/);
        if (urlMatch && !urlFound) {
            urlFound = true;
            printSuccess(urlMatch[0].trim(), true);
        }
    });

    tunnelProcess.stderr.on('data', (data) => {
        const output = data.toString();
        const urlMatch = output.match(/https?:\/\/[^\s]+\.loca\.?lt/);
        if (urlMatch && !urlFound) {
            urlFound = true;
            printSuccess(urlMatch[0].trim(), true);
        }
    });

    tunnelProcess.on('exit', (code) => {
        if (!urlFound && code !== 0) {
            printFallback(port);
        }
    });

    setTimeout(() => {
        if (!urlFound) {
            printFallback(port);
        }
    }, 20000);
}

/**
 * 显示成功信息
 * @param {string} tunnelUrl - 公网链接
 * @param {boolean} isRandom - 是否为随机子域名
 */
function printSuccess(tunnelUrl, isRandom) {
    console.log('');
    console.log('==============================================');
    console.log('              [OK] 公网链接已生成！');
    console.log('==============================================');
    console.log('');
    if (isRandom) {
        console.log('  [WARN] 固定子域名不可用，已生成随机链接');
        console.log('  （每次启动服务器链接都会变化）');
        console.log('');
    } else if (FIXED_SUBDOMAIN) {
        console.log('  [OK] 这是固定链接，每次启动都是同一个');
        console.log('');
    }
    console.log('  把这个链接发给任何人，他们都能打开网页：');
    console.log('');
    console.log('  >>> 复制下面的链接 <<<');
    console.log('  ' + tunnelUrl);
    console.log('');
    console.log('  注意：打开链接后如果看到安全提示页面，');
    console.log('        输入页面中显示的 IP 地址，点击继续即可');
    console.log('        （每个设备只需输入一次，有效期7天）');
    console.log('');
    console.log('  - 任何设备（电脑/手机/平板）打开此链接即可');
    console.log('  - 管理员在后台修改内容，所有设备同步更新');
    console.log('  - 此链接在服务器关闭前一直有效');
    console.log('');
    console.log('==============================================');
    console.log('  [!] 按 Ctrl+C 停止服务器');
    console.log('==============================================');
    console.log('');
}

/**
 * 显示备选方案（局域网地址）
 * @param {number} port - 实际使用的端口号
 */
function printFallback(port) {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    let lanIp = '';

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                lanIp = iface.address;
                break;
            }
        }
        if (lanIp) break;
    }

    console.log('');
    console.log('==============================================');
    console.log('  [WARN] 公网链接生成中，请稍候...');
    console.log('  请确保电脑已联网，等待几秒后会自动显示链接');
    console.log('==============================================');
    if (lanIp) {
        console.log('');
        console.log('  [INFO] 同一WiFi下可用（临时方案）：');
        console.log('  http://' + lanIp + ':' + port);
        console.log('');
    }
    console.log('  [TIP] 如果一直未生成公网链接，请检查网络设置');
    console.log('  [TIP] 或尝试关闭防火墙/杀毒软件后重启服务器');
    console.log('');
    console.log('  [!] 按 Ctrl+C 停止服务器');
    console.log('==============================================');
    console.log('');
}

// 启动服务器（自动处理端口冲突）
function startServer(port) {
    const currentServer = http.createServer(createRequestHandler());

    currentServer.listen(port)
        .on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.log('  [WARN] 端口 ' + port + ' 被占用，尝试端口 ' + (port + 1) + '...');
                currentServer.close();
                startServer(port + 1);
            } else {
                console.error('  [ERR] 服务器启动失败:', err.message);
                process.exit(1);
            }
        })
        .on('listening', () => {
            const actualPort = currentServer.address().port;
            console.log('');
            console.log('==============================================');
            console.log('  安阳工学院AI新生指南 - 数据同步服务器');
            console.log('==============================================');
            console.log('');
            console.log('  [OK] 本地服务器已启动');
            console.log('  --------------------------------------------');
            console.log('  本地地址:  http://localhost:' + actualPort);
            console.log('');
            console.log('  [-] 正在自动获取公网链接...');
            console.log('  [-] 请确保电脑已联网，稍等片刻...');
            console.log('');

            // 延迟1秒后启动隧道，确保服务器已完全就绪
            setTimeout(() => startTunnel(actualPort), 1000);
        });
}

startServer(PORT);