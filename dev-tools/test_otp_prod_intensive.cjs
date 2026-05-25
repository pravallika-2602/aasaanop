const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => {
        console.log('BROWSER CONSOLE [' + msg.type() + ']:', msg.text());
    });
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));

    page.on('request', request => {
        if (request.url().includes('msg91')) {
            console.log('MSG91 REQ:', request.method(), request.url());
        }
    });

    page.on('response', async response => {
        if (response.url().includes('msg91')) {
            console.log('MSG91 RES:', response.status(), response.url());
            if (response.status() >= 400) {
                try {
                    const body = await response.text();
                    console.log('MSG91 ERROR BODY:', body);
                } catch (e) {
                    console.log('MSG91 ERROR (could not read body)');
                }
            }
        }
    });

    console.log('Navigating to https://aasaanop.com/login...');
    await page.goto('https://aasaanop.com/login', { waitUntil: 'networkidle' });
    console.log('Navigated...');

    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    if (await phoneInput.count() > 0) {
        await phoneInput.fill('9999999999');
        const sendBtn = await page.locator('button:has-text("Continue")');
        console.log('Clicking Send OTP...');
        await sendBtn.click();
    } else {
        console.log('Phone input not found.');
    }

    console.log('Waiting 10 seconds for MSG91 activity...');
    await page.waitForTimeout(10000);
    await browser.close();
})();
