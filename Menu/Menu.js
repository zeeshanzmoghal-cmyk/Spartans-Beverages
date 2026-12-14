const menuContent = document.querySelector(".menu-content");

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
}