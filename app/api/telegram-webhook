import type { VercelRequest, VercelResponse } from "@vercel/node";
import { dataset } from "../data/dataset";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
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

      // ==========================================
      // DATABASE SEARCH LOGIC
      // ==========================================
      let results = dataset;
      if (queryText) {
        results = dataset.filter((item) =>
          item.title.toLowerCase().includes(queryText) ||
          item.description.toLowerCase().includes(queryText) ||
          item.keywords.some((kw) => kw.toLowerCase().includes(queryText))
        );
      }
      
      // Limit to 50 results (Telegram's maximum for answerInlineQuery)
      const limitedResults = results.slice(0, 50);
      // ==========================================

      // Map the results into Telegram's required InlineQueryResultArticle format
      const inlineResults = limitedResults.map((item) => {
        // Markdown-formatted message text with link
        const messageText = `🎬 *${item.title}*\n\n${item.description}\n\n[Watch / Download Here](${item.telegram_link || 'https://google.com'})`;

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
        console.error('BOT_TOKEN environment variable is not set.');
        return res.status(200).json({ error: 'Missing token' }); // Return 200 to stop retries
      }

      // Send the mapped results back to Telegram via answerInlineQuery
      const telegramApiUrl = `https://api.telegram.org/bot${botToken}/answerInlineQuery`;
      const telegramResponse = await fetch(telegramApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inline_query_id: queryId,
          results: inlineResults,
        }),
      });

      if (!telegramResponse.ok) {
        const errorData = await telegramResponse.text();
        console.error('Telegram API Error:', errorData);
      }
    }

    // Always return a 200 OK status upon success (or handled error)
    // to prevent Telegram from continually retrying the webhook.
    return res.status(200).json({ success: true });

  } catch (error) {
    console.error('Webhook processing error:', error);
    // Return 200 even on catch to stop Telegram retries
    return res.status(200).json({ success: false });
  }
}
