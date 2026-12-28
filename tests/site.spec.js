// File to run Playwright tests against the site pages. Run with `npx playwright test` or `npm test`.
// Auto generated file. DO NOT EDIT! This file is where all the Playwright tests are defined for the site pages. It checks navigation, animations, and layout across different pages of the site.

const { test, expect } = require("@playwright/test");

// Keep page routes and titles together so navigation checks use one source of truth.
const pages = [
    { name: "Home", path: "/index.html", title: "Spartans Beverages" },
    { name: "Menu", path: "/Menu/Menu.html", title: "Menu" },
    { name: "Contact", path: "/Contact/contact.html", title: "Contact Us" }
];

const destinations = [
    { name: "Home", path: "/index.html" },
    { name: "Menu", path: "/Menu/Menu.html" },
    { name: "Contact", path: "/Contact/contact.html" }
];

function getExpectedRelativeHref(currentPage, destination) {
    // The root page links from the project root; child pages link up one directory.
    if (currentPage.path === "/index.html") {
        return destination.path.slice(1);
    }

    return `..${destination.path}`;
}

function getSeconds(duration) {
    const value = Number.parseFloat(duration);
    return duration.endsWith("ms") ? value / 1000 : value; // Assume seconds if no unit is specified.
}

// Check that each page links to every other page and that the links work.
test.describe("Shared navigation", () => {
    for (const currentPage of pages) {
        test(`${currentPage.name} page links to every site page`, async ({ page }) => {
            await page.goto(currentPage.path);
            await expect(page).toHaveTitle(currentPage.title);
            await expect(page.locator(".links-bar")).toHaveCSS("height", "75px");
            await expect(page.getByRole("link", { name: "Order", exact: true })).toHaveCount(0);

            for (const destination of destinations) {
                const link = page.getByRole("link", { name: destination.name });
                const expectedHref = getExpectedRelativeHref(currentPage, destination);
                const expectedUrl = new URL(destination.path, page.url()).href;

                await expect(link).toHaveAttribute("href", expectedHref);
                await link.click();
                await expect(page).toHaveURL(expectedUrl);
                await page.goto(currentPage.path);
            }
        });
    }
});

test("home page loads its background image and keeps the welcome animation under one second", async ({ page }) => {
    // Request the image directly so a missing file fails clearly as an HTTP error.
    const imageResponse = await page.request.get(
        new URL("/textures/Spartans%20Beverages%20BG.png", "http://127.0.0.1:4173").href
    );

    expect(imageResponse.ok()).toBeTruthy();

    await page.goto("/index.html");
    await expect(page.locator(".welcome-title")).toHaveAttribute(
        "aria-label",
        "Welcome to Spartans Beverages"
    );

    const animationTiming = await page.locator(".welcome-character").evaluateAll((characters) => {
        const lastCharacter = getComputedStyle(characters[characters.length - 1]);

        return {
            characterCount: characters.length,
            delays: characters.map((character) => getComputedStyle(character).animationDelay),
            lastDelay: lastCharacter.animationDelay,
            duration: lastCharacter.animationDuration,
            animationName: lastCharacter.animationName
        };
    });

    expect(animationTiming.characterCount).toBe(28);
    expect(animationTiming.animationName).toBe("welcome-character-enter");

    // Character delays must increase in reading order and finish within one second.
    const delaySeconds = animationTiming.delays.map(getSeconds);
    expect(delaySeconds[0]).toBe(0);
    expect(delaySeconds).toEqual([...delaySeconds].sort((first, second) => first - second));

    const totalAnimationSeconds =
        getSeconds(animationTiming.lastDelay) + getSeconds(animationTiming.duration);
    expect(totalAnimationSeconds).toBeLessThanOrEqual(1);

    const backgroundImage = await page.locator(".welcome").evaluate((element) =>
        getComputedStyle(element).backgroundImage
    );
    expect(backgroundImage).toContain("Spartans%20Beverages%20BG.png");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();

    const reducedMotionStyle = await page.locator(".welcome-character").first().evaluate((element) => ({
        animationName: getComputedStyle(element).animationName,
        opacity: getComputedStyle(element).opacity
    }));

    expect(reducedMotionStyle).toEqual({ animationName: "none", opacity: "1" });
});

test("welcome animation stays inside the page without creating temporary scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    const pageBounds = await page.evaluate(() => ({
        viewportHeight: window.innerHeight,
        documentHeight: document.documentElement.scrollHeight
    }));

    expect(pageBounds.documentHeight).toBeLessThanOrEqual(pageBounds.viewportHeight);
});

test("menu panel preserves its layout and scrolls all unique beverage names", async ({ page }) => {
    const viewports = [
        { width: 320, height: 640 },
        { width: 618, height: 696 },
        { width: 1280, height: 720 }
    ];

    for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.goto("/Menu/Menu.html");
        await expect(page.locator(".menu-items")).toHaveAttribute("aria-busy", "false");
        const beverageResponse = await page.request.get("/Menu/functions/data/starbucks.json");
        expect(beverageResponse.ok()).toBeTruthy();
        const beverageData = await beverageResponse.json();
        const expectedNames = [...new Set(beverageData.beverages.map((beverage) => beverage.name))];

        const menuLayout = await page.evaluate(() => {
            const panel = document.querySelector(".menu-panel").getBoundingClientRect();
            const search = document.querySelector(".menu-search").getBoundingClientRect();
            const content = document.querySelector(".menu-content").getBoundingClientRect();
            const footnote = document.querySelector(".menu-footnote").getBoundingClientRect();
            const contentArea = document.querySelector(".menu-main").getBoundingClientRect();
            const list = document.querySelector(".menu-items");
            const listHeight = list.getBoundingClientRect().height;
            const panelCornerRadius = getComputedStyle(
                document.querySelector(".menu-panel")
            ).borderBottomLeftRadius.split(" ").map((radius) => Number.parseFloat(radius));
            const rows = [...document.querySelectorAll(".menu-item")].map((row) => {
                const label = row.querySelector(".menu-item-label");
                const rowBounds = row.getBoundingClientRect();
                const labelBounds = label.getBoundingClientRect();

                return {
                    label: row.getAttribute("aria-label") || row.textContent.trim(),
                    height: rowBounds.height,
                    textFits: row.scrollWidth <= row.clientWidth
                        && labelBounds.width <= row.clientWidth,
                    lineCount: new Set([...label.querySelectorAll(".menu-item-character")]
                        .map((character) => Math.round(character.getBoundingClientRect().top))).size,
                    fontSize: getComputedStyle(label).fontSize,
                    borderLeftWidth: getComputedStyle(row).borderLeftWidth,
                    dividerWidth: getComputedStyle(row).borderBottomWidth
                };
            });

            return {
                panelWidth: panel.width,
                panelHeight: panel.height,
                panelTop: panel.top,
                searchWidth: search.width,
                searchHeight: search.height,
                searchBottom: search.bottom,
                contentBottom: content.bottom,
                footnoteTop: footnote.top,
                contentWidth: contentArea.width,
                contentHeight: contentArea.height,
                listHeight,
                scrollHeight: list.scrollHeight,
                panelCornerRadius,
                rows
            };
        });

        expect(menuLayout.panelWidth).toBeCloseTo(menuLayout.contentWidth / 2, 0);
        expect(menuLayout.panelHeight).toBeCloseTo(menuLayout.contentHeight / 2, 0);
        expect(menuLayout.searchWidth).toBe(menuLayout.panelWidth);
        expect(menuLayout.searchHeight).toBeCloseTo(menuLayout.rows[0].height, 0);
        expect(menuLayout.searchBottom).toBe(menuLayout.panelTop);
        expect(menuLayout.footnoteTop - menuLayout.contentBottom).toBe(15);
        expect(menuLayout.rows.map((row) => row.label)).toEqual(expectedNames);
        expect(menuLayout.rows[0].height).toBeCloseTo(menuLayout.listHeight / 5, 0);
        expect(menuLayout.rows.every((row) => row.textFits)).toBe(true);
        expect(new Set(menuLayout.rows.map((row) => row.fontSize)).size).toBe(1);
        if (viewport.width >= 768) {
            expect(menuLayout.rows.every((row) => row.lineCount === 1)).toBe(true);
        }
        expect(menuLayout.panelCornerRadius).toHaveLength(2);
        expect(menuLayout.panelCornerRadius.every((radius) => radius > 0)).toBe(true);
        expect(menuLayout.panelCornerRadius[0]).not.toBe(menuLayout.panelCornerRadius[1]);
        expect(menuLayout.rows[0].borderLeftWidth).toBe("0px");
        expect(menuLayout.rows[0].dividerWidth).toBe("2px");
        expect(menuLayout.scrollHeight).toBeGreaterThan(menuLayout.listHeight);

        const lastRow = page.getByRole("button", { name: expectedNames[expectedNames.length - 1] });
        await lastRow.scrollIntoViewIfNeeded();
        await expect(lastRow).toBeVisible();
        await expect(page.locator(".menu-items")).not.toHaveJSProperty("scrollTop", 0);

        const firstRow = page.getByRole("button", { name: expectedNames[0] });
        await firstRow.hover();
        await expect(firstRow).toHaveCSS("color", "rgb(255, 255, 255)");
        await expect(firstRow).toHaveCSS("background-color", "rgb(0, 0, 0)");
    }
});

test("menu search field shows its prompt and uses the specified highlight color", async ({ page }) => {
    await page.goto("/Menu/Menu.html");

    const search = page.getByRole("searchbox", { name: "Find Drink" });
    const prompt = page.locator(".menu-search-prompt");
    const searchContainer = page.locator(".menu-search");
    await expect(prompt).toHaveText("Find Drink");
    await expect(search).toHaveAttribute("placeholder", " ");

    await search.focus();
    await expect(search).toHaveCSS("color", "rgb(228, 174, 160)");
    await expect(search).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(searchContainer).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(searchContainer).toHaveCSS("border-top-color", "rgb(0, 0, 0)");
    await expect(searchContainer).toHaveCSS("outline-width", "3px");
    await expect(searchContainer).toHaveCSS("outline-color", "rgb(0, 0, 0)");
    await expect(page.locator(".menu-search-icon")).toHaveCSS("color", "rgb(228, 174, 160)");
    await expect(prompt).toHaveCSS("opacity", "0");

    const allMenuNames = await page.locator(".menu-item").evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label"))
    );
    const visibleMenuItems = page.locator(".menu-item:not([hidden])");
    const noResultsMessage = page.locator(".menu-list-status");

    await search.fill("LATTE");
    const visibleNames = await visibleMenuItems.evaluateAll((items) =>
        items.map((item) => item.getAttribute("aria-label"))
    );
    expect(visibleNames.length).toBeGreaterThan(0);
    expect(visibleNames.every((name) => name.toLocaleLowerCase().includes("latte"))).toBe(true);
    expect(visibleNames).toEqual(
        allMenuNames.filter((name) => name.toLocaleLowerCase().includes("latte"))
    );
    await expect(noResultsMessage).toBeHidden();

    await search.fill("Caffè Latte");
    await expect(visibleMenuItems).toHaveCount(1);
    await expect(visibleMenuItems).toHaveAccessibleName("Caffè Latte");

    await search.fill("no matching drink");
    await expect(visibleMenuItems).toHaveCount(0);
    await expect(noResultsMessage).toBeVisible();

    await search.fill("");
    await expect(visibleMenuItems).toHaveCount(allMenuNames.length);
    await expect(noResultsMessage).toBeHidden();

    await search.fill("Latte");
    await search.blur();
    await expect(prompt).toHaveCSS("opacity", "0");
});

test("placeholder opens the detail window, and Escape or close restores the menu", async ({ page }) => {
    await page.goto("/Menu/Menu.html");

    const menuMain = page.locator(".menu-main");
    const menuContent = page.locator(".menu-content");
    const search = page.getByRole("searchbox", { name: "Find Drink" });
    const selectedItem = page.getByRole("button", {
        name: "Banana Chocolate Smoothie",
        exact: true
    });
    const exitHint = page.getByRole("status");
    const detailsWindow = page.getByRole("region", { name: "Beverage details" });
    const detailsTitle = detailsWindow.locator(".menu-details-title");
    const preparationValue = detailsWindow.locator(".menu-preparation-row p").nth(0).locator("span");
    const caloriesValue = detailsWindow.locator(".menu-preparation-row p").nth(1).locator("span");
    const nutritionValues = detailsWindow.locator(".menu-nutrition-item strong");
    const closeButton = page.getByRole("button", { name: "Close beverage details" });
    const sizeTrigger = detailsWindow.locator(".menu-size-trigger");
    const sizeOptions = detailsWindow.getByRole("group", { name: "Drink size options" });
    const orderItems = detailsWindow.locator(".menu-details-order-items");
    const orderConfirmation = detailsWindow.locator(".menu-order-confirmation");
    const orderFooter = detailsWindow.locator(".menu-details-footer");
    const orderButton = detailsWindow.getByRole("button", { name: "Order", exact: true });

    await selectedItem.click();

    await expect(menuMain).toHaveClass(/is-dimmed/);
    await expect(menuContent).toHaveJSProperty("inert", true);
    await expect(exitHint).toBeVisible();
    await expect(exitHint).toHaveText("Press esc to exit");
    await expect(exitHint).toHaveCSS("opacity", "1");
    await expect(detailsWindow).toBeVisible();
    await expect(detailsWindow.locator(".menu-details-eyebrow")).toHaveText("BEVERAGE DETAILS");
    await expect(detailsTitle).toHaveText("Banana Chocolate Smoothie");
    await expect(detailsWindow.locator(".menu-preparation-row")).toContainText("Preparation:");
    await expect(detailsWindow.locator(".menu-preparation-row")).toContainText("Calories:");
    await expect(detailsWindow.locator(".menu-preparation-row").locator("p")).toHaveCount(2);
    await expect(detailsWindow.locator(".menu-nutrition-item")).toHaveCount(5);
    await expect(preparationValue).toHaveText("2% Milk");
    await expect(caloriesValue).toHaveText("300");
    await expect(nutritionValues).toHaveText(["5 g", "160 g", "34 g", "20 g", "15 mg"]);
    await expect(detailsWindow).not.toContainText("Example values from one matching JSON record");
    await expect(sizeTrigger).toBeVisible();
    await expect(sizeTrigger).toHaveCSS("font-size", await orderButton.evaluate((button) =>
        getComputedStyle(button).fontSize
    ));
    const sizeTriggerBounds = await sizeTrigger.boundingBox();
    const orderButtonBounds = await orderButton.boundingBox();
    expect(sizeTriggerBounds.height).toBe(orderButtonBounds.height);
    await expect(sizeOptions).toBeHidden();
    await expect(orderButton).toBeVisible();
    await expect(orderButton).toBeEnabled();
    await expect(orderButton).toHaveCSS("background-color", "rgb(228, 174, 160)");
    await expect(closeButton).toBeFocused();
    await sizeTrigger.click();
    await expect(sizeOptions).toBeVisible();
    const sizeOptionsBounds = await sizeOptions.boundingBox();
    const lastSizeOptionBounds = await sizeOptions.locator(".menu-size-option").last().boundingBox();
    expect(sizeOptionsBounds.y + sizeOptionsBounds.height).toBeLessThan(sizeTriggerBounds.y);
    expect(sizeTriggerBounds.y - sizeOptionsBounds.y - sizeOptionsBounds.height).toBeCloseTo(8, 0);
    expect(Math.abs(
        sizeOptionsBounds.x + sizeOptionsBounds.width / 2
        - sizeTriggerBounds.x - sizeTriggerBounds.width / 2
    )).toBeLessThan(1);
    expect(sizeOptionsBounds.y + sizeOptionsBounds.height - lastSizeOptionBounds.y - lastSizeOptionBounds.height)
        .toBe(2);
    await sizeOptions.getByRole("button", { name: "Size: Small" }).click();
    await expect(sizeTrigger).toHaveText("Size: Small");
    await sizeTrigger.click();
    await sizeOptions.getByRole("button", { name: "Size: Medium" }).click();
    await expect(sizeTrigger).toHaveText("Size: Medium");
    await sizeTrigger.click();
    await sizeOptions.getByRole("button", { name: "Size: Large" }).click();
    await expect(sizeTrigger).toHaveText("Size: Large");
    await orderButton.hover();
    await expect(orderButton).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(detailsWindow).toBeVisible();
    await expect(menuMain).toHaveClass(/is-dimmed/);
    await sizeTrigger.click();
    await expect(sizeOptions).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sizeOptions).toBeHidden();
    await expect(detailsWindow).toBeVisible();
    await expect(menuMain).toHaveClass(/is-dimmed/);
    await expect(sizeTrigger).toHaveText("Size: Large");
    const overlayColor = await menuMain.evaluate((element) =>
        getComputedStyle(element, "::after").backgroundColor
    );
    expect(overlayColor).toBe("rgba(0, 0, 0, 0.5)");
    const transitionDuration = await menuMain.evaluate((element) =>
        getComputedStyle(element, "::after").transitionDuration
    );
    expect(getSeconds(transitionDuration)).toBeLessThanOrEqual(0.75);
    const windowBounds = await detailsWindow.boundingBox();
    const mainBounds = await menuMain.boundingBox();
    const spacingBounds = await detailsWindow.evaluate((element) => {
        const styles = getComputedStyle(element);
        const content = element.querySelector(".menu-details-content");
        const nutritionGrid = element.querySelector(".menu-nutrition-grid");
        const spacer = element.querySelector(".menu-details-bottom-space");
        const contentBounds = content.getBoundingClientRect();
        const nutritionBounds = nutritionGrid.getBoundingClientRect();
        const spacerBounds = spacer.getBoundingClientRect();
        return {
            bottomPadding: parseFloat(styles.paddingBottom),
            spaceAboveFooter: contentBounds.bottom - nutritionBounds.bottom,
            spaceBelowFooter: spacerBounds.height,
            gapToPopupBottom: element.getBoundingClientRect().bottom
                - element.querySelector(".menu-details-footer").getBoundingClientRect().bottom
        };
    });
    expect(windowBounds.x - mainBounds.x).toBe(50);
    expect(windowBounds.y - mainBounds.y).toBe(50);
    expect(mainBounds.x + mainBounds.width - windowBounds.x - windowBounds.width).toBe(50);
    expect(mainBounds.y + mainBounds.height - windowBounds.y - windowBounds.height).toBe(50);
    expect(spacingBounds.bottomPadding).toBe(0);
    expect(spacingBounds.spaceAboveFooter).toBeCloseTo(spacingBounds.spaceBelowFooter * 3, 0);
    expect(spacingBounds.gapToPopupBottom).toBeCloseTo(spacingBounds.spaceBelowFooter + 2, 0);
    const searchIsInInertContent = await search.evaluate((element) =>
        Boolean(element.closest(".menu-content[inert]"))
    );
    expect(searchIsInInertContent).toBe(true);

    await search.focus();
    await expect(search).not.toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menuContent).toHaveJSProperty("inert", false);
    await expect(menuMain).not.toHaveClass(/is-restoring/);
    await expect(exitHint).toBeHidden();
    await expect(detailsWindow).toBeHidden();
    await expect(selectedItem).toBeFocused();

    await selectedItem.click();
    await closeButton.click();
    await expect(menuContent).toHaveJSProperty("inert", false);
    await expect(detailsWindow).toBeHidden();
    await expect(selectedItem).toBeFocused();

    const secondItem = page.getByRole("button", { name: "Caffè Latte", exact: true });
    await secondItem.click();
    await expect(detailsTitle).toHaveText("Caffè Latte");
    await expect(sizeTrigger).toHaveText("Size: Medium");
    await expect(preparationValue).toHaveText("2% Milk");
    await expect(caloriesValue).toHaveText("190");
    await sizeTrigger.click();
    await sizeOptions.getByRole("button", { name: "Size: Small" }).click();
    await expect(caloriesValue).toHaveText("100");
    await sizeTrigger.click();
    await sizeOptions.getByRole("button", { name: "Size: Large" }).click();
    await expect(caloriesValue).toHaveText("240");
    const orderItemsStart = await orderItems.boundingBox();
    const orderFooterStart = await orderFooter.boundingBox();
    await orderButton.click();
    await expect(detailsTitle).toHaveText("Caffè Latte");
    await expect(orderConfirmation).toBeVisible();
    await expect(orderConfirmation).toHaveText("Thx for checking out the mockup ;)");
    await expect(orderConfirmation).toHaveCSS("color", "rgb(22, 131, 59)");
    await expect(orderItems).toHaveJSProperty("inert", true);
    await expect(orderFooter).toHaveJSProperty("inert", true);
    await expect(orderItems).toHaveCSS("opacity", "0");
    await expect(orderFooter).toHaveCSS("opacity", "0");
    expect((await orderItems.boundingBox()).x).toBeLessThan(orderItemsStart.x);
    expect((await orderFooter.boundingBox()).x).toBeLessThan(orderFooterStart.x);
    const confirmationLineCount = await orderConfirmation.locator("span").evaluateAll((characters) =>
        new Set(characters.map((character) =>
            Math.round(character.getBoundingClientRect().top)
        )).size
    );
    expect(confirmationLineCount).toBe(1);

    const confirmationTiming = await orderConfirmation.locator("span").evaluateAll((characters) => {
        const lastCharacter = getComputedStyle(characters[characters.length - 1]);
        const toMilliseconds = (time) => time.endsWith("ms")
            ? parseFloat(time)
            : parseFloat(time) * 1000;
        return {
            firstDelay: toMilliseconds(getComputedStyle(characters[0]).animationDelay),
            lastDelay: toMilliseconds(lastCharacter.animationDelay),
            duration: toMilliseconds(lastCharacter.animationDuration)
        };
    });
    expect(confirmationTiming.firstDelay).toBe(200);
    expect(confirmationTiming.lastDelay + confirmationTiming.duration).toBeLessThanOrEqual(1000);
    await expect(orderConfirmation.locator("span").last()).toHaveCSS("opacity", "1");
    await page.keyboard.press("Escape");
    await expect(detailsWindow).toBeHidden();
    await expect(menuContent).toHaveJSProperty("inert", false);

    await secondItem.click();
    await expect(detailsTitle).toHaveText("Caffè Latte");
    await expect(sizeTrigger).toHaveText("Size: Medium");
    await expect(caloriesValue).toHaveText("190");
    await expect(orderItems).toHaveJSProperty("inert", false);
    await expect(orderFooter).toHaveJSProperty("inert", false);
    await expect(orderConfirmation).toBeHidden();
    await expect(orderItems).toHaveCSS("opacity", "1");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.getByRole("button", { name: "Brewed Coffee", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.locator(".menu-content")).toHaveJSProperty("inert", false);
});

test("menu prompt and drink names fade in sequentially within 750ms and respect reduced motion", async ({ page }) => {
    await page.goto("/Menu/Menu.html");
    await expect(page.locator(".menu-items")).toHaveAttribute("aria-busy", "false");

    const characterAnimation = await page.locator(
        ".menu-search-prompt-character, .menu-item-character"
    ).evaluateAll((characters) => {
        const lastCharacter = getComputedStyle(characters[characters.length - 1]);

        return {
            characterCount: characters.length,
            delays: characters.map((character) => getComputedStyle(character).animationDelay),
            lastDelay: lastCharacter.animationDelay,
            duration: lastCharacter.animationDuration,
            animationName: lastCharacter.animationName
        };
    });

    const beverageResponse = await page.request.get("/Menu/functions/data/starbucks.json");
    const beverageData = await beverageResponse.json();
    const uniqueNames = [...new Set(beverageData.beverages.map((beverage) => beverage.name))];
    const expectedCharacterCount = "Find Drink".length
        + uniqueNames.reduce((total, name) => total + Array.from(name).length, 0);
    expect(characterAnimation.characterCount).toBe(expectedCharacterCount);
    expect(characterAnimation.animationName).toBe("menu-item-character-fade-in");

    // Verify that character delays progress down the rows and keep the total under 750ms.
    const delaysInSeconds = characterAnimation.delays.map(getSeconds);
    expect(delaysInSeconds[0]).toBe(0);
    expect(delaysInSeconds).toEqual([...delaysInSeconds].sort((first, second) => first - second));
    expect(getSeconds(characterAnimation.lastDelay) + getSeconds(characterAnimation.duration))
        .toBeLessThanOrEqual(0.75);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(page.locator(".menu-items")).toHaveAttribute("aria-busy", "false");

    const reducedMotionStyle = await page.locator(
        ".menu-search-prompt-character, .menu-item-character"
    ).first().evaluate((element) => ({
        animationName: getComputedStyle(element).animationName,
        opacity: getComputedStyle(element).opacity
    }));

    expect(reducedMotionStyle).toEqual({ animationName: "none", opacity: "1" });
});

// Check that the contact page's location dropdown works with hover and keyboard focus.
test("browser search module groups Starbucks records and finds exact drink names", async ({ page }) => {
    await page.goto("/Menu/Menu.html");

    const result = await page.evaluate(async () => {
        const { groupDrinkRecords, searchDrinkName } = await import(
            "./functions/search-browser.mjs"
        );
        const response = await fetch("./functions/data/starbucks.json");
        const beverageData = await response.json();
        const groups = groupDrinkRecords(beverageData.beverages);
        const latteIndex = searchDrinkName(groups, "Caffè Latte");

        return {
            groupCount: groups.length,
            latteIndex,
            latteVersions: groups[latteIndex]?.versions.length ?? 0,
            missingIndex: searchDrinkName(groups, "Not a drink")
        };
    });

    expect(result.groupCount).toBe(33);
    expect(result.latteIndex).toBeGreaterThanOrEqual(0);
    expect(result.latteVersions).toBeGreaterThan(1);
    expect(result.missingIndex).toBe(-1);
});

test("Contact dropdown opens on hover and closes when the pointer leaves", async ({ page }) => {
    await page.goto("/Contact/contact.html");

    const trigger = page.getByRole("button", { name: "Location" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.hover();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Lorne Park" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Truscott" })).toBeVisible();

    const expandedSize = await page.locator(".location-picker").evaluate((element) => {
        const { width, height } = element.getBoundingClientRect();
        return { width: Math.round(width), height: Math.round(height) };
    });
    expect(expandedSize).toEqual({ width: 300, height: 225 });

    await page.getByRole("link", { name: "Home" }).hover();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

// Check that the contact page's location dropdown works with hover and keyboard focus.
test("Contact dropdown opens for keyboard focus and closes when focus leaves", async ({ page }) => {
    await page.goto("/Contact/contact.html");

    const trigger = page.getByRole("button", { name: "Location" });
    await trigger.focus();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const firstOption = page.getByRole("button", { name: "Lorne Park" });
    await firstOption.focus();
    await expect(firstOption).toBeFocused();

    await page.getByRole("link", { name: "Home" }).focus();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

// Check that the contact page's location dropdown updates the address and closes when a location is chosen.
test("choosing a location updates the address and closes the dropdown", async ({ page }) => {
    await page.goto("/Contact/contact.html");

    const trigger = page.getByRole("button", { name: "Location" });
    const address = page.locator(".contact-address .visually-hidden");
    const choices = [
        { name: "Lorne Park", address: "Address: 1324 Lorne Park rd" },
        { name: "Truscott", address: "Coming Soon" }
    ];

    for (const choice of choices) {
        await trigger.hover();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");

        await page.getByRole("button", { name: choice.name }).click();

        await expect(address).toHaveText(choice.address);
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await expect(page.getByRole("button", { name: choice.name })).toBeHidden();
        await expect(trigger).toBeFocused();
    }

    await expect(page.locator(".contact-address .contact-detail-animation"))
        .toHaveText("Coming Soon");
});

test("Contact dropdown and text fit within short desktop viewports", async ({ page }) => {
    const viewports = [
        { width: 1024, height: 600 },
        { width: 1280, height: 390 }
    ];

    for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.goto("/Contact/contact.html");
        await page.getByRole("button", { name: "Location" }).focus();

        const layout = await page.evaluate(() => {
            const picker = document.querySelector(".location-picker").getBoundingClientRect();
            const details = document.querySelector(".contact-details").getBoundingClientRect();
            const sidePadding = Number.parseFloat(
                getComputedStyle(document.querySelector(".contact-main")).paddingLeft
            );

            return {
                viewportHeight: window.innerHeight,
                documentHeight: document.documentElement.scrollHeight,
                pickerLeft: picker.left,
                pickerRight: picker.right,
                pickerTop: picker.top,
                pickerBottom: picker.bottom,
                detailsLeft: details.left,
                detailsRight: details.right,
                detailsBottom: details.bottom,
                sidePadding
            };
        });

        expect(layout.documentHeight).toBeLessThanOrEqual(layout.viewportHeight);
        expect(layout.pickerBottom).toBeLessThanOrEqual(layout.viewportHeight);
        expect(layout.pickerLeft).toBeGreaterThanOrEqual(layout.sidePadding);
        expect(layout.pickerRight).toBeLessThanOrEqual(viewport.width - layout.sidePadding);
        expect(layout.detailsLeft).toBeGreaterThanOrEqual(layout.sidePadding);
        expect(layout.detailsRight).toBeLessThanOrEqual(viewport.width - layout.sidePadding);
        expect(layout.detailsBottom).toBeLessThanOrEqual(
            layout.pickerTop - 12
        );
    }
});

test("Contact text fades in sequentially within one second and respects reduced motion", async ({ page }) => {
    await page.goto("/Contact/contact.html");

    const accessibleLines = await page.locator(".visually-hidden").allTextContents();
    expect(accessibleLines).toEqual([
        "Phone: 000-000-0000",
        "Email: mockuprestaurant@emailaddress.com",
        "Address: 1324 Lorne Park rd"
    ]);

    const animationTiming = await page.locator(".contact-detail-character").evaluateAll((characters) => {
        const lastCharacter = getComputedStyle(characters[characters.length - 1]);

        return {
            characterCount: characters.length,
            delays: characters.map((character) => getComputedStyle(character).animationDelay),
            lastDelay: lastCharacter.animationDelay,
            duration: lastCharacter.animationDuration,
            animationName: lastCharacter.animationName
        };
    });

    const expectedCharacterCount = accessibleLines.reduce(
        (total, line) => total + Array.from(line).length,
        0
    );
    expect(animationTiming.characterCount).toBe(expectedCharacterCount);
    expect(animationTiming.animationName).toBe("contact-detail-fade-in");

    // Check that each contact character starts after the previous one.
    const delaySeconds = animationTiming.delays.map(getSeconds);
    expect(delaySeconds[0]).toBe(0);
    expect(delaySeconds).toEqual([...delaySeconds].sort((first, second) => first - second));

    expect(getSeconds(animationTiming.lastDelay) + getSeconds(animationTiming.duration))
        .toBeLessThanOrEqual(1);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();

    const reducedMotionStyle = await page.locator(".contact-detail-character").first().evaluate((element) => ({
        animationName: getComputedStyle(element).animationName,
        opacity: getComputedStyle(element).opacity
    }));

    expect(reducedMotionStyle).toEqual({ animationName: "none", opacity: "1" });
});
