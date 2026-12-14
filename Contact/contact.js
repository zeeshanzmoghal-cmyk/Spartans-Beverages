const locationPicker = document.querySelector(".location-picker");
const contactDetails = document.querySelector(".contact-details");

// Build animated character spans while keeping the original accessible text separate.
const animateContactLine = (line, text, startingCharacterIndex = 0) => {
    let characterIndex = startingCharacterIndex;
    const characters = Array.from(text);
    const characterSpans = characters.map((character) => {
        // Store a per-character index that CSS uses to stagger the fade-in.
        const characterSpan = document.createElement("span");
        characterSpan.className = "contact-detail-character";
        characterSpan.style.setProperty("--character-index", characterIndex);
        characterSpan.textContent = character === " " ? "\u00a0" : character;
        characterIndex += 1;

        return characterSpan;
    });

    // Replace the visual line; its screen-reader copy remains unchanged.
    line.replaceChildren(...characterSpans);

    return characterIndex;
};

if (contactDetails) {
    let nextCharacterIndex = 0;

    // Share the character sequence across all lines to animate them in reading order.
    contactDetails.querySelectorAll(".contact-detail-animation").forEach((line) => {
        nextCharacterIndex = animateContactLine(
            line,
            line.textContent,
            nextCharacterIndex
        );
    });
}

// If the location picker exists, set up event listeners to manage its expanded/collapsed state.
if (locationPicker) {
    const locationTrigger = locationPicker.querySelector(".location-trigger");
    const locationOptions = locationPicker.querySelector(".location-options");
    const addressLine = contactDetails?.querySelector(".contact-address .contact-detail-animation");
    const accessibleAddress = contactDetails?.querySelector(".contact-address .visually-hidden");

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

        // Update the address and collapse the list as soon as a location is selected.
        locationOptions.querySelectorAll(".location-option").forEach((option) => {
            option.addEventListener("click", () => {
                const selectedAddress = option.dataset.address;

                if (addressLine && accessibleAddress && selectedAddress) {
                    accessibleAddress.textContent = selectedAddress;
                    animateContactLine(addressLine, selectedAddress);
                }

                // Return keyboard focus to the visible trigger before hiding the options.
                locationTrigger.focus({ preventScroll: true });
                setDropdownOpen(false);
            });
        });
    }
}