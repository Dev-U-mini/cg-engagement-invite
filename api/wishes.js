// Vercel serverless function — reads/writes the wishes wall via Upstash Redis.
// Needs UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN set as Vercel
// environment variables (Project Settings -> Environment Variables).

async function redis(cmd) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(cmd)
  });
  return r.json();
}

// very small in-memory-per-invocation rate limit signal isn't reliable on
// serverless, so we just cap message length and count instead.
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { result } = await redis(['LRANGE', 'wishes', '0', '199']); // latest 200
      const wishes = (result || [])
        .map((s) => {
          try { return JSON.parse(s); } catch { return null; }
        })
        .filter(Boolean);
      return res.status(200).json({ wishes });
    }

    if (req.method === 'POST') {
      const { name, message } = req.body || {};
      if (!name || !message || typeof name !== 'string' || typeof message !== 'string') {
        return res.status(400).json({ error: 'Name and message are required.' });
      }
      const clean = {
        name: name.trim().slice(0, 60),
        message: message.trim().slice(0, 300),
        ts: Date.now()
      };
      if (!clean.name || !clean.message) {
        return res.status(400).json({ error: 'Name and message are required.' });
      }
      await redis(['LPUSH', 'wishes', JSON.stringify(clean)]);
      await redis(['LTRIM', 'wishes', '0', '499']); // keep list from growing unbounded
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
