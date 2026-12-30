// Counts visitors. Needs a Redis store connected to this Vercel project (Storage tab); without one it answers 503 and the game hides the counter.
export default async function handler(req, res) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN; res.setHeader('Cache-Control', 'no-store');
  if (!url || !token) return res.status(503).json({ error: 'no store' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try { const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(req.method === 'POST' ? ['INCR', 'lakadbohol:visitors'] : ['GET', 'lakadbohol:visitors']) }), j = await r.json(); if (!r.ok || j.error) throw Error('store'); return res.status(200).json({ n: Number(j.result) || 0 }); } catch { return res.status(502).json({ error: 'store' }); }
}
