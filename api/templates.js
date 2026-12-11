const { auth } = require('../lib/db');
// Lista os modelos aprovados (precisa da variável WABA_ID). Sem ela, a tela deixa digitar o nome.
module.exports = async (req, res) => {
  if (!auth(req, res)) return;
  if (!process.env.WABA_ID) return res.json({ lista: [], aviso: 'Sem WABA_ID' });
  try {
    const base = process.env.GRAPH_BASE || 'https://graph.facebook.com';
    const r = await fetch(`${base}/v21.0/${process.env.WABA_ID}/message_templates?status=APPROVED&limit=100&fields=name,language,components`,
      { headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN } });
    const j = await r.json();
    if (!r.ok) return res.json({ lista: [], aviso: (j.error && j.error.message) || 'Erro ' + r.status });
    res.json({ lista: (j.data || []).map(t => ({ nome: t.name, idioma: t.language,
      corpo: ((t.components || []).find(c => c.type === 'BODY') || {}).text || '' })) });
  } catch (e) { res.json({ lista: [], aviso: e.message }); }
};
