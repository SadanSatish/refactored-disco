const { google } = require('googleapis');
const env = require('../config/env');
const logger = require('../utils/logger');

class YouTubeService {
  constructor() {
    this.apiKey = env.youtube.apiKey;
    this.yt = this.apiKey
      ? google.youtube({ version: 'v3', auth: this.apiKey })
      : null;

    if (!this.yt) logger.warn('YouTube API key not configured — using fallback search URLs');
  }

  _fallbackUrl(subject, topic) {
    const q = encodeURIComponent(`${subject} ${topic} tutorial`);
    return {
      videoId: null,
      title: `${subject} — ${topic}`,
      url: `https://www.youtube.com/results?search_query=${q}`,
      thumbnail: null,
      channelName: 'YouTube Search',
      isSearchFallback: true,
    };
  }

  async search(subject, topic, languageCode = 'en') {
    if (!this.yt) return [this._fallbackUrl(subject, topic)];

    try {
      const query = `${subject} ${topic} tutorial lecture`;
      const res = await this.yt.search.list({
        part: ['snippet'],
        q: query,
        type: ['video'],
        maxResults: 5,
        relevanceLanguage: languageCode,
        videoCategoryId: '27', // Education
        safeSearch: 'strict',
      });

      const items = res.data.items || [];
      if (!items.length) return [this._fallbackUrl(subject, topic)];

      return items.map((item) => ({
        videoId: item.id.videoId,
        title: item.snippet.title,
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        thumbnail: item.snippet.thumbnails?.medium?.url || null,
        channelName: item.snippet.channelTitle,
        isSearchFallback: false,
      }));
    } catch (err) {
      logger.error('YouTube search error:', err.message);
      return [this._fallbackUrl(subject, topic)];
    }
  }
}

module.exports = new YouTubeService();
