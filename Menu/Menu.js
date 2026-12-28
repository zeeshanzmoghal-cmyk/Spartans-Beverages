import { groupDrinkRecords, searchDrinkName } from "./functions/search-browser.mjs";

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
const orderItems = detailsWindow?.querySelector(".menu-details-order-items");
const orderEvent = detailsWindow?.querySelector(".menu-order-confirmation");
const orderButton = detailsWindow?.querySelector(".menu-order-button");
const orderFooter = detailsWindow?.querySelector(".menu-details-footer");
const preparationValue = detailsWindow?.querySelector(".menu-preparation-row p:first-child span");
const caloriesValue = detailsWindow?.querySelector(".menu-preparation-row p:last-child span");
const nutritionValues = detailsWindow
    ? Array.from(detailsWindow.querySelectorAll(".menu-nutrition-item strong"))
    : [];
const menuItems = menuContent?.querySelector(".menu-items");
const searchInput = menuContent?.querySelector(".menu-search-input");

// Build animated character spans while retaining the complete accessible label.
if (menuContent && menuItems && searchInput) {
    let characterIndex = 0;
    let beverageRecords = [];
    // Translate the popup's generic size labels to the source data's serving sizes.
    const sourceSizeOrder = ["Short", "Tall", "Grande", "Venti"];
    const displayToSourceSize = {
        Small: "Short",
        Medium: "Grande",
        Large: "Venti"
    };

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
    // The following code block ensures that all necessary elements are present before proceeding with the menu functionality.
    if (
        menuMain &&
        exitHint &&
        detailsWindow &&
        detailsTitle &&
        closeWindowButton &&
        sizePicker &&
        sizeTrigger &&
        sizeOptions &&
        orderItems &&
        orderEvent &&
        orderButton &&
        orderFooter &&
        preparationValue &&
        caloriesValue &&
        nutritionValues.length === 5
    ) {
        let selectedMenuItem = null;

        // Match explicit preparation sizes or map repeated preparation rows by source order.
        const findBeverageRecord = (name, requestedSize) => {
            const matchingRecords = beverageRecords.filter((record) => record.name === name);
            const recordsByPreparation = new Map(); // Map preparation text to an array of records with that preparation.
            matchingRecords.forEach((record) => {
                const group = recordsByPreparation.get(record.preparation) || []; // Get the existing group for this preparation text, or create a new one if it doesn't exist.
                group.push(record); // Add the record to the group for its preparation text.
                recordsByPreparation.set(record.preparation, group);
            });

            // Map each record to its size, either from the explicit preparation text or by source order if there are multiple records with the same preparation.
            const sizeByRecord = new Map();
            recordsByPreparation.forEach((records, preparation) => {
                const explicitSize = preparation.match(/^(Short|Tall|Grande|Venti)(?:\s|$)/)?.[1];
                // If there is an explicit size, use it for all records with that preparation; otherwise, assign sizes based on the source order.
                records.forEach((record, index) => {
                    sizeByRecord.set(
                        record,
                        explicitSize || (records.length === 1 ? "all" : sourceSizeOrder[index] || "unmapped") // If there is only one record with this preparation, treat it as "all" sizes; otherwise, assign sizes based on the source order or mark it as "unmapped" if there are more records than known sizes.
                    );
                });
            });

            // Return the first record that matches the requested size, or null if none match.
            return matchingRecords.find((record) => {
                const recordSize = sizeByRecord.get(record);
                return recordSize === "all" || recordSize === requestedSize;
            }) || null;
        };

        // Format nutrition values with units, or return "Not listed" if the value is not a finite number.
        const formatNutritionValue = (value, unit = "") => {
            if (typeof value !== "number" || !Number.isFinite(value)) {
                return "Not listed";
            }

            return unit ? `${value} ${unit}` : String(value);
        };

        // Update the details window with the selected beverage's preparation and nutrition information.
        const updateBeverageDetails = (name) => {
            const displaySize = sizeTrigger.textContent.replace("Size: ", "");
            const sourceSize = displayToSourceSize[displaySize];
            const record = findBeverageRecord(name, sourceSize);
            const nutrition = record?.nutrition;

            // Update the preparation and nutrition values in the details window, using "Not listed" if the information is not available.
            preparationValue.textContent = record?.preparation || "Not listed for this size";
            caloriesValue.textContent = formatNutritionValue(nutrition?.calories);
            nutritionValues[0].textContent = formatNutritionValue(nutrition?.fatGrams?.total, "g");
            nutritionValues[1].textContent = formatNutritionValue(
                nutrition?.totalCarbohydratesGrams,
                "g"
            );
            // NOTE: The sugars value is not always present in the source data, so we use optional chaining to avoid errors.
            nutritionValues[2].textContent = formatNutritionValue(nutrition?.sugarsGrams, "g");
            nutritionValues[3].textContent = formatNutritionValue(nutrition?.proteinGrams, "g");
            nutritionValues[4].textContent = formatNutritionValue(nutrition?.caffeineMg, "mg");
        };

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
                updateBeverageDetails(detailsTitle.textContent);
                setSizeOptionsOpen(false); // Close the size options after selection.
                sizeTrigger.focus();
            });
        });

        // Let the close button use the same restore behavior as Escape.
        closeWindowButton.addEventListener("click", startRestore);

        // Replace the beverage details with a brief animated mock-order confirmation.
        orderButton.addEventListener("click", () => {
            if (detailsWindow.classList.contains("is-ordered")) {
                return;
            }

            setSizeOptionsOpen(false);
            orderItems.inert = true;
            orderFooter.inert = true;
            orderEvent.hidden = false;
            detailsWindow.classList.add("is-ordered");
            closeWindowButton.focus();

            const orderText = orderEvent.getAttribute("aria-label");
            const orderLength = Array.from(orderText).length;
            characterIndex = 0;
            animateText(
                orderEvent,
                orderText,
                "menu-order-confirmation-character",
                500 / Math.max(1, orderLength - 1) // ms per character
            );
        });

        // Selecting a menu item fades the menu area and disables its controls.
        menuContent.addEventListener("click", (event) => {
            const selectedItem = event.target.closest(".menu-item");
            if (selectedItem && !menuMain.classList.contains("is-restoring")) {
                selectedMenuItem = selectedItem; // Save the selected item to restore focus later.
                const selectedBeverageName = selectedItem.getAttribute("aria-label");
                detailsTitle.textContent = selectedBeverageName;
                detailsWindow.classList.remove("is-ordered");
                orderItems.inert = false;
                orderFooter.inert = false;
                orderEvent.hidden = true;
                orderEvent.replaceChildren();
                sizeTrigger.textContent = "Size: Medium";
                sizeOptions.querySelectorAll(".menu-size-option").forEach((option) => {
                    option.setAttribute(
                        "aria-pressed",
                        String(option.textContent === "Size: Medium")
                    );
                });
                updateBeverageDetails(selectedBeverageName);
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
    const loadBeverageData = async () => {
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

            if (typeof beverage.preparation !== "string") {
                throw new Error(`Beverage "${beverage.name}" has an invalid preparation value.`);
            }

            return beverage.name.trim();
        });

        return {
            beverages: beverageData.beverages,
            names: [...new Set(names)]
        };
    };

    // Populate and animate all drink names after the dataset is ready.
    loadBeverageData()
        .then(({ beverages, names: beverageNames }) => {
            beverageRecords = beverages;
            const searchableDrinkGroups = groupDrinkRecords(beverages);
            const drinksByName = new Map(
                searchableDrinkGroups.map((drinkGroup) => [drinkGroup.name, drinkGroup])
            );
            // Keep the existing source order while using grouped records for searching.
            const orderedDrinkGroups = beverageNames.map((name) => {
                const drinkGroup = drinksByName.get(name);
                if (!drinkGroup) {
                    throw new Error(`Unable to find grouped data for "${name}".`);
                }

                return drinkGroup;
            });
            const characterCount = Array.from(searchPrompt?.textContent || "").length
                + beverageNames.reduce((total, name) => total + Array.from(name).length, 0);
            const characterStagger = characterCount > 1 ? 450 / (characterCount - 1) : 0; // ms per character
            const beverageButtons = orderedDrinkGroups.map(({ name }) => {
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
            const noResultsMessage = document.createElement("p");
            noResultsMessage.className = "menu-list-status";
            noResultsMessage.setAttribute("role", "status");
            noResultsMessage.textContent = "No drinks match your search.";
            noResultsMessage.hidden = true;

            menuItems.replaceChildren(...beverageButtons, noResultsMessage);
            menuItems.setAttribute("aria-busy", "false"); // Mark the menu items as ready for interaction.

            // Filter the existing buttons without changing their order or accessible names.
            const updateVisibleDrinks = () => {
                const searchText = searchInput.value.trim();
                const query = searchText.toLocaleLowerCase();
                // Prefer the binary-search result for an exact name; use partial matching otherwise.
                const exactMatchIndex = searchText
                    ? searchDrinkName(searchableDrinkGroups, searchText)
                    : -1;
                const matchingNames = exactMatchIndex >= 0
                    ? new Set([searchableDrinkGroups[exactMatchIndex].name])
                    : new Set(
                        orderedDrinkGroups
                            .filter((drinkGroup) =>
                                drinkGroup.name.toLocaleLowerCase().includes(query)
                            )
                            .map((drinkGroup) => drinkGroup.name)
                    );

                beverageButtons.forEach((button) => {
                    button.hidden = !matchingNames.has(button.getAttribute("aria-label"));
                });
                noResultsMessage.hidden = matchingNames.size > 0;
            };

            searchInput.addEventListener("input", updateVisibleDrinks);
            updateVisibleDrinks();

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