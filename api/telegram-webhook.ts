export default async function handler(req: any, res: any) {
  try {
    // 1. If someone visits the URL in a browser, show them this instead of crashing
    if (req.method !== 'POST') {
      return res.status(200).json({ 
        status: 'Online', 
        message: 'Webhook is running perfectly! Waiting for Telegram POST requests.' 
      });
    }

    const update = req.body;
    if (!update || !update.inline_query) {
      return res.status(200).json({ success: true, note: 'Not an inline query' });
    }

    const queryId = update.inline_query.id;
    const queryText = (update.inline_query.query || '').toLowerCase().trim();

    // 2. Dynamically import the dataset (prevents Vercel cold-boot crashes)
    let dataset = [];
    try {
      const dataModule = await import('../data/dataset');
      dataset = dataModule.dataset || [];
    } catch (importErr: any) {
      return res.status(200).json({ error: "Dataset import failed", details: importErr.message });
    }

    // 3. Search the dataset
    let results = dataset;
    if (queryText) {
      results = dataset.filter((item: any) =>
        (item.title && item.title.toLowerCase().includes(queryText)) ||
        (item.description && item.description.toLowerCase().includes(queryText))
      );
    }
    const limitedResults = results.slice(0, 50);

    // 4. Map the results for Telegram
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

    // 5. Send results to Telegram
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
    // If absolutely anything fails, send the error back as JSON so we can read it
    return res.status(200).json({ error: 'Fatal Webhook Error', message: error.message });
  }
}
