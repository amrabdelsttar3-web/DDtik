// Global variables
let isDownloading = false;
let videoUrlInput, downloadBtn, messageContainer, successMessage, errorMessage;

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
        showError('يرجى إدخال رابط TikTok صالح');
    } else {
        hideMessages();
    }
}

// Handle paste event
function handlePaste(e) {
    setTimeout(() => {
        handleUrlInput();
        if (videoUrlInput && videoUrlInput.value.trim() && isValidTikTokUrl(videoUrlInput.value.trim())) {
            showSuccess('تم اكتشاف رابط TikTok صالح!');
        }
    }, 100);
}

// Handle Enter key press
function handleKeyPress(e) {
    if (e.key === 'Enter' && downloadBtn && !downloadBtn.disabled) {
        handleDownload();
    }
}

// Handle download
async function handleDownload() {
    if (isDownloading || !videoUrlInput || !downloadBtn) return;

    const url = videoUrlInput.value.trim();
    if (!isValidTikTokUrl(url)) {
        showError('يرجى إدخال رابط TikTok صالح');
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
            showSuccess('تم استخراج الفيديو بنجاح!');
            
            // Show video preview with all data
            showVideoPreview(result.data);

            // Start download
            await downloadVideo(result.data.downloadUrl, result.data.title || 'tiktok-video');
            
            showSuccess('تم تحميل الفيديو بنجاح! ');
        } else {
            throw new Error(result.error || 'فشل في استخراج الفيديو');
        }

    } catch (error) {
        console.error('Download error:', error);
        showError(error.message || 'حدث خطأ أثناء التحميل. حاول مرة أخرى.');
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

// Get video information from Node.js backend
async function getVideoInfo(url) {
    try {
        // Determine API endpoint
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const apiUrl = isLocal ? 
            `http://localhost:3000/api/download-tiktok?url=${encodeURIComponent(url)}` : 
            `/api/download-tiktok?url=${encodeURIComponent(url)}`;

        console.log('Calling API:', apiUrl);

        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`خطأ في الخادم (${response.status}): ${errorText}`);
        }

        const result = await response.json();

        if (result.success) {
            return {
                success: true,
                data: {
                    title: result.videoInfo?.title || 'TikTok Video',
                    author: result.videoInfo?.author || 'Unknown',
                    thumbnail: result.videoInfo?.thumbnail || null,
                    duration: result.videoInfo?.duration || null,
                    downloadUrl: result.downloadUrl
                }
            };
        } else {
            throw new Error(result.error || 'فشل في استخراج الفيديو');
        }

    } catch (error) {
        console.error('API Error:', error);
        
        // Handle specific error types
        if (error.message.includes('Failed to fetch')) {
            throw new Error('فشل في الاتصال بالخادم. تأكد من تشغيل الخادم.');
        } else if (error.message.includes('429')) {
            throw new Error('تم تجاوز حد الطلبات. حاول مرة أخرى بعد قليل.');
        } else if (error.message.includes('401') || error.message.includes('403')) {
            throw new Error('خطأ في التصريح. تحقق من إعدادات API.');
        } else {
            throw error;
        }
    }
}

// Download video file
async function downloadVideo(downloadUrl, filename = 'tiktok-video') {
    try {
        // Create download link
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `${filename}.mp4`;
        link.target = '_blank';
        
        // Add to DOM temporarily
        document.body.appendChild(link);
        
        // Trigger download
        link.click();
        
        // Clean up
        document.body.removeChild(link);
        
        // Add visual feedback
        addClickEffect(downloadBtn);
        
    } catch (error) {
        console.error('Download error:', error);
        throw new Error('فشل في تحميل الفيديو');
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
    
    if (title) title.textContent = videoData.title || 'فيديو تيك توك';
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
    showSuccess('تم استعادة الاتصال!');
});

window.addEventListener('offline', () => {
    showError('لا يوجد اتصال بالإنترنت. يرجى التحقق من الشبكة.');
});