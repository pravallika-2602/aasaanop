const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    console.log('Navigating...');
    await page.goto('http://127.0.0.1:8080/login');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);

    console.log('Calling window.sendOtp directly...');
    page.evaluate(() => {
        if (typeof window.sendOtp === 'function') {
            window.sendOtp(
                '919999999999',
                (data) => console.log('SUCCESS: ' + JSON.stringify(data)),
                (error) => console.log('ERROR: ' + JSON.stringify(error))
            );
        }
    });

    await page.waitForTimeout(3000); // Wait for hcaptcha to potentially render
    await page.screenshot({ path: 'test_otp_hcaptcha.png' });
    console.log('Screenshot saved.');

    await browser.close();
})();
