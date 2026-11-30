import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const fail = (message) => { console.error('FAIL:', message); process.exitCode = 1; };
const pass = (message) => console.log('PASS:', message);

const dataFiles = ['algerien','salads','diet','traditional-desserts','modern-desserts'];
let recipes = [];
for (const name of dataFiles) {
  const rows = JSON.parse(read('data/' + name + '.json'));
  recipes = recipes.concat(rows);
}
if (!recipes.length) fail('No recipe data found');
else pass('Loaded ' + recipes.length + ' recipe records');

const seasonal = recipes.filter(recipe => recipe.season || recipe.occasion);
if (!seasonal.length) fail('No seasonal or occasion metadata found');
else pass('Seasonal metadata exists for ' + seasonal.length + ' recipes');

for (const file of ['javascript/analytics.js','javascript/favorites.js','javascript/collection-pages.js','pages/favorites.html','pages/seasonal.html','lighthouserc.json','.github/workflows/lighthouse.yml','docs/content-calendar.md','docs/search-console-playbook.md','docs/analytics-events.md']) {
  if (!fs.existsSync(path.join(root,file))) fail('Missing growth asset: ' + file);
}
if (!process.exitCode) pass('Growth assets and operating guides exist');

const home = read('index.html');
if (!home.includes('id="seasonal-cards"') || !home.includes('pages/seasonal.html')) fail('Homepage seasonal discovery is missing');
else pass('Homepage links to seasonal discovery');

const sitemap = read('sitemap.xml');
const htmlMap = read('sitemap.html');
if (!sitemap.includes('/pages/seasonal.html') || !htmlMap.includes('pages/seasonal.html')) fail('Seasonal page is absent from sitemap output');
if (sitemap.includes('/pages/favorites.html') || htmlMap.includes('pages/favorites.html')) fail('Personal favorites page must not appear in public sitemaps');
const favoritesPage = read('pages/favorites.html');
if (!favoritesPage.includes('data-collection-kind="favorites"') || !favoritesPage.includes('favorites-grid')) fail('Favorites page markup is incomplete');
if (!favoritesPage.includes('noindex')) fail('Favorites page must be noindex after SEO generation');
if (!process.exitCode) pass('Seasonal sitemap and private favorites indexing rules are correct');

for (const recipe of recipes) {
  const file = 'recipes/' + recipe.slug + '.html';
  if (!fs.existsSync(path.join(root,file))) { fail('Missing generated recipe page: ' + file); continue; }
  const html = read(file);
  for (const marker of ['data-favorite','data-share="x"','data-share="pinterest"','data-share="print"','data-recipe-rating']) {
    if (!html.includes(marker)) fail(file + ' is missing ' + marker);
  }
}
if (!process.exitCode) pass('All ' + recipes.length + ' recipe pages include favorites, social share, print and rating controls');

const serviceWorker = read('sw.js');
for (const asset of ['javascript/analytics.js','javascript/favorites.js','javascript/collection-pages.js','pages/favorites.html','pages/seasonal.html']) {
  if (!serviceWorker.includes(asset)) fail('Service worker app shell is missing ' + asset);
}
const analytics = read('javascript/analytics.js');
if (!analytics.includes('query_length') || analytics.includes('query_text')) fail('Search analytics must avoid sending raw search text');
if (!process.exitCode) pass('Offline app shell and privacy-conscious analytics checks passed');
