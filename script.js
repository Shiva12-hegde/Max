// Wait for DOM to load
document.addEventListener("DOMContentLoaded", () => {
    
    // Register GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    /* --- DOM ELEMENTS --- */
    const cursor = document.querySelector('.cursor');
    const cursorGlow = document.querySelector('.cursor-glow');
    const linksAndButtons = document.querySelectorAll('a, button, .gallery-item');
    const loadingScreen = document.getElementById('loading');
    const loadingProgress = document.querySelector('.loading-progress');
    const loadingText = document.querySelector('.loading-text');

    /* --- CUSTOM CURSOR LOGIC --- */
    // Utilize requestAnimationFrame for smoother cursor and minimized reflows
    let mouseX = 0, mouseY = 0;
    let cursorX = 0, cursorY = 0;
    
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    function animateCursor() {
        // Linear interpolation for smooth trailing effect
        cursorX += (mouseX - cursorX) * 0.2;
        cursorY += (mouseY - cursorY) * 0.2;
        
        // Update via Transforms (no layout reflow)
        cursor.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
        cursorGlow.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
        
        requestAnimationFrame(animateCursor);
    }
    
    // Only run custom cursor on desktop
    if(window.innerWidth > 768) {
        requestAnimationFrame(animateCursor);
        
        // Hover effects for cursor
        linksAndButtons.forEach(el => {
            el.addEventListener('mouseenter', () => {
                cursorGlow.style.width = '60px';
                cursorGlow.style.height = '60px';
                cursorGlow.style.backgroundColor = 'rgba(220,0,0,0.1)';
            });
            el.addEventListener('mouseleave', () => {
                cursorGlow.style.width = '40px';
                cursorGlow.style.height = '40px';
                cursorGlow.style.backgroundColor = 'transparent';
            });
        });
    }

    /* --- LOADING ANIMATION --- */
    // Fake loading progress
    let progress = 0;
    let loadInterval = setInterval(() => {
        progress += Math.floor(Math.random() * 15) + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(loadInterval);
            finishLoading();
        }
        loadingProgress.style.width = progress + '%';
    }, 100);

    gsap.to(loadingText, { opacity: 1, duration: 1, y: -20 });

    function finishLoading() {
        const tl = gsap.timeline();
        tl.to(loadingScreen, {
            opacity: 0,
            duration: 0.8,
            ease: "power2.inOut",
            onComplete: () => {
                loadingScreen.style.display = 'none';
                initHeroAnimations();
            }
        });
    }

    /* --- GSAP ANIMATIONS --- */
    function initHeroAnimations() {
        const tl = gsap.timeline();
        
        tl.fromTo('.hero-subtitle', 
            { y: 30, autoAlpha: 0 }, 
            { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out" }
        )
        .fromTo('.hero-title',
            { y: 50, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1.2, ease: "power3.out" },
            "-=0.7"
        )
        .fromTo('.scroll-indicator',
            { opacity: 0 },
            { opacity: 0.7, duration: 1 },
            "-=0.5"
        );
        
        // Parallax background
        gsap.to('.hero-bg', {
            yPercent: 30, // move down slightly while scrolling down
            ease: "none",
            scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                end: "bottom top",
                scrub: true
            }
        });
        
        setupScrollAnimations();
    }

    function setupScrollAnimations() {
        // Stats Count Up
        const statValues = document.querySelectorAll('.stat-value');
        statValues.forEach(stat => {
            ScrollTrigger.create({
                trigger: ".stats",
                start: "top 80%",
                once: true,
                onEnter: () => {
                    const target = parseInt(stat.getAttribute('data-target'));
                    gsap.to(stat, {
                        innerHTML: target,
                        duration: 2,
                        snap: { innerHTML: 1 },
                        ease: "power2.out"
                    });
                }
            });
        });

        // Timeline slide in
        gsap.utils.toArray('.timeline-item').forEach((item, i) => {
            const isLeft = item.classList.contains('left');
            gsap.fromTo(item, 
                { x: isLeft ? -50 : 50, autoAlpha: 0 },
                {
                    x: 0, autoAlpha: 1, duration: 0.8,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: item,
                        start: "top 85%",
                    }
                }
            );
        });

        // Gallery and Cards stagger fade
        gsap.fromTo('.gallery-item', 
            { y: 50, autoAlpha: 0 },
            { 
                y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.15,
                scrollTrigger: {
                    trigger: ".showcase",
                    start: "top 80%"
                }
            }
        );
        
        gsap.fromTo('.achieve-card', 
            { y: 40, autoAlpha: 0 },
            { 
                y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.1,
                scrollTrigger: {
                    trigger: ".achievements",
                    start: "top 80%"
                }
            }
        );
    }

    /* --- INTERACTIVE SPEEDOMETER --- */
    const speedNeedle = document.getElementById('speed-needle');
    const speedText = document.getElementById('speed-text');
    
    // Instead of raw scroll listener causing layout thrashing, we tie to ScrollTrigger's progress
    ScrollTrigger.create({
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
            // self.velocity gives pixels per second roughly.
            let velocity = Math.abs(self.getVelocity());
            // Cap visual velocity
            if(velocity > 3000) velocity = 3000;
            
            // Map velocity 0-3000 to rotation -90deg to 90deg (180deg range)
            let rotation = -90 + (velocity / 3000) * 180;
            // Map velocity to fake KM/H (0 - 330)
            let kmh = Math.floor((velocity / 3000) * 330);
            
            speedNeedle.style.transform = `rotate(${rotation}deg)`;
            speedText.textContent = kmh;
        }
    });

    /* --- API LOGIC: ERGAST DATA --- */
    // Using jolpi fallback as Ergast is deprecated
    async function fetchNextRace() {
        try {
            const response = await fetch('https://api.jolpi.ca/ergast/f1/current/next.json');
            if(!response.ok) throw new Error("Network response was not ok");
            const data = await response.json();
            
            const raceTable = data.MRData.RaceTable;
            if(raceTable.Races.length > 0) {
                const race = raceTable.Races[0];
                document.getElementById('race-name').textContent = race.raceName;
                document.getElementById('race-circuit').textContent = race.Circuit.circuitName;
                
                // Format Date block
                const raceDateStr = `${race.date}T${race.time || '15:00:00Z'}`;
                const raceDate = new Date(raceDateStr);
                
                const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                document.getElementById('race-date').textContent = raceDate.toLocaleDateString(undefined, options);
                
                startCountdown(raceDate);
            }
        } catch (error) {
            console.error("Error fetching F1 data:", error);
            document.getElementById('race-name').textContent = "Data Unavailable";
            document.getElementById('race-circuit').textContent = "Please check back later";
        }
    }

    /* --- COUNTDOWN TIMER --- */
    let countdownInterval;
    function startCountdown(targetDate) {
        const daysEl = document.getElementById('cd-days');
        const hoursEl = document.getElementById('cd-hours');
        const minsEl = document.getElementById('cd-mins');
        const secsEl = document.getElementById('cd-secs');

        function update() {
            const now = new Date().getTime();
            const distance = targetDate.getTime() - now;

            if (distance < 0) {
                clearInterval(countdownInterval);
                daysEl.textContent = "00";
                hoursEl.textContent = "00";
                minsEl.textContent = "00";
                secsEl.textContent = "00";
                return;
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            daysEl.textContent = days.toString().padStart(2, '0');
            hoursEl.textContent = hours.toString().padStart(2, '0');
            minsEl.textContent = minutes.toString().padStart(2, '0');
            secsEl.textContent = seconds.toString().padStart(2, '0');
        }

        update();
        countdownInterval = setInterval(update, 1000);
    }

    // Init API
    fetchNextRace();
});
