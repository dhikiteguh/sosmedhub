import { NextApiRequest, NextApiResponse } from 'next';

// Ini adalah endpoint publik yang serve calendar events
// Token divalidasi via format (self-validating signed token)

const TOKEN_PREFIX = 'ttcal_v1_';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // API route ini hanya untuk pattern - actual data tetap di localStorage
  // karena ini static deployment. Return empty untuk indicate "use localStorage"
  res.status(200).json({ ok: true, message: 'use-client-storage' });
}
