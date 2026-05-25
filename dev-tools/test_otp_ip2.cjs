const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', error => console.error('BROWSER ERROR:', error));
    page.on('response', response => {
        if (response.status() >= 400 && response.url().includes('msg91')) {
            console.log('MSG91 HTTP ERROR', response.status(), response.url());
        }
    });
    console.log('Navigating to http://192.168.29.111:8080/login...');
    await page.goto('http://192.168.29.111:8080/login');
    console.log('Navigated to login...');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);
    const phoneInput = await page.locator('input[placeholder="Mobile Number"]');
    await phoneInput.fill('9999999999');
    const sendBtn = await page.locator('button:has-text("Receive OTP")');
    if (await sendBtn.count() > 0) {
        await sendBtn.click();
    } else {
        const sendBtnAlt = await page.locator('button:has-text("Send OTP")');
        await sendBtnAlt.click();
    }
    console.log('Clicked Send OTP');
    await page.waitForTimeout(3000);
    await browser.close();
})();
