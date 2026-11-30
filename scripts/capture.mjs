import { chromium } from 'playwright';
import fs from 'node:fs';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });

  // Click Start Run
  console.log('Clicking START RUN...');
  await page.getByRole('button', { name: 'START RUN [ENTER]' }).click();

  // Wait 4 seconds for waves of enemies to cluster and march
  console.log('Waiting 4s for horde waves...');
  await page.waitForTimeout(4000);

  // Extract canvas buffer directly
  const dataUrl = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return canvas ? canvas.toDataURL('image/png') : null;
  });

  if (dataUrl) {
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync('/tmp/gameplay_verified.png', base64Data, 'base64');
    console.log('Screenshot saved to /tmp/gameplay_verified.png successfully!');
  } else {
    console.error('Canvas not found');
  }

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
