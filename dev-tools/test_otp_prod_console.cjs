const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => {
        console.log('JS_CONSOLE [' + msg.type() + ']:', msg.text());
    });

    console.log('Navigating...');
    await page.goto('https://aasaanop.com/login');
    await page.waitForTimeout(2000);

    await page.evaluate(() => {
        if (typeof window.sendOtp !== 'function') {
            console.log('CRITICAL: window.sendOtp is missing!');
        } else {
            console.log('window.sendOtp is present.');
        }
    });

    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    if (await phoneInput.count() > 0) {
        await phoneInput.fill('9999999999');
        console.log('Input filled.');
        await page.locator('button:has-text("Continue")').click();
        console.log('Click event fired.');
    }

    await page.waitForTimeout(10000);
    await browser.close();
})();
