const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));

    console.log('Navigating...');
    await page.goto('http://127.0.0.1:8080/login');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);

    const sendOtpType = await page.evaluate(() => {
        return typeof window.sendOtp;
    });
    console.log('window.sendOtp is:', sendOtpType);

    if (sendOtpType === 'function') {
        const res = await page.evaluate(() => {
            return new Promise(resolve => {
                try {
                    console.log('Executing window.sendOtp');
                    window.sendOtp(
                        '919999999999',
                        (data) => resolve('SUCCESS: ' + JSON.stringify(data)),
                        (error) => resolve('ERROR: ' + JSON.stringify(error))
                    );
                } catch (e) {
                    resolve('EXCEPTION: ' + e.message);
                }
            });
        });
        console.log('Callback Result:', res);
    }

    await browser.close();
})();
