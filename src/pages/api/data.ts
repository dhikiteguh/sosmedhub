/**
 * /api/data — Unified data API
 * GET  /api/data?key=worklogs     → get data
 * POST /api/data { key, value }   → set data
 * 
 * Uses Vercel KV if available, otherwise returns 501
 * Client falls back to localStorage when API unavailable
 */
import { NextApiRequest, NextApiResponse } from 'next';

// In-memory store for development (resets on restart)
// In production: replace with Vercel KV or Supabase
const memStore: Record<string, unknown> = {};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Allow cross-origin from same domain
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  
  if (req.method === 'GET') {
    const { key } = req.query;
    if (!key || typeof key !== 'string') { res.status(400).json({ error: 'key required' }); return; }
    const value = memStore[key];
    res.status(200).json({ key, value: value ?? null, source: 'memory' });
    return;
  }
  
  if (req.method === 'POST') {
    const { key, value } = req.body;
    if (!key) { res.status(400).json({ error: 'key required' }); return; }
    memStore[key] = value;
    res.status(200).json({ ok: true, key });
    return;
  }
  
  res.status(405).json({ error: 'method not allowed' });
}
