const welcomeTitle = document.querySelector(".welcome-title"); // Document is index.html

// If welcome title is there, only operate animation on the welcome title. This is to avoid errors when the welcome title is not present on other pages.
if (welcomeTitle) {
    let characterIndex = 0; // counter to keep track of each character's index for animation delay

    // Wrap each character so the welcome message can animate in reading order.
    Array.from(welcomeTitle.children).forEach((line) => {
        const characters = Array.from(line.textContent); // split the text content of the line into individual characters
        const characterSpans = characters.map((character) => {
            // Create a span for each character, set its class and aria-hidden attribute, and set the animation delay based on the character index
            const characterSpan = document.createElement("span");
            characterSpan.className = "welcome-character";
            characterSpan.setAttribute("aria-hidden", "true");
            characterSpan.style.setProperty("--character-index", characterIndex);
            characterSpan.textContent = character === " " ? "\u00a0" : character; // create a variable that CSS uses for animation delay, and replace spaces with non-breaking spaces to avoid collapsing them in the DOM
            characterIndex += 1; // increment the character index for the next character

            return characterSpan; // return the created span for the character
        });

        // Replace the original line's children with the newly created character spans
        line.replaceChildren(...characterSpans);
    });
}