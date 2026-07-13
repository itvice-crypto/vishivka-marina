const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

function escapeHTML(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatMessage(data) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  const categoryEmojis = {
    'Шевроны': '🏷',
    'Вышивка на одежде': '👕',
    'Именная вышивка': '✍️',
    'Вышивка на аксессуарах': '🎒',
    'Интерьерная вышивка': '🖼',
  };

  const lines = [
    '🔔 <b>НОВАЯ ЗАЯВКА С САЙТА</b>',
    '',
    `📅 ${dateStr} в ${timeStr}`,
    '',
    '━━━━━━━━━━━━━━━━━',
    '',
  ];

  if (data.name) lines.push(`👤 <b>Имя:</b> ${escapeHTML(data.name)}`);
  
  if (data.contact) {
    if (data.contact.startsWith('@')) {
      lines.push(`📱 <b>Контакт:</b> <a href="https://t.me/${data.contact.slice(1)}">${escapeHTML(data.contact)}</a>`);
    } else {
      lines.push(`📱 <b>Контакт:</b> ${escapeHTML(data.contact)}`);
    }
  }

  if (data.category) {
    const emoji = categoryEmojis[data.category] || '📌';
    lines.push(`${emoji} <b>Категория:</b> ${escapeHTML(data.category)}`);
  }

  if (data.message) {
    lines.push('');
    lines.push('📝 <b>Описание заказа:</b>');
    lines.push(escapeHTML(data.message));
  }

  lines.push('');
  lines.push('━━━━━━━━━━━━━━━━━');
  lines.push('💡 <i>Ответьте клиенту в Telegram</i>');

  return lines.join('\n');
}

async function sendToTelegram(message) {
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Telegram API error: ${JSON.stringify(error)}`);
  }
  return response.json();
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    if (!BOT_TOKEN || !CHAT_ID) {
      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    const params = new URLSearchParams(event.body);
    
    if (params.get('bot-field')) {
      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    const data = {
      name: params.get('name') || '',
      contact: params.get('contact') || '',
      category: params.get('category') || '',
      message: params.get('message') || '',
    };

    const message = formatMessage(data);
    await sendToTelegram(message);

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (error) {
    console.error('Ошибка:', error);
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  }
};