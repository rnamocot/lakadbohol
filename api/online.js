// How many people have the game open now. Each open tab sends a random code every 45 seconds; no name, address or other detail is kept.
export default async function handler(req, res) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN; res.setHeader('Cache-Control', 'no-store');
  if (!url || !token) return res.status(503).json({ error: 'no store' }); if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const id = String(req.query?.id || ''); if (!/^[a-z0-9]{8,24}$/.test(id)) return res.status(400).json({ error: 'id' });
  const k = 'lakadbohol:online', now = Date.now(); try { const r = await fetch(url.replace(/\/$/, '') + '/multi-exec', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify([['ZREMRANGEBYSCORE', k, 0, now - 1e5], req.query.bye ? ['ZREM', k, id] : ['ZADD', k, now, id], ['ZCARD', k], ['EXPIRE', k, 300]]) }), j = await r.json(); if (!r.ok || !Array.isArray(j) || j.some(q => q.error)) throw Error('store'); return res.status(200).json({ n: Number(j[2].result) || 0 }); } catch { return res.status(502).json({ error: 'store' }); }
}
