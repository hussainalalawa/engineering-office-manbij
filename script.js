document.addEventListener('DOMContentLoaded', () => {

    const whatsappNumber = document.querySelector('meta[name="whatsapp-number"]')?.content;
    if (!/^\d+$/.test(whatsappNumber || '')) {
        console.error('WhatsApp number is missing or invalid; direct-link fallbacks remain active.');
    } else {
        document.querySelectorAll('a[data-whatsapp-message]').forEach(link => {
            const message = link.dataset.whatsappMessage;
            if (message) {
                link.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
            }
        });
    }

    // فحص واحد لقدرة الجهاز على "التحويم" الحقيقي (فأرة/لوحة تتبع) يُستخدم في أكثر
    // من مكان بالصفحة (كاروسيل الفريق وبطاقات المدن قابلة القلب)
    const pageCanHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (pageCanHover) {
        document.body.classList.add('can-hover');
    }

    // 1. تفعيل القائمة الجانبية في الهواتف المحمولة
    const menuBtn = document.getElementById('menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (menuBtn && mobileMenu) {
        menuBtn.addEventListener('click', () => {
            const isHidden = mobileMenu.classList.toggle('hidden');
            menuBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
        });

        // إغلاق المنيو عند الضغط على أي رابط
        const mobileLinks = mobileMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
                menuBtn.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
                mobileMenu.classList.add('hidden');
                menuBtn.setAttribute('aria-expanded', 'false');
                menuBtn.focus();
            }
        });
    }

    // 2. ظهور العناصر بسلاسة وهدوء أثناء التمرير (Reveal Effects)
    const supportsIntersectionObserver = 'IntersectionObserver' in window;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (supportsIntersectionObserver && !prefersReducedMotion) {
        const revealOnScroll = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('opacity-100', 'translate-y-0');
                    entry.target.classList.remove('opacity-0', 'translate-y-4');
                    observer.unobserve(entry.target);
                }
            });
        }, { root: null, rootMargin: '0px', threshold: 0.15 });

        document.querySelectorAll('section:not(#about) > div').forEach(section => {
            section.classList.add('transition-all', 'duration-700', 'ease-out', 'opacity-0', 'translate-y-4');
            revealOnScroll.observe(section);
        });
    }

    // 3. كاروسيل فريق العمل: نقاط تتبع + تمرير بالنقر
    // يعتمد على IntersectionObserver بدلاً من قياس scrollLeft
    // لتجنّب اختلاف سلوك المتصفحات مع صفحات RTL
    const carousel = document.getElementById('team-carousel');
    const dotsContainer = document.getElementById('team-carousel-dots');
    const prevZone = document.querySelector('.carousel-hover-zone-prev');
    const nextZone = document.querySelector('.carousel-hover-zone-next');

    if (carousel && dotsContainer) {
        const cards = Array.from(carousel.querySelectorAll('.team-card'));

        if (cards.length > 1) {
            let activeIndex = 0;
            const canHover = pageCanHover;

            const clamp = (index) => Math.min(Math.max(index, 0), cards.length - 1);

            // تُحدَّث النقاط والفهرس النشط فوراً هنا، دون انتظار IntersectionObserver
            // (الذي يتأخر أثناء حركة التمرير السلسة) — هذا يمنع أي تأخر أو تخطي ملموس
            const setActive = (index) => {
                activeIndex = clamp(index);
                dots.forEach(d => d.classList.remove('is-active'));
                dots[activeIndex].classList.add('is-active');
            };

            const goToCard = (index) => {
                const target = clamp(index);
                setActive(target);
                cards[target].scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
            };

            // بناء النقاط
            const dots = cards.map((card, index) => {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = 'carousel-dot';
                dot.setAttribute('aria-label', `عرض العضو رقم ${index + 1}`);
                dot.addEventListener('click', () => goToCard(index));
                dotsContainer.appendChild(dot);
                return dot;
            });
            dots[0].classList.add('is-active');

            // احتياطي: يبقي النقاط متزامنة إذا مرّر المستخدم يدوياً باللمس أو لوحة المفاتيح
            // (بدون المرور عبر goToCard)
            if (supportsIntersectionObserver) {
                const cardObserver = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
                            setActive(cards.indexOf(entry.target));
                        }
                    });
                }, { root: carousel, threshold: [0.6] });

                cards.forEach(card => cardObserver.observe(card));
            }

            if (canHover && prevZone && nextZone) {
                // حاسوب: منطقتان ثابتتان فوق الإطار المرئي نفسه (وليس فوق بطاقة بعينها)
                // right = السابق (باتجاه بداية القراءة RTL) / left = التالي
                // البقاء فوق المنطقة يواصل التنقل تلقائياً كل بضع أعشار من الثانية
                prevZone.classList.add('is-active');
                nextZone.classList.add('is-active');

                const HOLD_INTERVAL_MS = 700;
                const armHoverAdvance = (zone, step) => {
                    let intervalId = null;
                    zone.addEventListener('mouseenter', () => {
                        goToCard(activeIndex + step); // خطوة فورية عند الدخول
                        intervalId = window.setInterval(() => {
                            goToCard(activeIndex + step);
                        }, HOLD_INTERVAL_MS);
                    });
                    zone.addEventListener('mouseleave', () => {
                        if (intervalId !== null) {
                            window.clearInterval(intervalId);
                            intervalId = null;
                        }
                    });
                };
                armHoverAdvance(prevZone, -1);
                armHoverAdvance(nextZone, 1);
            } else {
                // هاتف/لمس: النقر على الصورة نفسها ينقل إلى العضو التالي (مع الرجوع للأول بعد الأخير)
                cards.forEach((card, index) => {
                    card.classList.add('cursor-pointer');
                    card.addEventListener('click', () => {
                        goToCard((index + 1) % cards.length);
                    });
                });
            }
        } else {
            dotsContainer.style.display = 'none';
        }
    }

    // 4. بطاقات المدن القابلة للقلب: الاسم يتحول إلى خريطة
    // حاسوب (can-hover): الأمر بالكامل بـ CSS عبر :hover — لا حاجة لجافاسكريبت هنا
    // هاتف/لمس: نقرة تقلب البطاقة، نقرة أخرى تُعيدها
    // لوحة المفاتيح: Enter/Space تقلب البطاقة في كل الحالات (إتاحة)
    const cityFlipCards = document.querySelectorAll('.city-flip');
    const toggleCityCard = (card) => {
        const isFlipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-expanded', String(isFlipped));
        card.parentElement?.classList.toggle('is-flipped', isFlipped);
    };
    cityFlipCards.forEach(card => {
        if (pageCanHover) {
            card.addEventListener('mouseenter', () => card.setAttribute('aria-expanded', 'true'));
            card.addEventListener('mouseleave', () => {
                card.setAttribute('aria-expanded', String(card.classList.contains('is-flipped')));
            });
        }
        card.addEventListener('click', (event) => {
            if (!event.target.closest('.city-flip-expand')) {
                toggleCityCard(card);
            }
        });
        card.addEventListener('keydown', (event) => {
            if (event.target.closest('.city-flip-expand')) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggleCityCard(card);
            }
        });
    });

    // 5. صندوق العرض الكبير (Lightbox): نصف الشاشة على الحاسوب مع خلفية سوداء،
    // وملء الشاشة بالكامل على الهاتف — يُفتح بزر التكبير فوق الخريطة
    const lightbox = document.getElementById('image-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxClose = document.querySelector('.lightbox-close');

    if (lightbox && lightboxImg) {
        let lastFocus = null;
        const openLightbox = (src, alt) => {
            if (!src) {
                console.error('Cannot open the image preview: the image source is missing.');
                return;
            }
            lightboxImg.src = src;
            lightboxImg.alt = alt || '';
            lastFocus = document.activeElement;
            lightbox.classList.add('is-open');
            lightbox.setAttribute('aria-hidden', 'false');
            window.setTimeout(() => {
                if (lightbox.classList.contains('is-open')) lightboxClose?.focus();
            }, 0);
            document.body.style.overflow = 'hidden'; // منع التمرير خلف الصندوق
        };

        const closeLightbox = () => {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            window.setTimeout(() => {
                if (!lightbox.classList.contains('is-open')) lastFocus?.focus();
            }, 0);
            document.body.style.overflow = '';
        };

        document.querySelectorAll('.city-flip-expand').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // لا يُبطّل/يُبطّل حالة القلب على اللمس
                openLightbox(btn.dataset.fullSrc, btn.dataset.fullAlt);
            });
        });

        lightboxClose?.addEventListener('click', closeLightbox);
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox(); // نقر على الخلفية السوداء يُغلق
        });
        document.addEventListener('keydown', (e) => {
            if (!lightbox.classList.contains('is-open')) return;
            if (e.key === 'Escape') {
                closeLightbox();
            } else if (e.key === 'Tab') {
                e.preventDefault();
                lightboxClose?.focus();
            }
        });
    }

});
