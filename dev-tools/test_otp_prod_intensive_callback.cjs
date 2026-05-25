const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => {
        console.log('JS_CONSOLE [' + msg.type() + ']:', msg.text());
    });

    page.on('response', async response => {
        if (response.url().includes('msg91')) {
            console.log('MSG91 RES:', response.status(), response.url());
            if (response.status() >= 400) {
                console.log('MSG91 ERROR BODY:', await response.text());
            }
        }
    });

    console.log('Navigating...');
    await page.goto('https://aasaanop.com/login');
    await page.waitForTimeout(3000);

    await page.evaluate(() => {
        console.log('CALLING window.sendOtp with 919999999999');
        window.sendOtp(
            '919999999999',
            (d) => console.log('OTP_CALLBACK_SUCCESS: ' + JSON.stringify(d)),
            (e) => console.log('OTP_CALLBACK_FAILURE: ' + JSON.stringify(e))
        );
    });

    await page.waitForTimeout(15000); // Give it 15 seconds
    await browser.close();
})();
