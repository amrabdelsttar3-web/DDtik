const express = require('express');
const axios = require('axios');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: {
        error: ' „  Ã«Ê“ Õœ «·ÿ·»« . Õ«Ê· „—… √Œ—Ï »⁄œ 15 œﬁÌﬁ….',
        success: false
    }
});

app.use('/api/', limiter);

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS ? 
    process.env.ALLOWED_ORIGINS.split(',') : 
    ['http://localhost:3000', 'http://localhost:8080', 'http://127.0.0.1:8080'];

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static('.'));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: '«·Œ«œ„ Ì⁄„· »‘ﬂ· ÿ»Ì⁄Ì',
        timestamp: new Date().toISOString()
    });
});

// TikTok URL validation
function isValidTikTokUrl(url) {
    const tiktokPatterns = [
        /^https?:\/\/(www\.)?tiktok\.com\/@[\w.-]+\/video\/\d+/,
        /^https?:\/\/vm\.tiktok\.com\/[\w\d]+/,
        /^https?:\/\/vt\.tiktok\.com\/[\w\d]+/,
        /^https?:\/\/m\.tiktok\.com\/v\/\d+/,
        /^https?:\/\/(www\.)?tiktok\.com\/t\/[\w\d]+/
    ];
    
    return tiktokPatterns.some(pattern => pattern.test(url));
}

// TikTok download endpoint
app.get('/api/download-tiktok', async (req, res) => {
    try {
        const { url } = req.query;

        // Validate input
        if (!url) {
            return res.status(400).json({
                success: false,
                error: '—«»ÿ «·›ÌœÌÊ „ÿ·Ê»'
            });
        }

        // Validate TikTok URL
        if (!isValidTikTokUrl(url)) {
            return res.status(400).json({
                success: false,
                error: '—«»ÿ TikTok €Ì— ’«·Õ'
            });
        }

        // Check if RapidAPI key is configured
        if (!process.env.RAPIDAPI_KEY || process.env.RAPIDAPI_KEY === 'your_rapidapi_key_here') {
            return res.status(500).json({
                success: false,
                error: '„› «Õ RapidAPI €Ì— „ıﬂÊ‰. Ì—ÃÏ ≈⁄œ«œ «·„› «Õ ›Ì „·› .env'
            });
        }

        console.log('Processing TikTok URL:', url);

        // Call RapidAPI
        const response = await axios.get('https://tiktok-video-no-watermark2.p.rapidapi.com/analyze', {
            params: {
                url: url,
                hd: '1'
            },
            headers: {
                'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
                'X-RapidAPI-Host': process.env.RAPIDAPI_HOST || 'tiktok-video-no-watermark2.p.rapidapi.com'
            },
            timeout: 30000 // 30 seconds timeout
        });

        console.log('RapidAPI Response:', response.data);

        // Check if the response is successful
        if (!response.data || !response.data.data) {
            return res.status(400).json({
                success: false,
                error: '·„ Ì „ «·⁄ÀÊ— ⁄·Ï «·›ÌœÌÊ √Ê «·—«»ÿ €Ì— ’«·Õ'
            });
        }

        const videoData = response.data.data;

        // Extract download URL (try different possible fields)
        let downloadUrl = videoData.hdplay || videoData.play || videoData.wmplay;
        
        if (!downloadUrl) {
            return res.status(400).json({
                success: false,
                error: '·„ Ì „ «·⁄ÀÊ— ⁄·Ï —«»ÿ «· Õ„Ì·'
            });
        }

        // Return success response
        res.json({
            success: true,
            data: {
                downloadUrl: downloadUrl,
                title: videoData.title || 'TikTok Video',
                author: videoData.author?.unique_id || 'Unknown',
                duration: videoData.duration || 0,
                thumbnail: videoData.cover || videoData.origin_cover
            }
        });

    } catch (error) {
        console.error('API Error:', error.message);

        // Handle specific error types
        if (error.code === 'ECONNABORTED') {
            return res.status(408).json({
                success: false,
                error: '«‰ Â  „Â·… «·« ’«·. Õ«Ê· „—… √Œ—Ï.'
            });
        }

        if (error.response) {
            const status = error.response.status;
            
            if (status === 429) {
                return res.status(429).json({
                    success: false,
                    error: ' „  Ã«Ê“ Õœ «·ÿ·»« . Õ«Ê· „—… √Œ—Ï »⁄œ ﬁ·Ì·.'
                });
            } else if (status === 401 || status === 403) {
                return res.status(401).json({
                    success: false,
                    error: 'Œÿ√ ›Ì «· ’—ÌÕ.  Õﬁﬁ „‰ „› «Õ RapidAPI.'
                });
            } else if (status === 404) {
                return res.status(404).json({
                    success: false,
                    error: '«·›ÌœÌÊ €Ì— „ÊÃÊœ √Ê „Õ–Ê›.'
                });
            }
        }

        // Generic error
        res.status(500).json({
            success: false,
            error: 'ÕœÀ Œÿ√ ›Ì «·Œ«œ„. Õ«Ê· „—… √Œ—Ï.'
        });
    }
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: '«·’›Õ… €Ì— „ÊÃÊœ…'
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Server Error:', error);
    res.status(500).json({
        success: false,
        error: 'Œÿ√ ›Ì «·Œ«œ„'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(` «·Œ«œ„ Ì⁄„· ⁄·Ï «·„‰›– ${PORT}`);
    console.log(` «·Ê’Ê· «·„Õ·Ì: http://localhost:${PORT}`);
    console.log(` ›Õ’ «·’Õ…: http://localhost:${PORT}/api/health`);
    
    if (!process.env.RAPIDAPI_KEY || process.env.RAPIDAPI_KEY === 'your_rapidapi_key_here') {
        console.log('   Õ–Ì—: „› «Õ RapidAPI €Ì— „ıﬂÊ‰. Ì—ÃÏ ≈⁄œ«œ RAPIDAPI_KEY ›Ì „·› .env');
    }
});

module.exports = app;
