const locationPicker = document.querySelector(".location-picker");
const contactDetails = document.querySelector(".contact-details");

// Wrap the visible contact text so CSS can fade each character in sequentially.
if (contactDetails) {
    let characterIndex = 0;

    // Share one counter so the email reveal follows the phone in reading order.
    contactDetails.querySelectorAll(".contact-detail-animation").forEach((line) => {
        const characters = Array.from(line.textContent);
        const characterSpans = characters.map((character) => {
            // Give each letter its own stagger index for the CSS fade timing.
            const characterSpan = document.createElement("span");
            characterSpan.className = "contact-detail-character";
            characterSpan.style.setProperty("--character-index", characterIndex);
            characterSpan.textContent = character === " " ? "\u00a0" : character;
            characterIndex += 1;

            return characterSpan;
        });

        // Replace the visual text only; the screen-reader copy remains untouched.
        line.replaceChildren(...characterSpans);
    });
}

// If the location picker exists, set up event listeners to manage its expanded/collapsed state.
if (locationPicker) {
    const locationTrigger = locationPicker.querySelector(".location-trigger");
    const locationOptions = locationPicker.querySelector(".location-options");

    if (locationTrigger && locationOptions) {
        // Keep styling, visibility, and the accessible expanded state in sync.
        const setDropdownOpen = (isOpen) => {
            locationPicker.classList.toggle("is-expanded", isOpen);
            locationTrigger.setAttribute("aria-expanded", String(isOpen));
            locationOptions.hidden = !isOpen;
        };

        // Open while the pointer is over the component and close when it leaves.
        locationPicker.addEventListener("pointerenter", () => {
            setDropdownOpen(true);
        });

        // Close when the pointer leaves, unless focus is still inside.
        locationPicker.addEventListener("pointerleave", () => {
            if (!locationPicker.contains(document.activeElement)) {
                setDropdownOpen(false);
            }
        });

        // Allow keyboard users to open the options by focusing the trigger.
        locationPicker.addEventListener("focusin", () => {
            setDropdownOpen(true);
        });

        // Keep options open while keyboard focus moves inside, then close when it leaves.
        locationPicker.addEventListener("focusout", (event) => {
            const focusRemainsInPicker = locationPicker.contains(event.relatedTarget);
            const pointerRemainsOverPicker = locationPicker.matches(":hover");

            // Close the options if focus has moved outside and the pointer is not over the component.
            if (!focusRemainsInPicker && !pointerRemainsOverPicker) {
                setDropdownOpen(false);
            }
        });
    }
}