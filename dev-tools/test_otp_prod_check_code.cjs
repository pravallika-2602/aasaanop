const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    console.log('Navigating...');
    await page.goto('https://aasaanop.com/login');
    await page.waitForTimeout(2000);

    const pageContent = await page.content();
    console.log('--- START PAGE CONTENT ---');
    console.log(pageContent.substring(0, 3000));
    console.log('--- END PAGE CONTENT ---');

    await browser.close();
})();
