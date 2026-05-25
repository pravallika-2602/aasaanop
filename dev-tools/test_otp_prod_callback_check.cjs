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
        }
    });

    console.log('Navigating...');
    await page.goto('https://aasaanop.com/login');
    await page.waitForTimeout(2000);

    await page.evaluate(() => {
        window.logOtp = (type, data) => console.log('OTP_EVENT_' + type + ':', JSON.stringify(data));
        if (typeof window.sendOtp === 'function') {
            console.log('Calling sendOtp with real number...');
            // NOTE: Use a real number or a test number whitelisted in MSG91
            window.sendOtp(
                '919999999999',
                (data) => window.logOtp('SUCCESS', data),
                (error) => window.logOtp('FAILURE', error)
            );
        } else {
            console.log('sendOtp is not a function');
        }
    });

    await page.waitForTimeout(10000);
    await browser.close();
})();
