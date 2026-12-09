
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("open");

        menuToggle.setAttribute("aria-expanded", isOpen);
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
        });
    });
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
            ? 'Get In Touch <span>↗</span>'
            : 'Close Form <span>×</span>';

        if (!isExpanded) {
            contactContainer.scrollIntoView({
                behavior: "smooth",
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

// Submit the form through Formspree
if (contactForm) {
    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        contactStatus.textContent = "";
        contactStatus.className = "contact-status";

        if (!contactForm.reportValidity()) {
            return;
        }

        contactSubmit.disabled = true;
        contactSubmit.textContent = "Sending...";

        try {
            const response = await fetch(contactForm.action, {
                method: "POST",
                body: new FormData(contactForm),
                headers: {
                    Accept: "application/json"
                }
            });

            if (!response.ok) {
                throw new Error("Message could not be sent.");
            }

            contactStatus.textContent =
                "Thanks for reaching out! Your message has been sent.";
            contactStatus.classList.add("success");

            contactForm.reset();
            messageCount.textContent = "0";

        } catch (error) {
            contactStatus.textContent =
                "Something went wrong. Please try again or email me directly.";
            contactStatus.classList.add("error");

        } finally {
            contactSubmit.disabled = false;
            contactSubmit.innerHTML = 'Send Message <span>↗</span>';
        }
    });
}
