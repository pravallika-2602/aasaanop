const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('response', async response => {
      console.log('NETWORK:', response.status(), response.url());
      if (response.status() >= 400 && !response.url().includes('react-devtools') && !response.url().includes('.map')) {
         console.log('HTTP ERROR', response.status(), response.url());
         try {
           console.log('ERROR BODY:', await response.text());
         } catch(e) {}
      }
    });

    console.log('Navigating...');
    await page.goto('http://127.0.0.1:8080/login');
    console.log('Waiting for Load...');
    await page.waitForTimeout(2000);
    
    console.log('Calling window.sendOtp directly...');
    const res = await page.evaluate(() => {
        return new Promise(resolve => {
            if (typeof window.sendOtp !== 'function') {
                return resolve('sendOtp missing');
            }
            try {
               window.sendOtp(
                  '919999999999',
                  (data) => resolve('SUCCESS: ' + JSON.stringify(data)),
                  (error) => resolve('ERROR: ' + JSON.stringify(error))
               );
               setTimeout(() => resolve('TIMEOUT'), 5000);
            } catch(e) {
               resolve('EXCEPTION: ' + e.message);
            }
        });
    });
    console.log('Callback Result:', res);
    
    await browser.close();
})();
