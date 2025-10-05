// Global variables
let isDownloading = false;
let videoUrlInput, downloadBtn, pasteBtn, messageContainer, successMessage, errorMessage;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    setupEventListeners();
    addVisualEffects();
});

// Initialize DOM elements
function initializeElements() {
    videoUrlInput = document.getElementById('videoUrl');
    downloadBtn = document.getElementById('downloadBtn');
    pasteBtn = document.getElementById('pasteBtn');
    messageContainer = document.getElementById('messageContainer');
    successMessage = document.getElementById('successMessage');
    errorMessage = document.getElementById('errorMessage');

    // Ensure all elements exist
    if (!videoUrlInput || !downloadBtn) {
        console.error('Required elements not found');
        return;
    }

    // Set initial state
    downloadBtn.disabled = true;
}

// Setup event listeners
function setupEventListeners() {
    if (videoUrlInput) {
        videoUrlInput.addEventListener('input', handleUrlInput);
        videoUrlInput.addEventListener('paste', handlePaste);
        videoUrlInput.addEventListener('keypress', handleKeyPress);
    }

    if (downloadBtn) {
        downloadBtn.addEventListener('click', handleDownload);
    }

    if (pasteBtn) {
        pasteBtn.addEventListener('click', handlePasteClick);
    }
}

// URL validation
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

// Handle URL input
function handleUrlInput() {
    if (!videoUrlInput || !downloadBtn) return;

    const url = videoUrlInput.value.trim();
    const isValid = url && isValidTikTokUrl(url);

    downloadBtn.disabled = !isValid || isDownloading;

    if (url && !isValid) {
        showError('Please enter a valid TikTok link');
    } else {
        hideMessages();
    }
}

// Handle paste event
function handlePaste(e) {
    setTimeout(() => {
        handleUrlInput();
        if (videoUrlInput && videoUrlInput.value.trim() && isValidTikTokUrl(videoUrlInput.value.trim())) {
            showSuccess('Valid TikTok link detected!');
        }
    }, 100);
}

// Handle Enter key press
function handleKeyPress(e) {
    if (e.key === 'Enter' && downloadBtn && !downloadBtn.disabled) {
        handleDownload();
    }
}

// Handle paste button click
async function handlePasteClick() {
    try {
        const text = await navigator.clipboard.readText();
        if (text && videoUrlInput) {
            videoUrlInput.value = text;
            handleUrlInput();
            if (isValidTikTokUrl(text.trim())) {
                showSuccess('Valid TikTok link detected!');
            }
        }
    } catch (err) {
        console.error('Failed to read clipboard:', err);
        showError('Unable to paste from clipboard. Please paste manually.');
    }
}

// Handle download
async function handleDownload() {
    if (isDownloading || !videoUrlInput || !downloadBtn) return;

    const url = videoUrlInput.value.trim();
    if (!isValidTikTokUrl(url)) {
        showError('Please enter a valid TikTok link');
        return;
    }

    isDownloading = true;
    downloadBtn.disabled = true;

    // Clear previous messages and preview
    hideMessages();
    hideVideoPreview();

    // Update button content safely
    const btnText = downloadBtn.querySelector('.btn-text');
    const btnLoading = downloadBtn.querySelector('.btn-loading');

    if (btnText) btnText.style.display = 'none';
    if (btnLoading) {
        btnLoading.style.display = 'inline-flex';
    }

    try {
        // Call the new Node.js API
        const result = await getVideoInfo(url);

        if (result.success) {
            showSuccess('Video extracted successfully!');
            
            // Show video preview with all data
            showVideoPreview(result.data);

            // Start download
            await downloadVideo(result.data.downloadUrl, result.data.title || 'tiktok-video');
            
            showSuccess('Video downloaded successfully!');
        } else {
            throw new Error(result.error || 'Failed to extract video');
        }

    } catch (error) {
        console.error('Download error:', error);
        showError(error.message || 'An error occurred during download. Please try again.');
    } finally {
        // Reset button state
        isDownloading = false;
        downloadBtn.disabled = false;

        if (btnText) btnText.style.display = 'inline';
        if (btnLoading) btnLoading.style.display = 'none';

        // Re-validate input
        handleUrlInput();
    }
}

// Get video information using RapidAPI
async function getVideoInfo(url) {
    try {
        // API configuration
        const RAPIDAPI_KEY = '1dffc86189mshc0e005f596cd8ccp1a8520jsnd1dbe6fd8374';
        const RAPIDAPI_HOST = 'tiktok-video-no-watermark2.p.rapidapi.com';
        
        // Check if running locally or on Netlify
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        
        if (isLocal) {
            // For local testing, use direct API call
            const apiUrl = `https://${RAPIDAPI_HOST}/`;
            
            const response = await fetch(apiUrl + '?' + new URLSearchParams({
                url: url,
                hd: '1'
            }), {
                method: 'GET',
                headers: {
                    'X-RapidAPI-Key': RAPIDAPI_KEY,
                    'X-RapidAPI-Host': RAPIDAPI_HOST
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            
            if (data && (data.data || data.hdplay || data.play)) {
                const videoData = data.data || data;
                const downloadUrl = videoData.hdplay || videoData.play || videoData.wmplay || 
                                  videoData.video?.no_watermark || videoData.video?.play || 
                                  videoData.video?.download_url;
                
                return {
                    success: true,
                    data: {
                        title: videoData.title || 'TikTok Video',
                        author: `@${videoData.author?.unique_id || videoData.author?.nickname || 'unknown'}`,
                        description: videoData.desc || videoData.title || '',
                        thumbnail: videoData.cover || videoData.origin_cover || videoData.video?.cover || null,
                        downloadUrl: downloadUrl,
                        duration: videoData.duration || null,
                        views: videoData.play_count || null,
                        likes: videoData.digg_count || null
                    }
                };
            } else {
                throw new Error('لم يتم العثور على بيانات الفيديو');
            }
        } else {
            // For production, use Netlify function
            const response = await fetch(`/.netlify/functions/download-tiktok?url=${encodeURIComponent(url)}`);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            
            if (result.success) {
                return {
                    success: true,
                    data: {
                        title: result.videoInfo?.title || 'TikTok Video',
                        author: result.videoInfo?.author || 'Unknown',
                        description: result.videoInfo?.title || '',
                        thumbnail: result.videoInfo?.thumbnail || null,
                        downloadUrl: result.downloadUrl,
                        duration: result.videoInfo?.duration || null,
                        views: null,
                        likes: null
                    }
                };
            } else {
                throw new Error(result.error || 'فشل في استخراج الفيديو');
            }
        }
        
    } catch (error) {
        console.error('Error getting video info:', error);
        return {
            success: false,
            error: error.message || 'حدث خطأ أثناء استخراج معلومات الفيديو'
        };
    }
}

// Download video function
async function downloadVideo(downloadUrl, title = 'tiktok-video') {
    try {
        if (!downloadUrl || downloadUrl === "#") {
            throw new Error('رابط التحميل غير متوفر');
        }
        
        // Clean the title for filename
        const cleanTitle = title.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_');
        
        // Check if it's a direct video URL or needs to be fetched
        if (downloadUrl.startsWith('http')) {
            try {
                // Try to download directly
                const response = await fetch(downloadUrl, {
                    method: 'GET',
                    mode: 'cors'
                });
                
                if (response.ok) {
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${cleanTitle}.mp4`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                    
                    showSuccess('تم تحميل الفيديو بنجاح!');
                } else {
                    // If direct download fails, try opening in new tab
                    const a = document.createElement('a');
                    a.href = downloadUrl;
                    a.download = `${cleanTitle}.mp4`;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    
                    showSuccess('تم فتح رابط التحميل في نافذة جديدة');
                }
            } catch (fetchError) {
                console.warn('Direct download failed, trying alternative method:', fetchError);
                
                // Fallback: open in new tab
                const a = document.createElement('a');
                a.href = downloadUrl;
                a.download = `${cleanTitle}.mp4`;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                
                showSuccess('تم فتح رابط التحميل في نافذة جديدة');
            }
        } else {
            throw new Error('رابط التحميل غير صحيح');
        }
        
    } catch (error) {
        console.error('Download error:', error);
        showError(error.message || 'فشل في تحميل الفيديو');
    }
}

// Show success message
function showSuccess(message) {
    hideMessages();
    if (successMessage) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        if (messageContainer) {
            messageContainer.style.display = 'block';
        }
    }
}

// Show error message
function showError(message) {
    hideMessages();
    if (errorMessage) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        if (messageContainer) {
            messageContainer.style.display = 'block';
        }
    }
}

// Hide all messages
function hideMessages() {
    if (messageContainer) {
        messageContainer.style.display = 'none';
    }
    if (successMessage) {
        successMessage.style.display = 'none';
    }
    if (errorMessage) {
        errorMessage.style.display = 'none';
    }
}

// Visual effects
function addVisualEffects() {
    // Add hover effects to buttons
    const buttons = document.querySelectorAll('.download-btn, .btn');
    buttons.forEach(button => {
        button.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        button.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });

    // Add focus effects to input
    if (videoUrlInput) {
        videoUrlInput.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.02)';
        });
        
        videoUrlInput.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    }
}

// Add click effect
function addClickEffect(element) {
    if (!element) return;

    // Create ripple effect
    const ripple = document.createElement('div');
    ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.6);
        transform: scale(0);
        animation: ripple 0.6s linear;
        pointer-events: none;
        left: 50%;
        top: 50%;
        width: 20px;
        height: 20px;
        margin-left: -10px;
        margin-top: -10px;
    `;

    element.style.position = 'relative';
    element.appendChild(ripple);

    // Remove ripple after animation
    setTimeout(() => {
        if (ripple.parentNode) {
            ripple.parentNode.removeChild(ripple);
        }
    }, 600);
}

// Add CSS animations dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    @keyframes bubble-float {
        0% {
            opacity: 1;
            transform: translateY(0) scale(0);
        }
        50% {
            opacity: 0.8;
            transform: translateY(-20px) scale(1);
        }
        100% {
            opacity: 0;
            transform: translateY(-40px) scale(0.5);
        }
    }
    
    @keyframes glow-pulse {
        0% {
            opacity: 0;
            transform: scale(0.8);
        }
        50% {
            opacity: 1;
            transform: scale(1.1);
        }
        100% {
            opacity: 0;
            transform: scale(1.3);
        }
    }
`;
document.head.appendChild(style);

// Smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Show video preview function
function showVideoPreview(videoData) {
    const videoPreview = document.getElementById('videoPreview');
    const thumbnail = document.getElementById('videoThumbnail');
    const title = document.getElementById('videoTitle');
    const author = document.getElementById('videoAuthor');
    const music = document.getElementById('videoMusic');
    const duration = document.getElementById('videoDuration');
    const views = document.getElementById('videoViews');
    const likes = document.getElementById('videoLikes');
    const comments = document.getElementById('videoComments');
    const shares = document.getElementById('videoShares');

    // Set video data
    if (thumbnail && videoData.thumbnail) {
        thumbnail.src = videoData.thumbnail;
        thumbnail.alt = videoData.title || 'Video Preview';
    }
    
    if (title) title.textContent = videoData.title || 'TikTok Video';
    if (author) author.textContent = videoData.author || '@username';
    if (music) music.textContent = videoData.music ? `🎵 ${videoData.music}` : '';
    
    // Set stats with values
    if (duration) {
        const durationValue = duration.querySelector('.stat-value');
        if (durationValue) durationValue.textContent = videoData.duration || '15s';
    }
    
    if (views) {
        const viewsValue = views.querySelector('.stat-value');
        if (viewsValue) viewsValue.textContent = videoData.views || '1M';
    }
    
    if (likes) {
        const likesValue = likes.querySelector('.stat-value');
        if (likesValue) likesValue.textContent = videoData.likes || '100K';
    }
    
    if (comments) {
        const commentsValue = comments.querySelector('.stat-value');
        if (commentsValue) commentsValue.textContent = videoData.comments || '5K';
    }
    
    if (shares) {
        const sharesValue = shares.querySelector('.stat-value');
        if (sharesValue) sharesValue.textContent = videoData.shares || '2K';
    }

    // Show preview with animation
    if (videoPreview) {
        videoPreview.style.display = 'block';
        videoPreview.classList.add('fade-in');
    }
}

// Hide video preview function
function hideVideoPreview() {
    const videoPreview = document.getElementById('videoPreview');
    if (videoPreview) {
        videoPreview.style.display = 'none';
        videoPreview.classList.remove('fade-in');
    }
}

// Network status handling
window.addEventListener('online', () => {
    showSuccess('Connection restored!');
});

window.addEventListener('offline', () => {
    showError('No internet connection. Please check your network.');
});

// FAQ functionality
function initializeFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        if (question && answer) {
            question.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                
                // Close all other FAQ items
                faqItems.forEach(otherItem => {
                    if (otherItem !== item) {
                        otherItem.classList.remove('active');
                    }
                });
                
                // Toggle current item
                if (isActive) {
                    item.classList.remove('active');
                } else {
                    item.classList.add('active');
                }
            });
        }
    });
}

// Initialize FAQ when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeFAQ();
});


