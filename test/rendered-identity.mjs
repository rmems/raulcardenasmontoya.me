import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import sax from 'sax';
import { ELEMENT_NODE, parse, TEXT_NODE, walkSync } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import { site } from '../src/data/site.ts';

// Run explicitly after Astro builds dist. The unit suite runs before dist exists.
const origin = 'https://raulcardenasmontoya.me';
const routes = ['/', '/about/', '/work/', '/manifesto/', '/artifacts/'];
const read = path => readFileSync(`dist${path}`, 'utf8');
const text = node => node.children.map(child => child.value ?? text(child)).join('').trim();

// Recover unquoted and encoded attributes on generated meta and link tags.
function readMetadataAttributes(html, { start, end }) {
  const parser = sax.parser(false, { lowercase: true });
  let attributes;
  parser.onopentag = tag => { attributes = tag.attributes; };
  // HTML consumes the longest run of decimal or hex digits. Supply the terminator
  // SAX needs before it decodes entities, so escaped ampersands stay literal.
  const tag = html.slice(start, end).replace(/(&#(?:[0-9]+|x[0-9a-f]+));?/gi, '$1;');
  parser.write(tag).close();
  assert.ok(attributes, 'Expected attributes from the rendered metadata start tag');
  return attributes;
}

// Normalize a test-only view of the rendered HTML and keep inert content out of selectors.
function parseHtml(html) {
  const document = parse(html);
  walkSync(document, node => {
    if (node.type !== ELEMENT_NODE) return;
    node.name = node.name.toLowerCase();
    const attributes = Object.create(null);
    const source = node.name === 'meta' || node.name === 'link'
      ? readMetadataAttributes(html, node.loc[0])
      : node.attributes;
    for (const [name, value] of Object.entries(source)) {
      attributes[name.toLowerCase()] ??= value;
    }
    node.attributes = attributes;
    if (node.name === 'template' || node.name === 'noscript') node.children = [];
  });
  return document;
}

function checkPage(route, html) {
  const page = parseHtml(html);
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

  checkPageMetadata(route, page, check);
}

function checkPageMetadata(route, page, check) {
  const head = activeHeadChildren(page);
  function oneFromHead(selector) {
    const nodes = all(page, selector).filter(node => head.includes(node));
    assert.equal(nodes.length, 1, `${route} expected one ${selector}`);
    return nodes[0];
  }

  check('title brand', text(oneFromHead('title')).split(' · ')[0], `${site.fullName} — ${site.title}`);
  check('og:site_name', oneFromHead('meta[property="og:site_name"]').attributes.content, site.fullName);
  check('og:url', oneFromHead('meta[property="og:url"]').attributes.content, origin + route);
  const canonicals = all(page, 'link[rel]').filter(link =>
    link.attributes.rel.toLowerCase().split(/[\t\n\f\r ]+/).includes('canonical'));
  check('expected one canonical link', canonicals.length, 1);
  const [canonical] = canonicals;
  check('canonical parent', canonical.parent?.name, 'head');
  check('canonical in document head', head.includes(canonical), true);
  checkHeadElements(route, canonical.parent);
  check('canonical', canonical.attributes.href, origin + route);
  for (const meta of all(page, 'meta')) {
    if (/^(robots|googlebot|bingbot)$/i.test(meta.attributes.name)) {
      assert.doesNotMatch(meta.attributes.content, /\b(noindex|none)\b/i, `${route} robots`);
    }
  }

  checkPerson(route, text(oneFromHead('script[type="application/ld+json"]')), check);
}

const headElements = new Set(['base', 'link', 'meta', 'noscript', 'script', 'style', 'template', 'title']);

const htmlWhitespace = /^[\t\n\f\r ]*$/;

function activeHeadChildren(document) {
  const { children } = document.children.find(node => node.name === 'html') ?? document;
  // Astro's redirect page omits <head>. Its leading metadata forms an implied head.
  for (const [index, node] of children.entries()) {
    if (node.name === 'head') return node.children;
    const bodyElement = node.type === ELEMENT_NODE && !headElements.has(node.name);
    const bodyText = node.type === TEXT_NODE && !htmlWhitespace.test(node.value);
    if (bodyElement || bodyText) return children.slice(0, index);
  }
  return children;
}

function checkHeadElements(route, head) {
  for (const child of head.children) {
    if (child.type === TEXT_NODE) {
      assert.match(child.value, htmlWhitespace, route + ' unexpected text in head');
    } else if (child.name) {
      assert.ok(headElements.has(child.name), route + ' invalid head element: ' + child.name);
    }
  }
}

function checkPerson(route, json, check) {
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

const sitemapNamespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';

function sitemapLocations(xml, path, rootName, entryName) {
  const parser = sax.parser(true, { xmlns: true, strictEntities: true });
  const elements = [];
  const locations = [];
  let sawRoot = false;
  let location;
  let entryStart = 0;
  const isEntry = tag => tag.local === entryName && tag.uri === sitemapNamespace;

  parser.onerror = error => assert.fail(path + ' malformed XML: ' + error.message);
  parser.ondoctype = () => assert.fail(path + ' sitemap must not declare a DOCTYPE');
  parser.onopentag = tag => {
    elements.push(tag);
    if (elements.length === 1) {
      assert.ok(!sawRoot, path + ' sitemap must have one root');
      sawRoot = true;
      assert.equal(tag.local, rootName, path + ' sitemap root');
      assert.ok(tag.uri === sitemapNamespace, path + ' sitemap namespace');
    }
    assert.ok(location === undefined, path + ' sitemap location must contain only text');
    const [, entry, loc] = elements;
    if (elements.length === 3 && isEntry(entry)
        && loc.local === 'loc' && loc.uri === sitemapNamespace) {
      location = '';
    }
  };
  parser.ontext = parser.oncdata = value => {
    if (location !== undefined) location += value;
  };
  parser.onclosetag = () => {
    if (location !== undefined) {
      locations.push(location.trim());
      location = undefined;
    }
    const tag = elements.pop();
    if (elements.length === 1 && isEntry(tag)) {
      assert.ok(locations.length - entryStart === 1, path + ' ' + entryName + ' must contain exactly one sitemap loc');
      entryStart = locations.length;
    }
  };
  parser.write(xml).close();
  assert.ok(sawRoot, path + ' sitemap root missing');
  return locations;
}

function checkSitemaps(readArtifact) {
  const locations = (path, rootName, entryName) =>
    sitemapLocations(readArtifact(path), path, rootName, entryName);
  const indexUrls = locations('/sitemap-index.xml', 'sitemapindex', 'sitemap');
  assert.ok(indexUrls.length > 0, 'sitemap index must contain nested sitemap locations');
  const urls = new Set(indexUrls.flatMap(url => {
    assert.equal(new URL(url).origin, origin);
    const path = new URL(url).pathname;
    const pageUrls = locations(path, 'urlset', 'url');
    for (const pageUrl of pageUrls) {
      assert.ok(new URL(pageUrl).origin === origin, path + ' noncanonical page URL ' + pageUrl);
    }
    return pageUrls;
  }));
  for (const route of routes) assert.ok(urls.has(origin + route), `${route} sitemap`);
  const excluded = new Set(['/404.html', '/404/', '/projects/', '/projects/index.html']);
  for (const url of urls) {
    const { pathname } = new URL(url);
    assert.ok(!excluded.has(pathname), pathname + ' sitemap');
  }
}

function checkNoindex(path, html) {
  const head = activeHeadChildren(parseHtml(html));
  assert.ok(head.some(node => node.name === 'meta' && node.attributes.name?.toLowerCase() === 'robots'
    && node.attributes.content === 'noindex'), path + ' noindex');
}

test('robots and sitemaps cover the public routes and exclude the redirect and error page', () => {
  checkRobots(read('/robots.txt'));
  checkSitemaps(read);
  for (const path of ['/404.html', '/projects/index.html']) checkNoindex(path, read(path));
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

test('sitemap diagnostics reject truncated XML', () => {
  const readCopy = path => path === '/sitemap-0.xml'
    ? read(path).replace('</urlset>', '')
    : read(path);
  assert.throws(() => checkSitemaps(readCopy), /\/sitemap-0\.xml malformed XML/);
});

test('sitemap diagnostics exclude entries or locations that override the namespace', () => {
  const cases = [
    [/<url>(<loc>[^<]+\/work\/<\/loc>)/, '<url xmlns="urn:wrong-sitemap">$1', /\/work\/ sitemap/],
    [/<loc>([^<]+\/work\/)<\/loc>/, '<loc xmlns="urn:wrong-sitemap">$1</loc>', /url must contain exactly one sitemap loc/],
  ];
  for (const [pattern, replacement, diagnostic] of cases) {
    const readCopy = path => path === '/sitemap-0.xml' ? read(path).replace(pattern, replacement) : read(path);
    assert.throws(() => checkSitemaps(readCopy), diagnostic);
  }
});

test('sitemap diagnostics require one location per entry', () => {
  const cases = [
    ['/sitemap-index.xml', 'sitemap', /(<loc>[^<]+<\/loc>)/, '$1$1'],
    ['/sitemap-0.xml', 'url', /<\/url>[ \t\r\n]*<url>/, ''],
  ];
  for (const [file, entry, duplicatePattern, replacement] of cases) {
    const source = read(file);
    const formattedBoundary = '</url>\n  <url>';
    const xml = entry === 'url' ? source.replace(duplicatePattern, formattedBoundary) : source;
    if (entry === 'url') {
      assert.equal(xml.match(duplicatePattern)?.[0], formattedBoundary, 'mutation must target the formatted first boundary');
    }
    const diagnostic = { message: file + ' ' + entry + ' must contain exactly one sitemap loc' };
    const copies = [
      xml.replace(/<loc>[^<]+<\/loc>/, ''),
      xml.replace(duplicatePattern, replacement),
    ];
    for (const copy of copies) {
      assert.notEqual(copy, xml, file + ' mutation must change the fixture');
      assert.throws(() => checkSitemaps(path => path === file ? copy : read(path)), diagnostic);
    }
  }
});

test('sitemap diagnostics reject a noncanonical origin on an additional page', () => {
  const alternate = 'https://www.raulcardenasmontoya.me/contact/';
  const readCopy = path => path === '/sitemap-0.xml'
    ? read(path).replace(origin + '/contact/', alternate)
    : read(path);
  assert.throws(() => checkSitemaps(readCopy), {
    message: '/sitemap-0.xml noncanonical page URL ' + alternate,
  });
});

test('head diagnostics reject body content before the canonical', () => {
  const html = read('/work/index.html');
  const copy = html.replace('<link rel="canonical"', '<div>Body content</div><link rel="canonical"');
  assert.notEqual(copy, html, '/work/ must contain a canonical link for mutation');
  assert.throws(() => checkPage('/work/', copy), /\/work\/ invalid head element: div/);
});

test('head diagnostics allow whitespace and comments but reject text before the canonical', () => {
  const html = read('/work/index.html');
  const canonical = '<link rel="canonical"';
  assert.ok(html.includes(canonical), '/work/ must contain a canonical link for mutation');
  checkPage('/work/', html.replace(canonical, ' \t\r\n<!-- Portfolio metadata -->' + canonical));
  const copy = html.replace(canonical, 'Portfolio preview' + canonical);
  assert.throws(() => checkPage('/work/', copy), /\/work\/ unexpected text in head/);
});

test('canonical diagnostics count case-insensitive rel tokens', () => {
  const html = read('/work/index.html');
  for (const rel of ['"CANONICAL"', '"alternate\tCaNoNiCaL"', 'canonical', '"c&#97;nonical"']) {
    const duplicate = '<link rel=' + rel + ' href="' + origin + '/about/">';
    const copy = html.replace('</head>', duplicate + '</head>');
    assert.notEqual(copy, html, '/work/ canonical mutation must change the fixture');
    assert.throws(() => checkPage('/work/', copy), /\/work\/ expected one canonical link/);
  }
});

test('sitemap diagnostics reject the explicit projects redirect file', () => {
  const path = '/sitemap-0.xml';
  const xml = read(path);
  for (const query of ['', '?ref=legacy']) {
    const redirect = '<url><loc>' + origin + '/projects/index.html' + query + '</loc></url>';
    const copy = xml.replace('</urlset>', redirect + '</urlset>');
    assert.notEqual(copy, xml, path + ' redirect mutation must change the fixture');
    assert.throws(() => checkSitemaps(file => file === path ? copy : read(file)), /\/projects\/index\.html sitemap/);
  }
});

test('robots diagnostics detect mixed-case HTML attribute names', () => {
  const html = read('/work/index.html');
  const meta = '<meta NAME="robots" CONTENT="noindex">';
  checkPage('/work/', html.replace('</head>', '<template>' + meta + '</template></head>'));
  const copy = html.replace('</head>', meta + '</head>');
  assert.notEqual(copy, html, '/work/ robots mutation must change the fixture');
  assert.throws(() => checkPage('/work/', copy), /\/work\/ robots/);
});

test('head diagnostics reject Open Graph metadata inside a template', () => {
  const html = read('/work/index.html');
  const copy = html.replace(/<meta property="og:url"[^>]*>/, '<template>$&</template>');
  assert.notEqual(copy, html, '/work/ template mutation must change the fixture');
  assert.throws(() => checkPage('/work/', copy), /\/work\/ expected one meta.*og:url/);
});

test('redirect diagnostics require active noindex outside a template', () => {
  const path = '/projects/index.html';
  const html = read(path);
  const robots = '<meta name="robots" content="noindex">';
  checkNoindex(path, html.replace(robots, '<meta NAME="robots" CONTENT="noindex">'));
  const copy = html.replace(robots, '<template>$&</template>');
  assert.notEqual(copy, html, path + ' template mutation must change the fixture');
  assert.throws(() => checkNoindex(path, copy), /\/projects\/index\.html noindex/);
});

for (const [label, meta] of [
  ['unquoted attributes', '<meta name=robots content=noindex>'],
  ['a numeric character reference', '<meta name="robots" content="n&#111;index">'],
  ['a semicolonless decimal reference', '<meta name="robots" content="n&#111index">'],
  ['a semicolonless hexadecimal reference', '<meta name="robots" content="n&#x6Findex">'],
]) {
  test('robots diagnostics detect noindex with ' + label, () => {
    const html = read('/work/index.html');
    const copy = html.replace('</head>', meta + '</head>');
    assert.notEqual(copy, html, '/work/ robots mutation must change the fixture');
    assert.throws(() => checkPage('/work/', copy), /\/work\/ robots/);
  });
}

test('robots diagnostics decode character references only once', () => {
  const html = read('/work/index.html');
  const literal = '<meta name="robots" content="n&amp;#111index">';
  const copy = html.replace('</head>', literal + '</head>');
  assert.notEqual(copy, html, '/work/ literal mutation must change the fixture');
  checkPage('/work/', copy);
});
