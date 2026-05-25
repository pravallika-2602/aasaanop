const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('response', async response => {
        if (response.status() === 403) {
            console.log('403 ERROR AT:', response.url());
            try {
                const body = await response.text();
                console.log('403 ERROR BODY:', body);
            } catch (e) {
                console.log('403 ERROR (COULD NOT READ BODY)');
            }
        }
    });

    console.log('Navigating to https://aasaanop.com/login...');
    await page.goto('https://aasaanop.com/login');
    await page.waitForTimeout(2000);

    const phoneInput = await page.locator('input[placeholder="9876543210"]');
    if (await phoneInput.count() > 0) {
        await phoneInput.fill('9999999999');
        const sendBtn = await page.locator('button:has-text("Continue")');
        console.log('Clicking Send OTP...');
        await sendBtn.click();
    }

    await page.waitForTimeout(10000);
    await browser.close();
})();
