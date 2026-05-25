const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));
    page.on('response', async response => {
        if (response.url().includes('getWidgetProcess')) {
            console.log('MSG91 getWidgetProcess:', response.status(), await response.text());
        }
    });

    console.log('Navigating...');
    await page.goto('http://127.0.0.1:8080/login');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);

    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    await phoneInput.fill('9999999999');

    const sendBtn = await page.locator('button:has-text("Continue")');
    await sendBtn.click();
    console.log('Clicked Send OTP');

    await page.waitForTimeout(5000);
    await browser.close();
})();
