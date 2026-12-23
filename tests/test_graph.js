const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', error => console.log('BROWSER ERROR:', error.message));
  
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto('http://localhost:3000/intelligence', { waitUntil: 'networkidle0' });
  
  await new Promise(r => setTimeout(r, 4000));
  
  await browser.close();
})();
