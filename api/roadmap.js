const { Client } = require('@notionhq/client');

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const DB = process.env.NOTION_DATABASE_ID;

const STATUS_MAP = {
  'suggested':   'Suggested',
  'to-build':    'To Build',
  'in-progress': 'In Progress',
  'done':        'Done',
};

const STATUS_REVERSE = Object.fromEntries(
  Object.entries(STATUS_MAP).map(([k, v]) => [v, k])
);

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const response = await notion.databases.query({ database_id: DB });
    const cards = response.results.map(page => {
      const p = page.properties;
      const notionStatus = p.Status?.select?.name ?? 'Suggested';
      return {
        id: page.id,
        name: p.Name?.title?.[0]?.plain_text ?? '',
        desc: p.Description?.rich_text?.[0]?.plain_text ?? '',
        priority: (p.Priority?.select?.name ?? 'Low').toLowerCase(),
        col: STATUS_REVERSE[notionStatus] ?? 'suggested',
        submittedBy: p['Submitted by']?.rich_text?.[0]?.plain_text ?? '',
        submittedAt: p['Submitted at']?.date?.start ?? null,
      };
    });
    return res.status(200).json(cards);
  }

  if (req.method === 'PATCH') {
    const { id, col } = req.body;
    if (!id || !col) return res.status(400).json({ error: 'id and col required' });

    const notionStatus = STATUS_MAP[col];
    if (!notionStatus) return res.status(400).json({ error: `Unknown col: ${col}` });

    await notion.pages.update({
      page_id: id,
      properties: { Status: { select: { name: notionStatus } } },
    });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
};
