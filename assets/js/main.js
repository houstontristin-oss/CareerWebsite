
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

const API_BASE_URL = isLocal
    ? "http://localhost:3000"
    : "https://careerwebsite-ym7a.onrender.com";

if (menuToggle && navLinks) {
    const nav = menuToggle.closest("nav");
    nav.classList.add("enhanced");
    function setOpen(open) {
        navLinks.classList.toggle("open", open);
        menuToggle.setAttribute("aria-expanded", String(open));
    }
    menuToggle.addEventListener("click", () => setOpen(!navLinks.classList.contains("open")));
    navLinks.addEventListener("click", event => {
        if (event.target.closest("a")) setOpen(false);
    });
    nav.addEventListener("keydown", event => {
        if (event.key === "Escape" && navLinks.classList.contains("open")) {
            setOpen(false);
            menuToggle.focus();
        }
    });
    document.addEventListener("focusin", event => {
        if (!nav.contains(event.target)) setOpen(false);
    });
    matchMedia("(max-width: 860px)").addEventListener("change", () => setOpen(false));
}

/* CONTACT FORM */

const contactToggle = document.querySelector("#contact-form-toggle");
const contactContainer = document.querySelector("#contact-form-container");
const contactForm = document.querySelector("#contact-form");
const contactMessage = document.querySelector("#contact-message");
const messageCount = document.querySelector("#message-count");
const contactStatus = document.querySelector("#contact-status");
const contactSubmit = document.querySelector("#contact-submit");

// Open and close the form
if (contactToggle && contactContainer) {
    contactToggle.addEventListener("click", () => {
        const isExpanded =
            contactToggle.getAttribute("aria-expanded") === "true";

        contactToggle.setAttribute("aria-expanded", String(!isExpanded));
        contactContainer.hidden = isExpanded;

        contactToggle.innerHTML = isExpanded
            ? 'Get In Touch <span class="forward" aria-hidden="true">→</span>'
            : 'Close Form <span>×</span>';

        if (!isExpanded) {
            contactContainer.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
                block: "nearest"
            });

            document.querySelector("#contact-name")?.focus();
        }
    });
}

// Live character counter
if (contactMessage && messageCount) {
    contactMessage.addEventListener("input", () => {
        messageCount.textContent = contactMessage.value.length;
    });
}


// Shared with the local request preview on the portfolio project page.
function contactPayload(formData) {
    return {
        name: formData.get("name"),
        email: formData.get("email"),
        subject: formData.get("subject"),
        message: formData.get("message"),
        _gotcha: formData.get("_gotcha")
    };
}

// Submit the form through our Express backend
if (contactForm) {
    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (contactSubmit.disabled) return;

        contactStatus.textContent = "";
        contactStatus.className = "contact-status";

        if (!contactForm.reportValidity()) {
            return;
        }

        contactSubmit.disabled = true;
        contactSubmit.textContent = "Sending...";

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45000);
        try {
            const formData = new FormData(contactForm);

            const response = await fetch(
                `${API_BASE_URL}/api/contact`,
                {
                    method: "POST",
                    signal: controller.signal,
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(contactPayload(formData))
                }
            );

            if (response.status === 429) {
                contactStatus.textContent =
                    "Too many submissions. Please try again later.";

                contactStatus.classList.add("error");
                return;
            }

            if (!response.ok) {
                throw new Error("Message could not be sent.");
            }

            const data = await response.json();

            contactStatus.textContent = "✓ " + (data.message || "Your message has been sent!");
            contactStatus.classList.add("success");

            contactForm.reset();
            messageCount.textContent = "0";

        } catch (error) {
            console.error("Contact form error:", error);

            contactStatus.textContent =
                error.name === "AbortError" ? "Delivery could not be confirmed. Please email me directly." :
                "Something went wrong. Please try again or email me directly.";
            contactStatus.classList.add("error");

        } finally {
            clearTimeout(timeout);
            contactSubmit.disabled = false;
            contactSubmit.innerHTML = 'Send Message <span class="forward" aria-hidden="true">→</span>';
        }
    });
}



/* HERO PROJECT CAROUSEL */

const carousel = document.querySelector("#hero-carousel");

if (carousel) {
    const slides = carousel.querySelectorAll(".hero-slide");
    const dots = document.querySelectorAll(".carousel-dot");

    let currentSlide = 0;
    let autoplayInterval;

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    function showSlide(index) {
        currentSlide = index;

        slides.forEach((slide, i) => {
            const isActive = i === index;

            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", String(!isActive));

            if (isActive) {
                slide.removeAttribute("tabindex");
            } else {
                slide.setAttribute("tabindex", "-1");
            }
        });

        dots.forEach((dot, i) => {
            const isActive = i === index;

            dot.classList.toggle("is-active", isActive);
            dot.setAttribute("aria-pressed", String(isActive));
        });
    }

    function nextSlide() {
        const nextIndex = (currentSlide + 1) % slides.length;
        showSlide(nextIndex);
    }

    function startAutoplay() {
        clearInterval(autoplayInterval);

        if (!prefersReducedMotion && slides.length > 1) {
            autoplayInterval = setInterval(nextSlide, 5000);
        }
    }

    dots.forEach((dot, index) => {
        dot.addEventListener("click", () => {
            showSlide(index);
            startAutoplay();
        });
    });

    carousel.addEventListener("mouseenter", () => {
        clearInterval(autoplayInterval);
    });

    carousel.addEventListener("mouseleave", startAutoplay);

    carousel.addEventListener("focusin", () => {
        clearInterval(autoplayInterval);
    });

    carousel.addEventListener("focusout", (event) => {
        if (!carousel.contains(event.relatedTarget)) {
            startAutoplay();
        }
    });

    showSlide(0);
    startAutoplay();
}
