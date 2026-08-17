import { dataset } from "../data/dataset";

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const update = req.body;

    // Check if the update is an inline query from Telegram
    if (update && update.inline_query) {
      const queryId = update.inline_query.id;
      const queryText = update.inline_query.query.toLowerCase().trim();

      // Search your dataset
      let results = dataset;
      if (queryText) {
        results = dataset.filter((item) =>
          (item.title && item.title.toLowerCase().includes(queryText)) ||
          (item.description && item.description.toLowerCase().includes(queryText))
        );
      }
      
      const limitedResults = results.slice(0, 50);

      // Map the results for Telegram
      const inlineResults = limitedResults.map((item) => {
        const link = item.telegram_link || 'https://google.com';
        const messageText = `🎬 *${item.title}*\n\n${item.description}\n\n[Watch / Download Here](${link})`;

        return {
          type: 'article',
          id: item.id.toString(),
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
        console.error('BOT_TOKEN is missing!');
        return res.status(200).json({ error: 'Missing token' }); 
      }

      // Send to Telegram
      const telegramApiUrl = `https://api.telegram.org/bot${botToken}/answerInlineQuery`;
      await fetch(telegramApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inline_query_id: queryId,
          results: inlineResults,
        }),
      });
    }

    return res.status(200).json({ success: true });

  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(200).json({ success: false });
  }
}
