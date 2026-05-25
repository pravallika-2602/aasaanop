const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));
    page.on('response', response => {
        if (response.status() >= 400) {
            console.log('HTTP ERROR', response.status(), response.url());
        }
    });
    console.log('Navigating...');
    await page.goto('http://localhost:8080/login');
    console.log('Navigated to login...');
    await page.waitForTimeout(5000);
    await browser.close();
})();
