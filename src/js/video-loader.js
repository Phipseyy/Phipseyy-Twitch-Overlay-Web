document.addEventListener('DOMContentLoaded', () => {
    const videoElement = document.querySelector('video.video-background');
    const gradientBackgroundElement = document.querySelector('.gradient-background');

    if (!videoElement) {
        console.warn("The background video element with class 'video-background' was not found. Using gradient background.");
        if (gradientBackgroundElement) gradientBackgroundElement.style.display = '';
        return;
    }

    const sourceElement = videoElement.querySelector('source');
    const cfgVideo = (typeof CONFIG !== 'undefined' && CONFIG?.videoBackground) ? CONFIG.videoBackground : null;
    const videoSrc = cfgVideo?.src ? String(cfgVideo.src).trim() : '';
    const timeoutMs = 7000;

    const showGradient = () => {
        try { videoElement.pause(); } catch (_) {}
        videoElement.style.display = 'none';
        if (gradientBackgroundElement) gradientBackgroundElement.style.display = '';
    };

    const showVideo = () => {
        if (gradientBackgroundElement) gradientBackgroundElement.style.display = 'none';
        videoElement.style.display = '';
    };

    if (videoSrc) {
        if (gradientBackgroundElement) gradientBackgroundElement.style.display = '';

        if (sourceElement) {
            sourceElement.src = videoSrc;
        } else {
            videoElement.src = videoSrc;
        }

        let fallbackTimeout = null;

        const cleanup = () => {
            videoElement.removeEventListener('canplay', onPlayable);
            videoElement.removeEventListener('loadeddata', onPlayable);
            videoElement.removeEventListener('error', onError);
            if (fallbackTimeout) {
                clearTimeout(fallbackTimeout);
                fallbackTimeout = null;
            }
        };

        function onPlayable() {
            cleanup();
            showVideo();
            const playPromise = videoElement.play?.();
            if (playPromise && typeof playPromise.then === 'function') {
                playPromise.catch((err) => {
                    console.info('Background video.play() rejected (likely autoplay policy):', err);
                });
            }
        }

        function onError(e) {
            console.warn('Background video failed to load/play; falling back to gradient.', e);
            cleanup();
            showGradient();
        }

        videoElement.addEventListener('canplay', onPlayable);
        videoElement.addEventListener('loadeddata', onPlayable);
        videoElement.addEventListener('error', onError);

        fallbackTimeout = setTimeout(() => {
            console.warn(`Background video did not become playable within ${timeoutMs}ms, falling back to gradient.`);
            onError(new Error('video-load-timeout'));
        }, timeoutMs);

        try {
            videoElement.load();
        } catch (err) {
            console.warn('videoElement.load() threw an error:', err);
            onError(err);
        }
    } else {
        showGradient();
    }
});

function applyThemeLink() {
    const themeFile = CONFIG?.theme?.file;
    if (!themeFile) return;
    const themeLink = document.getElementById('theme-link');
    const href = themeFile.includes('themes/') ? themeFile : `themes/${themeFile}`;
    if (themeLink) themeLink.href = href;
}


if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        applyThemeLink();
    });
} else {
    applyThemeLink();
}