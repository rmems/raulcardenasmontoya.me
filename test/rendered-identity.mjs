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
  const mailto = `mailto:${site.email}`;
  check('header email destination', one('header.site-header a.header-profile').attributes.href, mailto);
  const footerEmail = links.find(link => text(link) === site.email);
  check('footer email destination', footerEmail?.attributes.href, mailto);
  if (route === '/about/') {
    const aboutEmail = all(page, 'main a').find(link => text(link) === site.email);
    check('About email destination', aboutEmail?.attributes.href, mailto);
  }
  for (const profile of Object.values(site.social)) {
    const link = links.find(link => link.attributes.href === profile);
    assert.ok(link?.attributes.rel?.split(/\s+/).includes('me'), `${route} footer profile ${profile}`);
  }

  check('title brand', text(one('head title')).split(' · ')[0], `${site.fullName} — ${site.title}`);
  check('og:site_name', one('meta[property="og:site_name"]').attributes.content, site.fullName);
  check('og:url', one('meta[property="og:url"]').attributes.content, origin + route);
  const canonical = one('link[rel="canonical"]');
  check('canonical parent', canonical.parent?.name, 'head');
  check('canonical', canonical.attributes.href, origin + route);
  for (const meta of all(page, 'meta')) {
    if (/^(robots|googlebot|bingbot)$/i.test(meta.attributes.name)) {
      assert.doesNotMatch(meta.attributes.content, /\b(noindex|none)\b/i, `${route} robots`);
    }
  }

  const json = text(one('head script[type="application/ld+json"]'));
  let person;
  try {
    person = JSON.parse(json);
  } catch (error) {
    assert.fail(`${route} Person JSON-LD: ${error.message}`);
  }
  assert.ok(person && typeof person === 'object' && !Array.isArray(person), `${route} Person JSON-LD must be an object`);
  check('Person context', person['@context'], 'https://schema.org');
  check('Person type', person['@type'], 'Person');
  check('Person name', person.name, site.fullName);
  check('Person email', person.email, site.email);
  check('Person url', person.url, origin + '/');
  assert.ok(Array.isArray(person.sameAs), `${route} Person sameAs`);
  const profiles = Object.values(site.social);
  check('Person sameAs count', person.sameAs.length, profiles.length);
  check('Person sameAs', new Set(person.sameAs), new Set(profiles));
}

test('public identity matches the verified profile', () => {
  assert.equal(site.fullName, 'Raul Cardenas Montoya');
  assert.equal(site.name, site.fullName);
  assert.equal(site.social.linkedin.replace(/\/$/, ''), 'https://www.linkedin.com/in/raul-cardenas-montoya');
});

for (const route of routes) {
  test(`${route} rendered identity and indexability`, () => checkPage(route, read(route + 'index.html')));
}

function checkRobots(robots) {
  const directives = robots.split(/\r?\n/)
    .map(line => line.split('#', 1)[0].trim())
    .map(line => /^([^:]+):\s*(.*)$/.exec(line))
    .filter(Boolean);
  assert.ok(directives.some(([, name, value]) =>
    name.trim().toLowerCase() === 'sitemap' && value === origin + '/sitemap-index.xml'),
  'robots.txt must advertise the sitemap index');
  // The public portfolio allows crawling across the site for every user agent.
  for (const [, name, value] of directives) {
    if (name.trim().toLowerCase() === 'disallow') {
      assert.equal(value, '', 'robots.txt must allow site-wide crawling');
    }
  }
}

function checkSitemaps(readArtifact) {
  const locations = (path, rootName, entryName) => {
    const document = parse(readArtifact(path));
    const root = document.children.find(node => node.name === rootName);
    assert.ok(root?.attributes.xmlns === 'http://www.sitemaps.org/schemas/sitemap/0.9',
      path + ' sitemap namespace');
    return all(document, 'loc').filter(location => {
      const entry = location.parent;
      return entry?.name === entryName && entry.parent === root;
    }).map(text);
  };
  const indexUrls = locations('/sitemap-index.xml', 'sitemapindex', 'sitemap');
  assert.ok(indexUrls.length > 0, 'sitemap index must contain nested sitemap locations');
  const urls = new Set(indexUrls.flatMap(url => {
    assert.equal(new URL(url).origin, origin);
    return locations(new URL(url).pathname, 'urlset', 'url');
  }));
  for (const route of routes) assert.ok(urls.has(origin + route), `${route} sitemap`);
  for (const path of ['/404.html', '/404/', '/projects/']) assert.ok(!urls.has(origin + path), `${path} sitemap`);
}

test('robots and sitemaps cover the public routes and exclude the redirect and error page', () => {
  checkRobots(read('/robots.txt'));
  checkSitemaps(read);
  for (const path of ['/404.html', '/projects/index.html']) {
    const page = parse(read(path));
    assert.ok(all(page, 'meta[name="robots"]').some(m => m.attributes.content === 'noindex'), `${path} noindex`);
  }
});

test('diagnostics identify broken identity fields without policing project prose', () => {
  const html = read('/work/index.html');
  const check = copy => checkPage('/work/', copy);
  check(html.replace('</main>', '<p>Ship of Theseus Workstation</p></main>'));
  assert.throws(() => check(html.replace(`${site.name} home`, 'Old name home')), /\/work\/ brand accessible name/);
  assert.throws(() => check(html.replace('"@context"', 'broken')), /\/work\/ Person JSON-LD/);
  assert.throws(() => check(html.replace(/<script type="application\/ld\+json">.*?<\/script>/s,
    '<script type="application/ld+json">null</script>')), /\/work\/ Person JSON-LD must be an object/);
});

test('diagnostics identify each wrong email destination independently', () => {
  const html = read('/about/index.html');
  const cases = [
    [/<header\b[^>]*>.*?<\/header>/s, /\/about\/ header email destination/],
    [/<footer\b[^>]*>.*?<\/footer>/s, /\/about\/ footer email destination/],
    [/<main\b[^>]*>.*?<\/main>/s, /\/about\/ About email destination/],
  ];
  for (const [section, diagnostic] of cases) {
    const copy = html.replace(section, part => part.replace('mailto:' + site.email, '/contact/'));
    assert.throws(() => checkPage('/about/', copy), diagnostic);
  }
});

test('robots diagnostics reject a commented sitemap or a disallow with whitespace', () => {
  const sitemap = 'Sitemap: ' + origin + '/sitemap-index.xml';
  assert.throws(() => checkRobots('# ' + sitemap), /must advertise the sitemap index/);
  assert.throws(() => checkRobots(sitemap + '\nUser-agent: *\n  Disallow : /work/ # comment'),
    /must allow site-wide crawling/);
});

test('Person diagnostics reject a missing JSON-LD context', () => {
  const html = read('/about/index.html');
  const copy = html.replace('"@context":"https://schema.org",', '');
  assert.throws(() => checkPage('/about/', copy), /\/about\/ Person context/);
});

test('sitemap diagnostics reject locations outside their required entry elements', () => {
  const cases = [
    ['/sitemap-index.xml', /<sitemap>(<loc>[^<]+<\/loc>)<\/sitemap>/, /sitemap index must contain nested sitemap locations/],
    ['/sitemap-0.xml', /<url>(<loc>[^<]+\/work\/<\/loc>)[\s\S]*?<\/url>/, /\/work\/ sitemap/],
  ];
  for (const [file, entry, diagnostic] of cases) {
    const readCopy = path => path === file ? read(path).replace(entry, '$1') : read(path);
    assert.throws(() => checkSitemaps(readCopy), diagnostic);
  }
});

test('canonical diagnostics reject a link moved into the body', () => {
  const html = read('/work/index.html');
  const canonical = html.match(/<link rel="canonical"[^>]*>/)?.[0];
  assert.ok(canonical, '/work/ canonical link for mutation');
  const copy = html.replace(canonical, '').replace('</main>', canonical + '</main>');
  assert.throws(() => checkPage('/work/', copy), /\/work\/ canonical parent/);
});

test('sitemap diagnostics reject an incorrect index or child namespace', () => {
  for (const file of ['/sitemap-index.xml', '/sitemap-0.xml']) {
    const readCopy = path => path === file
      ? read(path).replace('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', 'xmlns="urn:wrong-sitemap"')
      : read(path);
    assert.throws(() => checkSitemaps(readCopy), { message: file + ' sitemap namespace' });
  }
});
