const { test, expect } = require("@playwright/test");

// Keep page routes and titles together so navigation checks use one source of truth.
const pages = [
    { name: "Home", path: "/index.html", title: "Spartans Beverages" },
    { name: "Menu", path: "/Menu/Menu.html", title: "Menu" },
    { name: "Order", path: "/Order/order.html", title: "Order" },
    { name: "Contact", path: "/Contact/contact.html", title: "Contact Us" }
];

const destinations = [
    { name: "Home", path: "/index.html" },
    { name: "Menu", path: "/Menu/Menu.html" },
    { name: "Order", path: "/Order/order.html" },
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
    return duration.endsWith("ms") ? value / 1000 : value;
}

test.describe("Shared navigation", () => {
    for (const currentPage of pages) {
        test(`${currentPage.name} page links to every site page`, async ({ page }) => {
            await page.goto(currentPage.path);
            await expect(page).toHaveTitle(currentPage.title);
            await expect(page.locator(".links-bar")).toHaveCSS("height", "75px");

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

test("Contact text fades in sequentially within one second and respects reduced motion", async ({ page }) => {
    await page.goto("/Contact/contact.html");

    const accessibleLines = await page.locator(".visually-hidden").allTextContents();
    expect(accessibleLines).toEqual([
        "Phone: 000-000-0000",
        "Email: mockuprestaurant@emailaddress.com"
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
