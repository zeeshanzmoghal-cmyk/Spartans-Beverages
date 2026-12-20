const menuContent = document.querySelector(".menu-content");
const menuMain = document.querySelector(".menu-main");
const exitHint = document.querySelector(".menu-exit-hint");
const detailsWindow = document.querySelector(".menu-details-window");
const closeWindowButton = document.querySelector(".menu-window-close");

// Prepare the visible search prompt and menu labels for sequential fade-in.
if (menuContent) {
    let characterIndex = 0;

    // Reuse one counter so text animates in top-to-bottom reading order.
    const animateText = (element, text, characterClass) => {
        const characters = Array.from(text);
        const characterSpans = characters.map((character) => {
            // CSS uses this index to stagger each character by five milliseconds.
            const characterSpan = document.createElement("span");
            characterSpan.className = characterClass;
            characterSpan.setAttribute("aria-hidden", "true");
            characterSpan.style.setProperty("--character-index", characterIndex);
            characterSpan.textContent = character === " " ? "\u00a0" : character;
            characterIndex += 1;

            return characterSpan;
        });

        // Replace only visual characters; accessible button names remain intact.
        element.replaceChildren(...characterSpans);
    };

    const searchPrompt = menuContent.querySelector(".menu-search-prompt");
    if (searchPrompt) {
        // Animate the search prompt first, matching its position above the item list.
        animateText(searchPrompt, searchPrompt.textContent, "menu-search-prompt-character");
    }

    // Continue the same character sequence through the menu rows.
    menuContent.querySelectorAll(".menu-item").forEach((item) => {
        const accessibleLabel = item.textContent.trim();
        item.setAttribute("aria-label", accessibleLabel);
        animateText(item, accessibleLabel, "menu-item-character");
    });

    if (menuMain && exitHint && detailsWindow && closeWindowButton) {
        let selectedMenuItem = null;

        // Restore interaction after the gray layer finishes fading out.
        const finishRestore = () => {
            if (!menuMain.classList.contains("is-restoring")) {
                return;
            }

            menuMain.classList.remove("is-restoring");
            menuContent.inert = false;
            exitHint.setAttribute("aria-hidden", "true");
            detailsWindow.setAttribute("aria-hidden", "true");
            selectedMenuItem?.focus();
            selectedMenuItem = null;
        };

        // Fade out both layers before restoring the menu controls.
        const startRestore = () => {
            if (!menuMain.classList.contains("is-dimmed")) {
                return;
            }

            menuMain.classList.remove("is-dimmed");
            menuMain.classList.add("is-restoring");

            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                finishRestore();
            }
        };

        // Wait for the overlay fade, then re-enable and refocus the selected row.
        menuMain.addEventListener("transitionend", (event) => {
            if (
                event.target === menuMain &&
                event.pseudoElement === "::after" &&
                event.propertyName === "opacity"
            ) {
                finishRestore();
            }
        });

        // Escape starts the fade-out; reduced-motion users restore immediately.
        document.addEventListener("keydown", (event) => {
            if (
                event.key !== "Escape" ||
                !menuMain.classList.contains("is-dimmed")
            ) {
                return;
            }

            event.preventDefault();
            startRestore();
        });

        // Let the close button use the same restore behavior as Escape.
        closeWindowButton.addEventListener("click", startRestore);

        // Selecting a placeholder fades the menu area and disables its controls.
        menuContent.addEventListener("click", (event) => {
            const selectedItem = event.target.closest(".menu-item");
            if (selectedItem && !menuMain.classList.contains("is-restoring")) {
                selectedMenuItem = selectedItem;
                menuMain.classList.add("is-dimmed");
                menuContent.inert = true;
                exitHint.setAttribute("aria-hidden", "false");
                detailsWindow.setAttribute("aria-hidden", "false");
                closeWindowButton.removeAttribute("tabindex");
                closeWindowButton.focus();
            }
        });
    }
}