const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));
    page.on('response', response => {
        // ignore images/fonts to reduce noise
        if (response.status() >= 400 && response.url().includes('msg91')) {
            console.log('HTTP ERROR', response.status(), response.url());
        }
    });
    console.log('Navigating to http://127.0.0.1:8080/login...');
    await page.goto('http://127.0.0.1:8080/login');
    console.log('Navigated...');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);
    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    await phoneInput.fill('9999999999');
    const sendBtn = await page.locator('button:has-text("Continue")');
    await sendBtn.click();
    console.log('Clicked Send OTP');
    await page.waitForTimeout(4000);
    await browser.close();
})();
