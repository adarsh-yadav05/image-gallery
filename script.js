document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const filterButtons = document.querySelectorAll('.filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxBadge = document.getElementById('lightboxBadge');
    const lightboxCounter = document.getElementById('lightboxCounter');
    const lightboxClose = document.getElementById('lightboxClose');
    const lightboxPrev = document.getElementById('lightboxPrev');
    const lightboxNext = document.getElementById('lightboxNext');

    // State Variables
    let visibleItems = Array.from(galleryItems); // Active items in current filter
    let currentIndex = 0; // Current index inside the visibleItems array
    let lastActiveElement = null; // Store element that opened lightbox for accessibility focus restore

    /* ==========================================================================
       1. Filtering Logic
       ========================================================================== */
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            const filterValue = button.getAttribute('data-filter');

            // Toggle active state on buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            filterGallery(filterValue);
        });
    });

    function filterGallery(category) {
        galleryItems.forEach(item => {
            const itemCategory = item.getAttribute('data-category');
            const isMatch = category === 'all' || itemCategory === category;

            if (isMatch) {
                if (item.classList.contains('hidden')) {
                    item.classList.remove('hidden');
                    // Force reflow to ensure the transition from opacity 0 to 1 registers
                    void item.offsetWidth;
                    item.classList.remove('fade-out');
                } else {
                    item.classList.remove('fade-out');
                }
            } else {
                item.classList.add('fade-out');
            }
        });
    }

    // Use transitionend to hide items from layout after they fade out
    galleryItems.forEach(item => {
        item.addEventListener('transitionend', (e) => {
            if (e.propertyName === 'opacity') {
                if (item.classList.contains('fade-out')) {
                    item.classList.add('hidden');
                }
                // Re-calculate the list of visible items for lightbox navigation
                visibleItems = Array.from(galleryItems).filter(i => !i.classList.contains('hidden'));
            }
        });
    });

    /* ==========================================================================
       2. Lightbox Logic
       ========================================================================== */
    // Open Lightbox
    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            // Update currently visible items list
            visibleItems = Array.from(galleryItems).filter(i => !i.classList.contains('hidden'));
            currentIndex = visibleItems.indexOf(item);
            lastActiveElement = document.activeElement;

            openLightbox();
        });
    });

    function openLightbox() {
        lightbox.classList.add('active');
        lightbox.setAttribute('aria-hidden', 'false');
        lightboxClose.focus(); // Focus close button for accessibility
        updateLightboxImage();
    }

    // Close Lightbox
    function closeLightbox() {
        lightbox.classList.remove('active');
        lightbox.setAttribute('aria-hidden', 'true');
        lightboxImg.classList.remove('loaded');
        setTimeout(() => {
            lightboxImg.src = ''; // Clear image src after fadeout to prevent flash next time
        }, 300);

        if (lastActiveElement) {
            lastActiveElement.focus();
        }
    }

    lightboxClose.addEventListener('click', closeLightbox);
    
    // Close lightbox on clicking the background overlay (but not the image/buttons)
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox || e.target === document.querySelector('.lightbox-content')) {
            closeLightbox();
        }
    });

    // Update Image content in Lightbox
    function updateLightboxImage() {
        if (visibleItems.length === 0) return;
        
        const currentItem = visibleItems[currentIndex];
        const img = currentItem.querySelector('img');
        const title = currentItem.querySelector('h3').textContent;
        const category = currentItem.querySelector('.category-badge').textContent;

        // Fade image out during source switch
        lightboxImg.classList.remove('loaded');

        // Set source and update details once new image is loaded
        const tempImg = new Image();
        tempImg.src = img.src;
        tempImg.onload = () => {
            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
            lightboxImg.classList.add('loaded');
        };

        // Update Metadata texts
        lightboxTitle.textContent = title;
        lightboxBadge.textContent = category;
        lightboxCounter.textContent = `${currentIndex + 1} of ${visibleItems.length}`;
    }

    // Navigation Controls
    function navigateNext() {
        if (visibleItems.length <= 1) return;
        currentIndex = (currentIndex + 1) % visibleItems.length;
        updateLightboxImage();
    }

    function navigatePrev() {
        if (visibleItems.length <= 1) return;
        currentIndex = (currentIndex - 1 + visibleItems.length) % visibleItems.length;
        updateLightboxImage();
    }

    lightboxNext.addEventListener('click', navigateNext);
    lightboxPrev.addEventListener('click', navigatePrev);

    /* ==========================================================================
       3. Keyboard and Accessibility Support
       ========================================================================== */
    window.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('active')) return;

        if (e.key === 'Escape') {
            closeLightbox();
        } else if (e.key === 'ArrowRight') {
            navigateNext();
        } else if (e.key === 'ArrowLeft') {
            navigatePrev();
        } else if (e.key === 'Tab') {
            // Keep focus trapped inside lightbox
            const focusableElements = lightbox.querySelectorAll('button');
            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (e.shiftKey) { // Shift + Tab
                if (document.activeElement === firstElement) {
                    lastElement.focus();
                    e.preventDefault();
                }
            } else { // Tab
                if (document.activeElement === lastElement) {
                    firstElement.focus();
                    e.preventDefault();
                }
            }
        }
    });

    /* ==========================================================================
       4. Mobile Swipe Gestures
       ========================================================================== */
    let touchStartX = 0;
    let touchEndX = 0;
    const swipeThreshold = 50; // Minimum swipe distance in pixels

    lightbox.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipeGesture();
    }, { passive: true });

    function handleSwipeGesture() {
        const swipeDistance = touchEndX - touchStartX;
        
        if (Math.abs(swipeDistance) > swipeThreshold) {
            if (swipeDistance > 0) {
                // Swiped right -> Show previous image
                navigatePrev();
            } else {
                // Swiped left -> Show next image
                navigateNext();
            }
        }
    }
});
