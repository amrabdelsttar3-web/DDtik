require('dotenv').config();
const axios = require('axios');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    const url = (event.queryStringParameters && event.queryStringParameters.url) || '';
    if (!url) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ success: false, error: 'يرجى إرسال رابط TikTok في المعلمة url' })
      };
    }

    const rapidApiHost = process.env.RAPIDAPI_HOST || 'tiktok-video-no-watermark2.p.rapidapi.com';
    const rapidApiKey = process.env.RAPIDAPI_KEY;

    if (!rapidApiKey) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ success: false, error: 'RapidAPI غير مهيأ. أضف RAPIDAPI_KEY إلى بيئة الاستضافة.' })
      };
    }

    const options = {
      method: 'GET',
      url: `https://${rapidApiHost}/`,
      params: { url, hd: '1' },
      headers: {
        'X-RapidAPI-Key': rapidApiKey,
        'X-RapidAPI-Host': rapidApiHost
      },
      timeout: 20000
    };

    const response = await axios.request(options);
    const payload = response.data || {};
    const data = payload.data || payload;

    const downloadUrl = data.hdplay || data.play || data.wmplay || data.video?.no_watermark || data.video?.play || data.video?.download_url;
    const videoInfo = {
      title: data.title || 'TikTok Video',
      author: `@${data.author?.unique_id || data.author?.nickname || 'unknown'}`,
      thumbnail: data.cover || data.origin_cover || data.video?.cover || null,
      duration: data.duration || null
    };

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: true, downloadUrl, videoInfo })
    };
  } catch (error) {
    const status = error.response?.status || 500;
    const message = error.response?.data || error.message || 'خطأ غير معروف';
    return {
      statusCode: status,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: false, error: typeof message === 'string' ? message : JSON.stringify(message) })
    };
  }
};
