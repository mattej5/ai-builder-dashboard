const { Client } = require('@notionhq/client');

const notion = new Client({ auth: process.env.NOTION_TOKEN });
const DB = process.env.NOTION_DATABASE_ID;

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, why, how, submittedBy } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const description = [why, how].filter(Boolean).join('\n\n');

  await notion.pages.create({
    parent: { database_id: DB },
    properties: {
      Name:           { title: [{ text: { content: name } }] },
      Description:    { rich_text: [{ text: { content: description } }] },
      'Submitted by': { rich_text: [{ text: { content: submittedBy || '' } }] },
      Status:         { select: { name: 'Suggested' } },
      Priority:       { select: { name: 'Medium' } },
      'Submitted at': { date: { start: new Date().toISOString() } },
    },
  });

  return res.status(201).json({ ok: true });
};
