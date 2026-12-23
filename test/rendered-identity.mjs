import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import { site } from '../src/data/site.ts';

// Run explicitly after Astro builds dist. The unit suite runs before dist exists.
const origin = 'https://raulcardenasmontoya.me';
const routes = ['/', '/about/', '/work/', '/manifesto/', '/artifacts/'];
const read = path => readFileSync(`dist${path}`, 'utf8');
const text = node => node.children.map(child => child.value ?? text(child)).join('').trim();

function checkPage(route, html) {
  const page = parse(html);
  function one(selector) {
    const nodes = all(page, selector);
    assert.equal(nodes.length, 1, `${route} expected one ${selector}`);
    return nodes[0];
  }
  function check(field, actual, expected) {
    assert.deepEqual(actual, expected, `${route} ${field}`);
  }

  const brand = one('header a.brand');
  check('brand text', text(brand), site.name);
  check('brand destination', brand.attributes.href, '/');
  check('brand accessible name', brand.attributes['aria-label'], `${site.name} home`);
  check('footer credit', text(one('footer.site-footer p')).replace(/^© \d{4} /, ''), site.fullName);
  const links = all(page, 'footer.site-footer a');
  const email = links.find(link => text(link) === site.email);
  check('email destination', email?.attributes.href, `mailto:${site.email}`);
  for (const profile of Object.values(site.social)) {
    const link = links.find(link => link.attributes.href === profile);
    assert.ok(link?.attributes.rel?.split(/\s+/).includes('me'), `${route} footer profile ${profile}`);
  }

  check('title brand', text(one('head title')).split(' · ')[0], `${site.fullName} — ${site.title}`);
  check('og:site_name', one('meta[property="og:site_name"]').attributes.content, site.fullName);
  check('og:url', one('meta[property="og:url"]').attributes.content, origin + route);
  check('canonical', one('link[rel="canonical"]').attributes.href, origin + route);
  for (const meta of all(page, 'meta')) {
    if (/^(robots|googlebot|bingbot)$/i.test(meta.attributes.name)) {
      assert.doesNotMatch(meta.attributes.content, /\b(noindex|none)\b/i, `${route} robots`);
    }
  }

  const json = text(one('head script[type="application/ld+json"]'));
  let person;
  assert.doesNotThrow(() => { person = JSON.parse(json); }, `${route} Person JSON-LD`);
  check('Person type', person?.['@type'], 'Person');
  check('Person name', person.name, site.fullName);
  check('Person email', person.email, site.email);
  check('Person url', person.url, origin + '/');
  assert.ok(Array.isArray(person.sameAs), `${route} Person sameAs`);
  check('Person sameAs', person.sameAs.sort(), Object.values(site.social).sort());
}

test('public identity matches the verified profile', () => {
  assert.equal(site.fullName, 'Raul Cardenas Montoya');
  assert.equal(site.name, site.fullName);
  assert.equal(site.social.linkedin.replace(/\/$/, ''), 'https://www.linkedin.com/in/raul-cardenas-montoya');
});

for (const route of routes) {
  test(`${route} rendered identity and indexability`, () => checkPage(route, read(route + 'index.html')));
}

test('robots and sitemaps cover the public routes and exclude the redirect and error page', () => {
  const robots = read('/robots.txt');
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap-index.xml`));
  assert.doesNotMatch(robots, /^Disallow:[ \t]*\//im);
  const locations = path => all(parse(read(path)), 'loc').map(text);
  const urls = locations('/sitemap-index.xml').flatMap(url => {
    assert.equal(new URL(url).origin, origin);
    return locations(new URL(url).pathname);
  });
  for (const route of routes) assert.ok(urls.includes(origin + route), `${route} sitemap`);
  for (const path of ['/404.html', '/projects/index.html']) {
    const page = parse(read(path));
    assert.ok(all(page, 'meta[name="robots"]').some(m => m.attributes.content === 'noindex'), `${path} noindex`);
  }
  for (const path of ['/404.html', '/404/', '/projects/']) assert.ok(!urls.includes(origin + path), `${path} sitemap`);
});

test('diagnostics identify broken identity fields without policing project prose', () => {
  const html = read('/work/index.html');
  const check = copy => checkPage('/work/', copy);
  check(html.replace('</main>', '<p>Ship of Theseus Workstation</p></main>'));
  assert.throws(() => check(html.replace(`${site.name} home`, 'Old name home')), /\/work\/ brand accessible name/);
  assert.throws(() => check(html.replace('"@context"', 'broken')), /\/work\/ Person JSON-LD/);
  assert.throws(() => check(html.replaceAll(`mailto:${site.email}`, 'mailto:stale@example.org')), /\/work\/ email destination/);
});
