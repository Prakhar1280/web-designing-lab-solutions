document.addEventListener('DOMContentLoaded', () => {
    const swStatusEl = document.getElementById('swStatus');
    const lazyCountEl = document.getElementById('lazyCount');
    const loadTimeEl = document.getElementById('loadTime');

    // Register Service Worker for asset caching
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        navigator.serviceWorker
            .register('./sw.js')
            .then(() => {
                if (swStatusEl) swStatusEl.textContent = 'Active (whisker-opt-v1)';
            })
            .catch(() => {
                if (swStatusEl) swStatusEl.textContent = 'Registration failed';
            });
    } else if (swStatusEl) {
        swStatusEl.textContent = 'Requires http:// or https://';
    }

    // Track lazy-loaded images
    const lazyImages = Array.from(document.querySelectorAll('img[loading="lazy"]'));
    let loaded = 0;

    const updateLazyCounter = () => {
        if (lazyCountEl) {
            lazyCountEl.textContent = `${loaded} / ${lazyImages.length} loaded`;
        }
    };

    lazyImages.forEach((img) => {
        if (img.complete) {
            loaded += 1;
        } else {
            img.addEventListener('load', () => {
                loaded += 1;
                updateLazyCounter();
            });
        }
    });
    updateLazyCounter();

    // Report page load timing
    window.addEventListener('load', () => {
        const nav = performance.getEntriesByType('navigation')[0];
        if (loadTimeEl && nav) {
            loadTimeEl.textContent = `${Math.round(nav.domContentLoadedEventEnd)} ms`;
        }
    });
});
