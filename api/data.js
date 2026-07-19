/**
 * Vercel Serverless Function - 云端数据同步 API
 * 支持 GET（读取全部/单个数据）和 POST（批量更新数据）
 */

const { kv } = require('@vercel/kv');
const DATA_KEY = 'ayit_sync_data';

module.exports = async (req, res) => {
    // 设置 CORS 头
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        // 健康检查
        if (req.url === '/api/health' || req.url === '/api/ping') {
            res.status(200).json({ status: 'ok', time: new Date().toISOString() });
            return;
        }

        // 处理单个键值路由 /api/data/:key
        const urlMatch = req.url.match(/^\/api\/data(?:\/(.*))?$/);
        const keyParam = urlMatch && urlMatch[1] ? decodeURIComponent(urlMatch[1]) : null;

        // GET 请求
        if (req.method === 'GET') {
            // 获取全部数据
            if (!keyParam) {
                const data = await kv.get(DATA_KEY);
                res.status(200).json(data || {});
                return;
            }
            // 获取单个键
            const allData = await kv.get(DATA_KEY) || {};
            res.status(200).json({ key: keyParam, value: allData[keyParam] || null });
            return;
        }

        // PUT 请求 - 保存单个键值对
        if (req.method === 'PUT' && keyParam) {
            const existingData = await kv.get(DATA_KEY) || {};
            existingData[keyParam] = req.body.value !== undefined ? req.body.value : req.body;
            await kv.set(DATA_KEY, existingData);
            res.status(200).json({ success: true, key: keyParam });
            return;
        }

        // POST 请求 - 批量更新数据
        if (req.method === 'POST') {
            const body = req.body;
            if (!body || typeof body !== 'object') {
                res.status(400).json({ error: '需要 JSON 对象' });
                return;
            }

            const existingData = await kv.get(DATA_KEY) || {};
            let count = 0;
            for (const key in body) {
                if (body.hasOwnProperty(key)) {
                    existingData[key] = body[key];
                    count++;
                }
            }

            await kv.set(DATA_KEY, existingData);
            res.status(200).json({ success: true, count: count });
            return;
        }

        // DELETE 请求 - 删除单个键
        if (req.method === 'DELETE' && keyParam) {
            const existingData = await kv.get(DATA_KEY) || {};
            delete existingData[keyParam];
            await kv.set(DATA_KEY, existingData);
            res.status(200).json({ success: true, key: keyParam });
            return;
        }

        res.status(405).json({ error: '不支持的请求方法' });

    } catch (error) {
        console.error('API 错误:', error);
        res.status(500).json({ error: error.message });
    }
};
