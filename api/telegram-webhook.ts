import { dataset } from "../data/dataset";
import { ensureEpisodeDatabaseLoaded, searchEpisodeDatabase } from "../lib/episodeIntelligence";
import { extractSeasonEpisode, searchCatalogLocally } from "../lib/searchEngine";
import { upsertFirestoreDoc } from "../lib/serverFirestore";

/**
 * Telegram Bot Webhook:
 * 1. Verifies X-Telegram-Bot-Api-Secret-Token when TELEGRAM_WEBHOOK_SECRET is configured.
 * 2. Automatically syncs new/edited `channel_post` episodes into Firestore:
 *    - High-confidence match (>= 72) -> `episode_overrides`
 *    - Low-confidence / unmatched post -> `telegram_pending_posts` (for 1-click admin review)
 * 3. Handles `inline_query` searches across the full 1,150+ segment database.
 */
export default async function handler(req: any, res: any) {
  try {
    if (req.method !== 'POST') {
      return res.status(200).json({
        status: 'Online',
        features: ['inline_query', 'channel_post_auto_sync', 'secret_token_verification'],
        message: 'DET Finder Telegram Intelligence Webhook is online.',
      });
    }

    // Security: Verify Telegram webhook secret token when configured
    const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (expectedSecret) {
      const provided = req.headers?.['x-telegram-bot-api-secret-token'];
      if (provided !== expectedSecret) {
        return res.status(401).json({ error: 'Invalid Telegram secret token' });
      }
    }

    const update = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!update) {
      return res.status(200).json({ success: true, note: 'Empty update' });
    }

    // Ensure lazy 1,150+ episode database chunk is loaded before matching
    await ensureEpisodeDatabaseLoaded();

    // === 1. AUTOMATIC CHANNEL POST SYNC ===
    const post = update.channel_post || update.edited_channel_post;
    if (post) {
      const rawText = String(post.text || post.caption || '').trim();
      const msgId = String(post.message_id || '');
      const username = post.chat?.username || process.env.TELEGRAM_CHANNEL_USERNAME || 'Doraemonevrtamilepisode';
      const tgLink = msgId ? `https://t.me/${username}/${msgId}` : '';

      if (!rawText || rawText.length < 4) {
        return res.status(200).json({ success: true, note: 'Ignored empty channel post' });
      }

      const { season, episode, year } = extractSeasonEpisode(rawText);
      const indiaSeason = season !== undefined ? `Season ${season}` : undefined;
      const indiaEp = episode !== undefined ? `Episode ${episode}` : undefined;
      const matches = searchEpisodeDatabase(rawText, { season, episode, year, limit: 1 });
      const top = matches[0];

      if (top && top.id && top.confidence >= 72) {
        const writeRes = await upsertFirestoreDoc('episode_overrides', top.id, {
          id: top.id,
          en: top.title,
          ...(indiaSeason ? { indiaSeason } : top.indiaSeason ? { indiaSeason: top.indiaSeason } : {}),
          ...(indiaEp ? { indiaEp } : top.indiaEpisode ? { indiaEp: top.indiaEpisode } : {}),
          indiaStatus: indiaSeason && indiaEp ? 'verified' : top.indiaMappingStatus || 'year_mapped',
          tgLink,
          tgMsgId: msgId,
          status: 'verified',
          note: `Auto-synced from Telegram @${username} post #${msgId}`,
          updatedAt: new Date(),
        });
        return res.status(200).json({
          success: true,
          mode: 'auto_synced',
          episodeId: top.id,
          episodeTitle: top.title,
          confidence: top.confidence,
          firestore: writeRes,
        });
      }

      // Queue unmatched / low-confidence post for 1-click admin mapping
      const queueRes = await upsertFirestoreDoc('telegram_pending_posts', `tg-${username}-${msgId}`, {
        tgMsgId: msgId,
        channel: username,
        tgLink,
        rawText: rawText.slice(0, 600),
        detectedSeason: indiaSeason || '',
        detectedEpisode: indiaEp || '',
        candidateEpisodeId: top?.id || '',
        candidateTitle: top?.title || '',
        candidateConfidence: top?.confidence || 0,
        status: 'pending',
        createdAt: new Date(),
      });

      return res.status(200).json({
        success: true,
        mode: 'queued_for_review',
        tgMsgId: msgId,
        firestore: queueRes,
      });
    }

    // === 2. INLINE QUERY SEARCH ===
    if (!update.inline_query) {
      return res.status(200).json({ success: true, note: 'Update ignored (not inline_query or channel_post)' });
    }

    const queryId = update.inline_query.id;
    const queryText = (update.inline_query.query || '').trim();

    let results = dataset;
    let episodeHeader = '';

    if (queryText) {
      const smartResult = searchCatalogLocally(queryText, dataset, 'All');
      results = smartResult.matches;

      const topEp = smartResult.episodeMatches?.[0];
      if (topEp) {
        const refParts = [
          topEp.indiaSeason
            ? `${topEp.indiaSeason}${topEp.indiaEpisode ? ` ${topEp.indiaEpisode}` : ''}${topEp.indiaMappingStatus === 'year_mapped' ? ' (Est.)' : ''}`
            : '',
          topEp.japanRef || '',
        ].filter(Boolean);
        const tag =
          topEp.verificationStatus === 'community_verified'
            ? 'Community Verified'
            : topEp.verificationStatus === 'verified'
              ? 'Verified'
              : topEp.verificationStatus === 'year_mapped'
                ? 'Year-Based Est.'
                : 'AI Est.';
        const langTitles = [
          topEp.taTitle ? `TA: ${topEp.taTitle}` : '',
          topEp.hiTitle ? `HI: ${topEp.hiTitle}` : '',
        ]
          .filter(Boolean)
          .join('\n');
        episodeHeader = `📺 *${topEp.title}* [${tag}]${refParts.length ? `\n${refParts.join(' • ')}` : ''}${langTitles ? `\n${langTitles}` : ''}${topEp.telegramLink ? `\n[Direct Episode Link](${topEp.telegramLink})` : ''}\n\n`;
      }
    }

    const limitedResults = results.slice(0, 50);

    const inlineResults = limitedResults.map((item: any) => {
      const link = item.telegram_link || 'https://t.me/doraemon_ever_tamil';
      const seasonBadge = item.season ? ` [${item.season}]` : '';
      const messageText = `${episodeHeader}🎬 *${item.title}*${seasonBadge}\n\n${item.description}\n\n[Watch / Download Here](${link})`;

      return {
        type: 'article',
        id: String(item.id),
        title: `${item.title}${seasonBadge}`,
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
    return res.status(200).json({ error: 'Fatal Webhook Error', message: error.message });
  }
}
