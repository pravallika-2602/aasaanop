const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));
    page.on('response', async response => {
        // ignore images/fonts to reduce noise
        if (response.url().includes('msg91')) {
            console.log('MSG91 HTTP:', response.status(), response.url());
            if (response.status() >= 400) {
                try {
                    const body = await response.text();
                    console.log('MSG91 ERROR BODY:', body);
                } catch (e) { }
            }
        }
    });

    console.log('Navigating to https://aasaanop.com/login...');
    await page.goto('https://aasaanop.com/login');
    console.log('Navigated...');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);

    // Check if window.sendOtp exists
    const hasSendOtp = await page.evaluate(() => typeof window.sendOtp === 'function');
    console.log('has window.sendOtp:', hasSendOtp);

    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    if (await phoneInput.count() > 0) {
        await phoneInput.fill('9999999999');
        const sendBtn = await page.locator('button:has-text("Continue")');
        await sendBtn.click();
        console.log('Clicked Send OTP');
    } else {
        console.log('Could not find phone input. Ensure this is the right page.');
    }

    await page.waitForTimeout(4000);
    await browser.close();
})();
