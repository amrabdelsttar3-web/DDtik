require('dotenv').config();

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const helmet = require('helmet');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Rate limiting
const rateLimiter = new RateLimiterMemory({
    keyGenerator: (req) => req.ip,
    points: 10, // Number of requests
    duration: 60, // Per 60 seconds
});

// Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:", "http:"],
            scriptSrc: ["'self'"],
            connectSrc: ["'self'"]
        }
    }
}));

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname)));

// Rate limiting middleware
app.use(async (req, res, next) => {
    try {
        await rateLimiter.consume(req.ip);
        next();
    } catch (rejRes) {
        res.status(429).json({
            success: false,
            message: 'طھظ… طھط¬ط§ظˆط² ط§ظ„ط­ط¯ ط§ظ„ظ…ط³ظ…ظˆط­ ظ…ظ† ط§ظ„ط·ظ„ط¨ط§طھطŒ ظٹط±ط¬ظ‰ ط§ظ„ظ…ط­ط§ظˆظ„ط© ظ„ط§ط­ظ‚ط§ظ‹'
        });
    }
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// TikTok video info endpoint using RapidAPI
app.post('/api/video-info', async (req, res) => {
    try {
        const { url } = req.body;

        if (!url || !isValidTikTokUrl(url)) {
            return res.status(400).json({
                success: false,
                message: 'ط±ط§ط¨ط· طھظٹظƒ طھظˆظƒ ط؛ظٹط± طµط§ظ„ط­'
            });
        }

        // Try RapidAPI first
        const rapidApiData = await getRapidApiVideoData(url);
        
        if (rapidApiData) {
            return res.json({
                success: true,
                data: rapidApiData
            });
        }

        // Fallback to original method
        const videoData = await extractTikTokData(url);
        
        if (!videoData) {
            return res.status(404).json({
                success: false,
                message: 'ظ„ظ… ظٹطھظ… ط§ظ„ط¹ط«ظˆط± ط¹ظ„ظ‰ ط§ظ„ظپظٹط¯ظٹظˆ ط£ظˆ ط£ظ†ظ‡ ط؛ظٹط± ظ…طھط§ط­'
            });
        }

        res.json({
            success: true,
            data: videoData
        });

    } catch (error) {
        console.error('Error extracting TikTok data:', error);
        res.status(500).json({
            success: false,
            message: 'ط­ط¯ط« ط®ط·ط£ ظپظٹ ط§ط³طھط®ط±ط§ط¬ ط¨ظٹط§ظ†ط§طھ ط§ظ„ظپظٹط¯ظٹظˆ'
        });
    }
});

// RapidAPI TikTok video data function
async function getRapidApiVideoData(url) {
    try {
        const options = {
            method: 'GET',
            url: 'https://tiktok-video-no-watermark2.p.rapidapi.com/',
            params: {
                url: url,
                hd: '1'
            },
            headers: {
                'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
                'X-RapidAPI-Host': process.env.RAPIDAPI_HOST
            }
        };

        const response = await axios.request(options);
        
        if (response.data && response.data.data) {
            const data = response.data.data;
            
            return {
                title: data.title || 'ظپظٹط¯ظٹظˆ طھظٹظƒ طھظˆظƒ',
                author: `@${data.author?.unique_id || data.author?.nickname || 'username'}`,
                thumbnail: data.cover || data.origin_cover,
                downloadUrl: data.hdplay || data.play || data.wmplay,
                duration: formatDuration(data.duration),
                views: formatViews(data.play_count),
                likes: formatViews(data.digg_count),
                comments: formatViews(data.comment_count),
                shares: formatViews(data.share_count),
                music: data.music_info?.title || 'ظ…ظˆط³ظٹظ‚ظ‰ ط£طµظ„ظٹط©'
            };
        }

        return null;
    } catch (error) {
        console.error('RapidAPI Error:', error.response?.data || error.message);
        return null;
    }
}

// Download video endpoint
app.get('/api/download/:videoId', async (req, res) => {
    try {
        const { videoId } = req.params;
        
        // In a real implementation, you would:
        // 1. Validate the video ID
        // 2. Get the actual video URL without watermark
        // 3. Stream the video to the client
        
        res.json({
            success: true,
            message: 'طھظ… ط¥ظ†ط´ط§ط، ط±ط§ط¨ط· ط§ظ„طھط­ظ…ظٹظ„ ط¨ظ†ط¬ط§ط­',
            downloadUrl: `https://example.com/download/${videoId}`
        });

    } catch (error) {
        console.error('Error generating download link:', error);
        res.status(500).json({
            success: false,
            message: 'ظپط´ظ„ ظپظٹ ط¥ظ†ط´ط§ط، ط±ط§ط¨ط· ط§ظ„طھط­ظ…ظٹظ„'
        });
    }
});

// Validate TikTok URL
function isValidTikTokUrl(url) {
    const tiktokPatterns = [
        /^https?:\/\/(www\.)?tiktok\.com\/@[\w.-]+\/video\/\d+/,
        /^https?:\/\/(vm|vt)\.tiktok\.com\/[\w\d]+/,
        /^https?:\/\/m\.tiktok\.com\/v\/\d+/
    ];
    
    return tiktokPatterns.some(pattern => pattern.test(url));
}

// Extract TikTok video data
async function extractTikTokData(url) {
    try {
        // Clean and normalize URL
        const cleanUrl = await resolveShortUrl(url);
        
        // Get video page HTML
        const response = await axios.get(cleanUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Accept-Encoding': 'gzip, deflate',
                'Connection': 'keep-alive',
                'Upgrade-Insecure-Requests': '1'
            },
            timeout: 10000
        });

        const $ = cheerio.load(response.data);
        
        // Extract video data from script tags
        const scriptTags = $('script');
        let videoData = null;

        scriptTags.each((i, script) => {
            const content = $(script).html();
            if (content && content.includes('window.__INITIAL_STATE__')) {
                try {
                    const match = content.match(/window\.__INITIAL_STATE__\s*=\s*({.+?});/);
                    if (match) {
                        const data = JSON.parse(match[1]);
                        videoData = extractVideoInfo(data);
                    }
                } catch (e) {
                    // Continue searching
                }
            }
        });

        // Fallback: extract from meta tags
        if (!videoData) {
            videoData = extractFromMetaTags($);
        }

        return videoData;

    } catch (error) {
        console.error('Error extracting TikTok data:', error);
        
        // Return mock data for demo purposes
        return {
            title: 'ظپظٹط¯ظٹظˆ طھظٹظƒ طھظˆظƒ',
            author: '@username',
            thumbnail: 'https://via.placeholder.com/300x400/3b82f6/ffffff?text=TikTok+Video',
            downloadUrl: '/api/download/demo123',
            duration: '15s',
            views: '1.2M'
        };
    }
}

// Extract video info from TikTok data
function extractVideoInfo(data) {
    try {
        const videoDetail = data?.ItemModule?.video || data?.videoDetail;
        
        if (!videoDetail) return null;

        return {
            title: videoDetail.desc || 'ظپظٹط¯ظٹظˆ طھظٹظƒ طھظˆظƒ',
            author: `@${videoDetail.author?.uniqueId || 'username'}`,
            thumbnail: videoDetail.video?.cover || videoDetail.video?.dynamicCover,
            downloadUrl: videoDetail.video?.downloadAddr || videoDetail.video?.playAddr,
            duration: formatDuration(videoDetail.video?.duration),
            views: formatViews(videoDetail.stats?.playCount)
        };
    } catch (error) {
        console.error('Error extracting video info:', error);
        return null;
    }
}

// Extract from meta tags as fallback
function extractFromMetaTags($) {
    const title = $('meta[property="og:title"]').attr('content') || 
                  $('meta[name="twitter:title"]').attr('content') || 
                  'ظپظٹط¯ظٹظˆ طھظٹظƒ طھظˆظƒ';
    
    const thumbnail = $('meta[property="og:image"]').attr('content') || 
                      $('meta[name="twitter:image"]').attr('content');
    
    return {
        title: title,
        author: '@username',
        thumbnail: thumbnail,
        downloadUrl: '/api/download/demo123',
        duration: '15s',
        views: '1M'
    };
}

// Resolve short URLs
async function resolveShortUrl(url) {
    try {
        if (url.includes('vm.tiktok.com') || url.includes('vt.tiktok.com')) {
            const response = await axios.head(url, {
                maxRedirects: 5,
                timeout: 5000
            });
            return response.request.res.responseUrl || url;
        }
        return url;
    } catch (error) {
        return url;
    }
}

// Format duration
function formatDuration(seconds) {
    if (!seconds) return '15s';
    
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    
    if (mins > 0) {
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `${secs}s`;
}

// Format view count
function formatViews(count) {
    if (!count) return '1M';
    
    if (count >= 1000000) {
        return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
        return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
}

// Unified download endpoint (GET)
app.get('/api/download-tiktok', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url || !isValidTikTokUrl(url)) {
      return res.status(400).json({ success: false, error: 'رابط تيك توك غير صالح' });
    }

    const rapidApiData = await getRapidApiVideoData(url);
    if (rapidApiData && rapidApiData.downloadUrl) {
      return res.json({
        success: true,
        downloadUrl: rapidApiData.downloadUrl,
        videoInfo: {
          title: rapidApiData.title,
          author: rapidApiData.author,
          thumbnail: rapidApiData.thumbnail,
          duration: rapidApiData.duration
        }
      });
    }

    const fallbackData = await extractTikTokData(url);
    if (!fallbackData || !fallbackData.downloadUrl) {
      return res.status(404).json({ success: false, error: 'لم يتم العثور على رابط التحميل' });
    }

    return res.json({
      success: true,
      downloadUrl: fallbackData.downloadUrl,
      videoInfo: {
        title: fallbackData.title,
        author: fallbackData.author,
        thumbnail: fallbackData.thumbnail,
        duration: fallbackData.duration
      }
    });

  } catch (error) {
    console.error('Download endpoint error:', error);
    return res.status(500).json({ success: false, error: 'حدث خطأ في الخادم' });
  }
});
// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'ط§ظ„ط®ط§ط¯ظ… ظٹط¹ظ…ظ„ ط¨ط´ظƒظ„ ط·ط¨ظٹط¹ظٹ',
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        message: 'ط­ط¯ط« ط®ط·ط£ ظپظٹ ط§ظ„ط®ط§ط¯ظ…'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'ط§ظ„طµظپط­ط© ط؛ظٹط± ظ…ظˆط¬ظˆط¯ط©'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`ًںڑ€ ddtik server is running on port ${PORT}`);
    console.log(`ًں“± Visit: http://localhost:${PORT}`);
});

module.exports = app;
