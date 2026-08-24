const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const NEED_LABELS = {
  site: 'Сайт или лендинг',
  app: 'Веб- или мобильное приложение',
  ai: 'ИИ-агент или автоматизация',
};

const BUDGET_LABELS = {
  small: 'До $500',
  mid: '$500 — $2000',
  big: 'От $2000',
  discuss: 'Хочет обсудить',
};

const TIMING_LABELS = {
  asap: 'Как можно скорее',
  month: 'В течение месяца',
  quarter: 'В течение 2–3 месяцев',
  nohurry: 'Не горит, изучает варианты',
};

function buildMessage(body) {
  const lines = [
    'Новая заявка с лендинга:',
    `Имя: ${body.name}`,
    `Телефон: ${body.phone}`,
  ];
  if (body.contact) lines.push(`Telegram/email: ${body.contact}`);
  lines.push(
    `Нужно: ${NEED_LABELS[body.step1] || body.step1 || '—'}`,
    `Бюджет: ${BUDGET_LABELS[body.step2] || body.step2 || '—'}`,
    `Сроки: ${TIMING_LABELS[body.step3] || body.step3 || '—'}`,
  );
  return lines.join('\n');
}

async function sendTelegramMessage(botToken, chatId, text) {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  const data = await res.json();
  return data.ok === true;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      });
    }

    if (!body.name || !body.phone) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing name or phone' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      });
    }

    const sent = await sendTelegramMessage(env.BOT_TOKEN, env.MASTER_CHAT_ID, buildMessage(body));

    if (!sent) {
      return new Response(JSON.stringify({ ok: false, error: 'Telegram send failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    });
  },
};
