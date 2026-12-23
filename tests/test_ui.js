const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', error => console.log('BROWSER ERROR:', error.message));
  
  // Set viewport to a good size
  await page.setViewport({ width: 1280, height: 800 });
  
  console.log('Navigating to dashboard...');
  await page.goto('http://localhost:3000/intelligence', { waitUntil: 'networkidle0' });
  
  // Wait 3 seconds
  await new Promise(r => setTimeout(r, 3000));
  
  // Check if search bar exists
  const searchInput = await page.\('input[placeholder*=\"semantic\"]', el => el ? 'Found' : 'Not Found').catch(() => 'Not Found');
  console.log('Search Bar:', searchInput);
  
  // Perform a semantic search
  if (searchInput === 'Found') {
    console.log('Typing query: \"Company with high packages\"');
    await page.type('input[placeholder*=\"semantic\"]', 'Company with high packages');
    await page.keyboard.press('Enter');
    
    // Wait for network response
    console.log('Waiting for search results...');
    await new Promise(r => setTimeout(r, 6000));
    
    // Get results text
    const results = await page.\$\('.flex.items-center.justify-between.p-4', nodes => nodes.map(n => n.innerText.replace(/\\n/g, ' ')));
    console.log('Search Results:', results.length > 0 ? results.length + ' matches found' : 'No results found');
  }
  
  // Check if graph canvas exists
  const canvasExists = await page.\('canvas', el => el ? 'Found' : 'Not Found').catch(() => 'Not Found');
  console.log('3D Canvas exists:', canvasExists);

  await browser.close();
})();
