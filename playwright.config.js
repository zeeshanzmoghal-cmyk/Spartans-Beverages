const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    reporter: "list",
    use: {
        baseURL: "http://127.0.0.1:4173",
        browserName: "chromium",
        trace: "retain-on-failure"
    },
    webServer: {
        // Serve the plain HTML project locally so tests use normal relative URLs.
        command: "http-server . -a 127.0.0.1 -p 4173 -c-1 -s",
        url: "http://127.0.0.1:4173/index.html",
        reuseExistingServer: !process.env.CI,
        timeout: 30_000
    }
});
