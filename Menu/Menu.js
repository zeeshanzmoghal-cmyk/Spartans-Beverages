// All the constants are used to reference the menu elements in the DOM.
const menuContent = document.querySelector(".menu-content");
const menuMain = document.querySelector(".menu-main");
const exitHint = document.querySelector(".menu-exit-hint");
const detailsWindow = document.querySelector(".menu-details-window");
const detailsTitle = detailsWindow?.querySelector(".menu-details-title");
const closeWindowButton = document.querySelector(".menu-window-close");
const sizePicker = detailsWindow?.querySelector(".menu-size-picker");
const sizeTrigger = sizePicker?.querySelector(".menu-size-trigger");
const sizeOptions = sizePicker?.querySelector(".menu-size-options");
const menuItems = menuContent?.querySelector(".menu-items");

// Build animated character spans while retaining the complete accessible label.
if (menuContent && menuItems) {
    let characterIndex = 0;

    // Use one stagger value so every character finishes within 750 milliseconds.
    const animateText = (element, text, characterClass, characterStagger) => {
        const characters = Array.from(text);
        const characterSpans = characters.map((character) => {
            // CSS uses this index and shared stagger for the sequential reveal.
            const characterSpan = document.createElement("span");
            characterSpan.className = characterClass;
            characterSpan.setAttribute("aria-hidden", "true");
            characterSpan.style.setProperty("--character-index", characterIndex);
            characterSpan.style.setProperty("--character-stagger", `${characterStagger}ms`);
            characterSpan.textContent = character === " " && characterClass === "menu-search-prompt-character"
                ? "\u00a0"
                : character;
            characterIndex += 1;

            return characterSpan;
        });

        // Replace only visual text, leaving the button's accessible name on the button.
        element.replaceChildren(...characterSpans);
    };

    const searchPrompt = menuContent.querySelector(".menu-search-prompt"); // NOTE: This is the only element that has a text prompt to animate, so it is safe to assume it exists.
    if (
        menuMain &&
        exitHint &&
        detailsWindow &&
        detailsTitle &&
        closeWindowButton &&
        sizePicker &&
        sizeTrigger &&
        sizeOptions
    ) {
        let selectedMenuItem = null;

        // Keep the size options and trigger's accessible state in sync.
        const setSizeOptionsOpen = (isOpen) => {
            sizeOptions.hidden = !isOpen;
            sizeTrigger.setAttribute("aria-expanded", String(isOpen));
        };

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
            if (!sizeOptions.hidden) {
                setSizeOptionsOpen(false);
                sizeTrigger.focus();
                return;
            }

            startRestore();
        });

        // Open the size choices on click and close them when focus leaves the picker.
        sizeTrigger.addEventListener("click", () => {
            setSizeOptionsOpen(sizeOptions.hidden);
        });

        // Close the size choices when focus leaves the picker, but not when moving between the trigger and options.
        sizePicker.addEventListener("focusout", (event) => {
            if (!sizePicker.contains(event.relatedTarget)) {
                setSizeOptionsOpen(false);
            }
        });

        // Update the trigger text and aria-pressed state when a size option is selected.
        sizeOptions.querySelectorAll(".menu-size-option").forEach((option) => {
            option.addEventListener("click", () => {
                sizeTrigger.textContent = option.textContent;
                sizeOptions.querySelectorAll(".menu-size-option").forEach((sizeOption) => {
                    sizeOption.setAttribute("aria-pressed", String(sizeOption === option));
                });
                setSizeOptionsOpen(false); // Close the size options after selection.
                sizeTrigger.focus();
            });
        });

        // Let the close button use the same restore behavior as Escape.
        closeWindowButton.addEventListener("click", startRestore);

        // Selecting a placeholder fades the menu area and disables its controls.
        menuContent.addEventListener("click", (event) => {
            const selectedItem = event.target.closest(".menu-item");
            if (selectedItem && !menuMain.classList.contains("is-restoring")) {
                selectedMenuItem = selectedItem; // Save the selected item to restore focus later.
                detailsTitle.textContent = selectedItem.getAttribute("aria-label");
                sizeTrigger.textContent = "Size: Medium";
                sizeOptions.querySelectorAll(".menu-size-option").forEach((option) => {
                    option.setAttribute(
                        "aria-pressed",
                        String(option.textContent === "Size: Medium")
                    );
                });
                setSizeOptionsOpen(false);
                menuMain.classList.add("is-dimmed");
                menuContent.inert = true;
                exitHint.setAttribute("aria-hidden", "false");
                detailsWindow.setAttribute("aria-hidden", "false");
                closeWindowButton.removeAttribute("tabindex");
                closeWindowButton.focus();
            }
        });
    }

    // Load unique beverage names, preserving their order in the source data.
    const loadBeverageNames = async () => {
        const response = await fetch("functions/data/starbucks.json"); // NOTE: This does not work when you run index.html as a file in the browser; create a localhost server or deploy to a web server.
        if (!response.ok) {
            throw new Error(`Beverage data request failed with status ${response.status}.`);
        }

        // Parse the JSON response and validate its structure.
        const beverageData = await response.json();
        if (!Array.isArray(beverageData.beverages)) {
            throw new Error("Beverage data does not contain a beverages list.");
        }

        // Extract and validate beverage names, ensuring they are non-empty strings.
        const names = beverageData.beverages.map((beverage) => {
            if (typeof beverage.name !== "string" || beverage.name.trim() === "") {
                throw new Error("Beverage data contains a record without a valid name.");
            }

            return beverage.name.trim();
        });

        return [...new Set(names)];
    };

    // Populate and animate all drink names after the dataset is ready.
    loadBeverageNames()
        .then((beverageNames) => {
            const characterCount = Array.from(searchPrompt?.textContent || "").length
                + beverageNames.reduce((total, name) => total + Array.from(name).length, 0);
            const characterStagger = characterCount > 1 ? 450 / (characterCount - 1) : 0; // ms per character
            const beverageButtons = beverageNames.map((name) => {
                const button = document.createElement("button");
                const label = document.createElement("span");
                button.className = "menu-item";
                button.type = "button";
                button.setAttribute("aria-label", name);
                label.className = "menu-item-label";
                label.textContent = name;
                button.append(label);
                return button;
            });

            menuItems.replaceChildren(...beverageButtons); // Replace the loading message with the actual menu items.
            menuItems.setAttribute("aria-busy", "false"); // Mark the menu items as ready for interaction.

            // Animate the search prompt text first, then animate each menu item label in order.
            if (searchPrompt) {
                animateText(
                    searchPrompt,
                    searchPrompt.textContent,
                    "menu-search-prompt-character",
                    characterStagger
                );
            }

            // Continue the same animation sequence through all unique drink names.
            menuItems.querySelectorAll(".menu-item").forEach((item) => {
                const label = item.querySelector(".menu-item-label");
                animateText(label, item.getAttribute("aria-label"), "menu-item-character", characterStagger);
            });
        })
        // Handle any errors that occur during the fetch or data processing.
        .catch((error) => {
            console.error("Unable to load menu beverage names.", error);
            const errorMessage = document.createElement("p");
            errorMessage.className = "menu-list-status";
            errorMessage.setAttribute("role", "alert");
            errorMessage.textContent = "Drinks could not be loaded.";
            menuItems.replaceChildren(errorMessage);
            menuItems.setAttribute("aria-busy", "false");
        });
}