
document.addEventListener("DOMContentLoaded", () => {

    // ===============================
    // ELEMENTS
    // ===============================

    const gallery = document.getElementById("project_videos");
    const videoTrack = document.querySelector(".video_track");

    const title = document.getElementById("project_title");
    const category = document.getElementById("project_category");
    const paragraph = document.getElementById("project_paragraph");

    const projectNumber = document.getElementById("project_number");
    const projectTotal = document.getElementById("project_total");

    const videos = Array.from(
        document.querySelectorAll(".gallery-video")
    );

    const projectText = document.getElementById("project_text");

    const projectLink = document.getElementById("project_link");
    const videoLink = document.getElementById("video_link");

    const scrollbar = document.getElementById("project_scrollbar");
    const scrollbarThumb = document.getElementById("project_scrollbar_thumb");

    // ===============================
    // PROJECT DATA
    // ===============================

    const projects = [
        {
            title: "Zombified",
            category: "Personal Project / Full Stack",
            description: "A Pac-Man based JavaScript game, centred around zombies.",
            url: "./zombified.html"
        },
        {
            title: "2D Platformer",
            category: "Personal Project / Game Development",
            description: "A side-scrolling platform game featuring custom physics and AI.",
            url: "./2d_platformer.html"
        }
    ];

    // ===============================
    // VALIDATION
    // ===============================

    if (
        !gallery ||
        !videoTrack ||
        !videos.length ||
        !scrollbar ||
        !scrollbarThumb ||
        videos.length !== projects.length
    ) {
        console.error("Project carousel initialisation failed.");
        return;
    }

    // ===============================
    // CONFIGURATION
    // ===============================

    const responsiveBreakpoint = window.matchMedia(
        "(max-width: 1199px)"
    );

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const smoothing = 0.065;
    const wheelCooldown = 900;
    const swipeThreshold = 45;

    const thumbHeightPercent = 19;

    scrollbarThumb.style.height = `${thumbHeightPercent}%`;

    // ===============================
    // STATE
    // ===============================

    let videoOffsets = [];

    let currentY = 0;
    let targetY = 0;
    let maxScroll = 0;

    let baseOffset = 0;

    let currentIndex = 0;
    let targetIndex = 0;

    let scrollDirection = 1;

    let isDraggingScrollbar = false;
    let lastWheelTime = -Infinity;

    let fadeTimeout = null;
    let resizeFrame = null;

    let touchStartX = 0;
    let touchStartY = 0;
    let suppressVideoClick = false;

    // ===============================
    // UTILITY FUNCTIONS
    // ===============================

    function clamp(value, min, max) {
        return Math.max(min, Math.min(value, max));
    }

    function formatNumber(number) {
        return String(number).padStart(2, "0");
    }

    // ===============================
    // INITIALISE TALLY
    // ===============================

    projectTotal.textContent = formatNumber(projects.length);

    scrollbar.setAttribute("aria-valuemin", "1");
    scrollbar.setAttribute(
        "aria-valuemax",
        String(projects.length)
    );

    // ===============================
    // RESPONSIVE VIDEO MEASUREMENTS
    // ===============================

    function calculateVideoPositions() {

        // Preserve the currently selected project
        const activeIndex = targetIndex;

        // Remove the previous transform before measuring
        videoTrack.style.transition = "none";
        videoTrack.style.transform = "none";

        const galleryRect = gallery.getBoundingClientRect();
        const firstVideoRect = videos[0].getBoundingClientRect();

        // Calculate each video's actual position
        videoOffsets = videos.map(video => {

            const rect = video.getBoundingClientRect();

            return rect.top - firstVideoRect.top;

        });

        // Calculate the offset required to centre the first video
        baseOffset =
            galleryRect.top +
            (galleryRect.height - firstVideoRect.height) / 2 -
            firstVideoRect.top;

        // Maximum available carousel travel
        maxScroll = videoOffsets[videoOffsets.length - 1] || 0;

        // Restore the active project after resizing
        currentIndex = clamp(
            activeIndex,
            0,
            videos.length - 1
        );

        targetIndex = currentIndex;

        currentY = videoOffsets[currentIndex];
        targetY = currentY;

        applyVideoTransform();
        updateScrollbar();

        updateUI(currentIndex, false);
        updateVideoPlayback(currentIndex);

    }

    // ===============================
    // APPLY VIDEO TRANSFORM
    // ===============================

    function applyVideoTransform() {

        const translateY = baseOffset - currentY;

        videoTrack.style.transform =
            `translateY(${translateY}px)`;

    }

    // ===============================
    // FIND NEAREST PROJECT
    // ===============================

    function getNearestIndex(position) {

        let nearestIndex = 0;
        let nearestDistance = Infinity;

        videoOffsets.forEach((offset, index) => {

            const distance = Math.abs(position - offset);

            if (distance < nearestDistance) {

                nearestDistance = distance;
                nearestIndex = index;

            }

        });

        return nearestIndex;

    }

    // ===============================
    // PROJECT NAVIGATION
    // ===============================

    function goToProject(index) {

        const nextIndex = clamp(
            index,
            0,
            videos.length - 1
        );

        if (nextIndex === targetIndex) return;

        scrollDirection =
            nextIndex > targetIndex ? 1 : -1;

        targetIndex = nextIndex;
        targetY = videoOffsets[targetIndex];

    }

    function nextProject() {
        goToProject(targetIndex + 1);
    }

    function previousProject() {
        goToProject(targetIndex - 1);
    }

    // ===============================
    // WHEEL INPUT
    // ===============================

    window.addEventListener("wheel", (e) => {

        if (
            e.ctrlKey ||
            e.deltaY === 0 ||
            isDraggingScrollbar
        ) {
            return;
        }

                e.preventDefault();

        const now = performance.now();

        if (now - lastWheelTime < wheelCooldown) {
            return;
        }

        lastWheelTime = now;

        if (e.deltaY > 0) {
            nextProject();
        } else {
            previousProject();
        }

    }, { passive: false });

    // ===============================
    // SCROLLBAR MEASUREMENTS
    // ===============================

    function getThumbInset() {

        const value = parseFloat(
            getComputedStyle(scrollbar)
                .getPropertyValue("--thumb-inset")
        );

        return Number.isFinite(value) ? value : 4;

    }

    function getThumbTravel() {

        const thumbInset = getThumbInset();

        return Math.max(
            0,
            scrollbar.clientHeight -
            scrollbarThumb.offsetHeight -
            (thumbInset * 2)
        );

    }

    // ===============================
    // UPDATE SCROLLBAR POSITION
    // ===============================

    function updateScrollbar() {

        const progress = maxScroll > 0
            ? clamp(currentY / maxScroll, 0, 1)
            : 0;

        const thumbTravel = getThumbTravel();
        const thumbInset = getThumbInset();

        const thumbY =
            thumbInset + (progress * thumbTravel);

        scrollbarThumb.style.transform =
            `translateY(${thumbY}px)`;

        scrollbar.setAttribute(
            "aria-valuenow",
            String(currentIndex + 1)
        );

        scrollbar.setAttribute(
            "aria-valuetext",
            `${currentIndex + 1} of ${projects.length}: ` +
            projects[currentIndex].title
        );

    }

    // ===============================
    // SCROLLBAR INTERACTION
    // ===============================

    function scrollToPointer(clientY) {

        const rect = scrollbar.getBoundingClientRect();

        const thumbTravel = getThumbTravel();
        const thumbInset = getThumbInset();

        if (thumbTravel <= 0 || maxScroll <= 0) {
            return;
        }

        let thumbY =
            clientY -
            rect.top -
            scrollbarThumb.offsetHeight / 2 -
            thumbInset;

        thumbY = clamp(thumbY, 0, thumbTravel);

        const progress = thumbY / thumbTravel;

        const position = progress * maxScroll;

        const nearestIndex = getNearestIndex(position);

        goToProject(nearestIndex);

    }

    scrollbar.addEventListener("pointerdown", (e) => {

        if (e.button !== 0) return;

        isDraggingScrollbar = true;

        scrollbar.classList.add("dragging");

        scrollbar.setPointerCapture(e.pointerId);

        scrollToPointer(e.clientY);

        e.preventDefault();

    });

    scrollbar.addEventListener("pointermove", (e) => {

        if (!isDraggingScrollbar) return;

        scrollToPointer(e.clientY);

    });

    function stopScrollbarDrag() {

        isDraggingScrollbar = false;

        scrollbar.classList.remove("dragging");

    }

    scrollbar.addEventListener(
        "pointerup",
        stopScrollbarDrag
    );

    scrollbar.addEventListener(
        "pointercancel",
        stopScrollbarDrag
    );

    scrollbar.addEventListener(
        "lostpointercapture",
        stopScrollbarDrag
    );

    // ===============================
    // KEYBOARD NAVIGATION
    // ===============================

    scrollbar.addEventListener("keydown", (e) => {

        switch (e.key) {

            case "ArrowDown":
            case "PageDown":
                nextProject();
                break;

            case "ArrowUp":
            case "PageUp":
                previousProject();
                break;

            case "Home":
                goToProject(0);
                break;

            case "End":
                goToProject(videos.length - 1);
                break;

            default:
                return;

        }

        e.preventDefault();

    });

    // ===============================
    // TOUCHSCREEN NAVIGATION
    // ===============================

    gallery.addEventListener("touchstart", (e) => {

        if (e.touches.length !== 1) return;

        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;

        suppressVideoClick = false;

    }, { passive: true });

    gallery.addEventListener("touchend", (e) => {

        if (!e.changedTouches.length) return;

        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;

        const deltaX = touchStartX - touchEndX;
        const deltaY = touchStartY - touchEndY;

        // Only respond to predominantly vertical swipes
        if (
            Math.abs(deltaY) < swipeThreshold ||
            Math.abs(deltaY) < Math.abs(deltaX)
        ) {
            return;
        }

        suppressVideoClick = true;

        if (deltaY > 0) {
            nextProject();
        } else {
            previousProject();
        }

    }, { passive: true });

    gallery.addEventListener("touchcancel", () => {

        suppressVideoClick = false;

    });

    // Prevent accidental navigation after swiping a video
    videoLink.addEventListener("click", (e) => {

        if (suppressVideoClick) {

            e.preventDefault();
            suppressVideoClick = false;

        }

    });

    // ===============================
    // UPDATE PROJECT INFORMATION
    // ===============================

    function updateUI(index, animateNumber = true) {

        const project = projects[index];

        if (!project) return;

        clearTimeout(fadeTimeout);

        // Keep the counter and links synchronised
        projectNumber.textContent = formatNumber(index + 1);

        projectLink.href = project.url;
        videoLink.href = project.url;

        function applyProjectText() {

            title.textContent = project.title;
            category.textContent = project.category;
            paragraph.textContent = project.description;

            projectText.style.opacity = 1;

        }

        // Initial load or resize: no fade required
        if (!animateNumber || reducedMotion.matches) {

            applyProjectText();

            return;

        }

        projectText.style.opacity = 0;

        fadeTimeout = setTimeout(() => {

            applyProjectText();

        }, 200);

        // Animate project counter
        projectNumber.classList.remove(
            "number-up",
            "number-down"
        );

        void projectNumber.offsetWidth;

        projectNumber.classList.add(
            scrollDirection > 0
                ? "number-up"
                : "number-down"
        );

    }

    // ===============================
    // VIDEO PLAYBACK
    // ===============================

    function updateVideoPlayback(index) {

        videos.forEach((video, i) => {

            if (i === index) {

                if (video.paused) {

                    video.currentTime = 0;

                    video.play().catch(() => {});

                }

            } else {

                video.pause();

            }

        });

    }

    // ===============================
    // ANIMATION LOOP
    // ===============================

    function animate() {

        const distance = targetY - currentY;

        if (
            Math.abs(distance) < 0.1 ||
            reducedMotion.matches
        ) {

            currentY = targetY;

        } else {

            currentY += distance * smoothing;

        }

        applyVideoTransform();

        const nearestIndex = getNearestIndex(currentY);

        if (nearestIndex !== currentIndex) {

            scrollDirection =
                nearestIndex > currentIndex ? 1 : -1;

            currentIndex = nearestIndex;

            updateUI(currentIndex);
            updateVideoPlayback(currentIndex);

        }

        updateScrollbar();

        requestAnimationFrame(animate);

    }

    // ===============================
    // RESPONSIVE RESIZING
    // ===============================

    function handleResize() {

        if (resizeFrame !== null) {

            cancelAnimationFrame(resizeFrame);

        }

        resizeFrame = requestAnimationFrame(() => {

            calculateVideoPositions();

            resizeFrame = null;

        });

    }

    window.addEventListener("resize", handleResize);

    responsiveBreakpoint.addEventListener(
        "change",
        handleResize
    );

    // Recalculate when the rendered gallery dimensions change
    const resizeObserver = new ResizeObserver(handleResize);

    resizeObserver.observe(gallery);

    videos.forEach(video => {

        resizeObserver.observe(video);

        video.addEventListener(
            "loadedmetadata",
            handleResize
        );

    });

    // ===============================
    // INITIALISATION
    // ===============================

    requestAnimationFrame(() => {

        calculateVideoPositions();

        animate();

    });

});

