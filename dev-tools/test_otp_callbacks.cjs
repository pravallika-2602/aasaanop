const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: false }); // not headless to avoid ip-api 403
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));

    // Inject a logger directly into window
    await page.addInitScript(() => {
        window.originalSendOtp = window.sendOtp;
        window.logOtpError = (err) => console.log('OTP_ERROR_CALLBACK:', JSON.stringify(err));
        window.logOtpSuccess = (data) => console.log('OTP_SUCCESS_CALLBACK:', JSON.stringify(data));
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
