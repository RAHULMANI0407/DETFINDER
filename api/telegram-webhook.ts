import { dataset } from "../data/dataset";

export default async function handler(req: any, res: any) {
  try {
    if (req.method !== 'POST') {
      return res.status(200).json({ 
        status: 'Online', 
        message: 'Webhook is running perfectly with static imports! Waiting for Telegram POST requests.' 
      });
    }

    // Safely parse the body if Vercel passes it as a string
    const update = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    
    if (!update || !update.inline_query) {
      return res.status(200).json({ success: true, note: 'Not an inline query' });
    }

    const queryId = update.inline_query.id;
    const queryText = (update.inline_query.query || '').toLowerCase().trim();

    let results = dataset;
    if (queryText) {
      results = dataset.filter((item: any) =>
        (item.title && item.title.toLowerCase().includes(queryText)) ||
        (item.description && item.description.toLowerCase().includes(queryText))
      );
    }
    const limitedResults = results.slice(0, 50);

    const inlineResults = limitedResults.map((item: any) => {
      const link = item.telegram_link || 'https://google.com';
      const messageText = `🎬 *${item.title}*\n\n${item.description}\n\n[Watch / Download Here](${link})`;

      return {
        type: 'article',
        id: String(item.id),
        title: item.title,
        description: item.description,
        thumb_url: item.image || undefined,
        input_message_content: {
          message_text: messageText,
          parse_mode: 'Markdown',
        },
      };
    });

    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      return res.status(200).json({ error: 'BOT_TOKEN is missing in Vercel' });
    }

    const telegramApiUrl = `https://api.telegram.org/bot${botToken}/answerInlineQuery`;
    
    const response = await fetch(telegramApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inline_query_id: queryId,
        results: inlineResults,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({ error: 'Telegram API Error', details: errText });
    }

    return res.status(200).json({ success: true, mapped_count: inlineResults.length });

  } catch (error: any) {
    return res.status(200).json({ error: 'Fatal Webhook Error', message: error.message, stack: error.stack });
  }
}
