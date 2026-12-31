import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

import { contrast, tokenScheme } from './css-contrast.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
// Files whose links are checked. Markdown is in on purpose: notes hold hand-written links.
const isScanned = (path) => /\.(astro|css|json|md|mdx|mjs|ts)$/.test(path);

test('portfolio content model exposes the three named projects and clear publishing placeholders', () => {
  assert.equal(existsSync(new URL('../src/data/projects.ts', import.meta.url)), true);
  assert.equal(existsSync(new URL('../CONTENT.md', import.meta.url)), true);

  const projects = read('src/data/projects.ts');
  const handoff = read('CONTENT.md');

  assert.match(projects, /Ship of Theseus Workstation/);
  assert.match(projects, /Synthetic Factory/);
  assert.match(projects, /Grok-1\/SAAQ research/);
  assert.match(handoff, /GitHub/);
  assert.match(handoff, /LinkedIn/);
  assert.match(handoff, /résumé/i);
});

test('every requested primary route is backed by an Astro page', () => {
  for (const route of [
    'src/pages/index.astro',
    'src/pages/work.astro',
    'src/pages/about.astro',
    'src/pages/manifesto.astro',
    'src/pages/notes/index.astro',
    'src/pages/contact.astro',
    'src/pages/resume.astro',
    'src/pages/evidence.astro',
    'src/pages/labs/index.astro',
    'src/pages/labs/nir.astro',
    'src/pages/labs/plasticity.astro',
  ]) {
    assert.equal(existsSync(new URL(`../${route}`, import.meta.url)), true, `${route} is missing`);
  }
});

test('the responsive stylesheet does not force horizontal scrolling on narrow screens', () => {
  const styles = read('src/styles/global.css');
  const packageJson = JSON.parse(read('package.json'));
  const layoutCheck = read('scripts/verify-layout.mjs');

  assert.doesNotMatch(styles, /min-width:320px/);
  assert.match(styles, /@media\s*\(max-width:\s*360px\)/);
  // Long words wrap, and the largest headings are capped by the viewport,
  // not by rem, so 200% text cannot widen the page.
  assert.match(styles, /body \{[^}]*overflow-wrap: break-word;/);
  assert.match(styles, /\.primary-nav \{ flex-wrap: wrap;/);
  assert.match(styles, /font-size: min\(17vw, 5rem\)/);
  // Fraction tracks may shrink below their content (`minmax(0, …fr)`, or a
  // minimum no wider than the grid), so a wide fallback font wraps text
  // instead of widening the page. No grid keeps bare content-sized `fr`
  // tracks. The masthead is a wrapping flex row whose side blocks grow
  // equally from a zero basis, so the navigation stays truly centered
  // whatever the brand and pill widths (devin analysis on #184: paired auto
  // margins and unequal shares cannot center when the sides differ). Every
  // box keeps its default min-content floor (no `min-width: 0`), so when the
  // row runs out of room the blocks wrap onto their own rows instead of
  // squeezing into slivers or spilling into each other — a collision the
  // overflow gate cannot see (devin BUGs on #184). A flex item can never
  // paint past a sibling, only wrap.
  const contentSizedTracks = [...styles.matchAll(/grid-template-columns:\s*([^;]+);/g)]
    .map((match) => match[1].trim())
    .filter((tracks) =>
      /(^|[\s(,])\d*\.?\d+fr/.test(
        tracks.replace(/minmax\(0, \d*\.?\d+fr\)/g, '').replace(/minmax\(min\(100%, \d*\.?\d+rem\), \d*\.?\d+fr\)/g, ''),
      ),
    );
  assert.deepEqual(contentSizedTracks, []);
  assert.match(styles, /\.site-header \{[^}]*display: flex;/);
  assert.match(styles, /\.site-header \{[^}]*flex-wrap: wrap;/);
  // Equal shares from a zero basis: the nav between two equal boxes is
  // centered, whatever the brand and pill widths.
  assert.match(styles, /\.brand \{[^}]*flex: 1 1 0;/);
  assert.match(styles, /\.header-profile \{[^}]*flex: 1 1 0;/);
  // The pill hugs the right edge of its (equal-share) box via an inner span,
  // so the visible pill never stretches while the box does. Only the pill
  // is interactive: the stretched box passes clicks through and the focus
  // ring draws around the pill (kilo + devin BUG on #184). The brand mark
  // works the same way: its equal-share box never navigates home from empty
  // space, and its focus ring hugs the mark.
  assert.match(styles, /\.header-profile > span \{[^}]*border: 1px solid var\(--ink\);/);
  assert.match(styles, /\.header-profile \{[^}]*pointer-events: none;/);
  assert.match(styles, /\.header-profile > span \{[^}]*pointer-events: auto;/);
  assert.match(styles, /\.header-profile:focus-visible > span \{[^}]*outline: 3px solid var\(--accent\);/);
  assert.match(styles, /\.brand \{[^}]*pointer-events: none;/);
  assert.match(styles, /\.brand-mark \{[^}]*pointer-events: auto;/);
  assert.match(styles, /\.brand:focus-visible > \.brand-mark \{[^}]*outline: 3px solid var\(--accent\);/);
  // Sticky is opt-in: the inline script adds `has-row-observer` only where
  // ResizeObserver exists, so browsers without it — and renders without
  // scripts, where the script never runs — keep the static masthead instead
  // of pinning wrapped rows over the viewport (sourcery on #187).
  assert.match(read('src/layouts/BaseLayout.astro'), /classList\.add\('has-row-observer'\)/);
  assert.match(styles, /html\.has-row-observer \.site-header \{[^}]*position: sticky;/);
  // A wrapped masthead scrolls away: the inline script counts rendered
  // header rows and sets data-stacked, which beats the opt-in sticky rule.
  // No px- or em-based media query can detect wrapping.
  assert.match(read('src/layouts/BaseLayout.astro'), /data-stacked/);
  assert.match(read('src/layouts/BaseLayout.astro'), /getBoundingClientRect/);
  assert.match(read('src/layouts/BaseLayout.astro'), /typeof ResizeObserver === 'function'/);
  assert.match(styles, /html\.has-row-observer \.site-header\[data-stacked\] \{[^}]*position: relative;/);
  assert.doesNotMatch(styles, /white-space: nowrap/, 'labels and links wrap when their box is narrow');
  // The live telemetry panel (homepage) shrinks and stacks with text size,
  // and the layout check measures the homepage with it open.
  const telemetryStyles = read('src/styles/telemetry.css');
  assert.match(telemetryStyles, /container: telemetry-block \/ inline-size;/);
  assert.match(telemetryStyles, /@container telemetry-block \(max-width: 15rem\)/);
  assert.match(telemetryStyles, /\.demo-telemetry-features li \{[^}]*grid-template-columns: 1\.4rem minmax\(0, 8\.5rem\) minmax\(2\.5rem, 1fr\) 3rem;/);
  assert.match(layoutCheck, /openTelemetryPanel/);
  // Project cards get fewer, wider columns as text grows instead of cramped ones.
  assert.match(styles, /\.project-grid \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\);/);
  // Every built page is loaded at 320 to 1024 px with 100% and 200% text in CI.
  assert.equal(packageJson.scripts['test:layout'], 'node --experimental-websocket scripts/verify-layout.mjs');
  assert.match(packageJson.scripts.validate, /npm run build && .* && npm run test:layout$/);
  assert.match(layoutCheck, /LAYOUT_WIDTHS = Object\.freeze\(\[320, 360, 375, 768, 1024\]\)/);
  assert.match(layoutCheck, /TEXT_SCALES = Object\.freeze\(\['100%', '200%'\]\)/);
});

test('every count on the site comes from a dated snapshot, never from the copy', () => {
  const counts = read('src/artifacts/counts.ts');
  assert.match(counts, /loadCrates\(\)/);
  assert.match(counts, /loadHfArtifacts\(\)/);
  assert.match(counts, /upstreamPrs\.length/);
  for (const page of ['src/pages/index.astro', 'src/pages/about.astro', 'src/pages/resume.astro', 'src/pages/work.astro']) {
    assert.match(read(page), /loadSiteCounts\(\)/, `${page} reads the shared counts`);
  }
  // No template, component, layout, data file or note types a count in digits.
  const typedCount = /\b\d+ (?:published |merged |public )?(?:Rust crates|Hugging Face datasets|research artifacts|datasets|crates|pull requests)\b/;
  for (const dir of ['src/pages', 'src/components', 'src/layouts', 'src/data', 'src/content']) {
    for (const file of readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true })) {
      if (!/\.(astro|ts|md)$/.test(String(file))) continue;
      assert.doesNotMatch(read(`${dir}/${file}`), typedCount, `${dir}/${file} types a count by hand`);
    }
  }
  // Project briefs take counts through tokens, in words too; unknown tokens stay as written.
  assert.doesNotMatch(
    read('src/data/projects.ts'),
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:public )?(?:datasets|crates|research artifacts)\b/i,
  );
  assert.match(counts, /Object\.hasOwn\(counts, key\)/);
  const home = read('src/pages/index.astro');
  assert.match(home, /<p class="proof-bar" aria-label="Proof points">/);
  assert.match(home, /counts\.cratesAsOf/);
  assert.match(home, /counts\.datasetsAsOf/);
  assert.match(home, /counts\.mergedPrsVerifiedAt/);
  assert.match(home, /href: '\/artifacts\/#upstream'/);
  // The proof bar renders one dated link per count, in the order it is defined.
  assert.match(home, /\{proof\.map\(\(item\) => <a href=\{item\.href\}/);
  // The as-of date is rendered text in the bar, not just a data reference:
  // dropping it would leave undated proof (sourcery on #187).
  assert.match(home, /<span class="proof-dated">as of \{proofAsOf\}<\/span>/);
});

test('the static site does not depend on remotely hosted fonts', () => {
  assert.doesNotMatch(read('src/styles/global.css'), /@import\s+url/);
});

test('the fonts are self-hosted Latin subsets with their licences, preloaded where the headline uses them', () => {
  const styles = read('src/styles/global.css');
  const layout = read('src/layouts/BaseLayout.astro');
  for (const file of ['inter-latin.woff2', 'inter-italic-latin.woff2', 'newsreader-latin.woff2', 'newsreader-italic-latin.woff2', 'jetbrains-mono-latin.woff2', 'LICENSE-Inter.txt', 'LICENSE-Newsreader.txt', 'LICENSE-JetBrainsMono.txt']) {
    assert.equal(existsSync(new URL(`../public/fonts/${file}`, import.meta.url)), true, file);
  }
  assert.match(styles, /@font-face \{\s*font-family: Inter;\s*font-style: normal;\s*font-weight: 400 800;\s*font-display: swap;\s*src: url\('\/fonts\/inter-latin\.woff2'\)/);
  assert.match(styles, /@font-face \{\s*font-family: Inter;\s*font-style: italic;/);
  assert.match(styles, /@font-face \{\s*font-family: Newsreader;\s*font-style: italic;/);
  assert.match(styles, /@font-face \{\s*font-family: Newsreader;\s*font-style: normal;[^}]*src: url\('\/fonts\/newsreader-latin\.woff2'\)/);
  assert.match(styles, /@font-face \{\s*font-family: 'JetBrains Mono';\s*font-style: normal;[^}]*src: url\('\/fonts\/jetbrains-mono-latin\.woff2'\)/);
  assert.match(styles, /--mono: 'JetBrains Mono'/);
  assert.match(styles, /--serif: Newsreader, 'Iowan Old Style'/);
  assert.match(layout, /<link rel="preload" href="\/fonts\/inter-latin\.woff2" as="font" type="font\/woff2" crossorigin \/>/);
  // Every page's headlines are the serif now (#181), so the upright face
  // preloads on every page, not only on the one that once asked for it.
  // The preload is a bare top-level link: wrapping it in a conditional
  // would still match a substring test while shipping pages without the
  // font (sourcery on #187).
  assert.match(layout, /^ {4}<link rel="preload" href="\/fonts\/newsreader-latin\.woff2" as="font" type="font\/woff2" crossorigin \/>$/m);
  assert.doesNotMatch(layout, /theme === 'signal' \? <link rel="preload"/, 'the upright serif preload is not gated on the homepage theme');
  assert.match(layout, /preloadSerif \? <link rel="preload" href="\/fonts\/newsreader-italic-latin\.woff2"/);
  assert.match(read('src/pages/index.astro'), /<BaseLayout preloadSerif /);
  assert.match(read('src/pages/work.astro'), /<BaseLayout preloadSerif /);
  for (const file of readdirSync(new URL('../src', import.meta.url), { recursive: true })) {
    if (!/\.(astro|css|ts|mjs)$/.test(String(file))) continue;
    assert.doesNotMatch(read(`src/${file}`), /fonts\.googleapis\.com|fonts\.gstatic\.com/, `${file} references a remote font host`);
  }
});

test('the hero controls stay open through a WASM restart and never focus a hidden toggle', () => {
  // An encoder switch restarts the session through the transient
  // `initializing` mode; tearing the row down mid-restart strands keyboard
  // focus (devin + greptile + sourcery on #187).
  const controls = read('src/runtime/hero-controls.ts');
  assert.match(controls, /\['live', 'awaiting-play', 'initializing'\]/);
  assert.match(controls, /if \(!toggle\.hidden\) toggle\.focus/);
});

test('small labels stay at or above 0.72rem, apart from the phone navigation', () => {
  for (const file of readdirSync(new URL('../src/styles', import.meta.url))) {
    const styles = read(`src/styles/${file}`);
    const small = [...styles.matchAll(/font-size: (0\.\d+)rem/g)]
      .filter((match) => Number(match[1]) < 0.72)
      .map((match) => match[0]);
    assert.deepEqual(small, file === 'global.css' ? ['font-size: 0.68rem'] : [], `${file}: ${small.join(', ')}`);
  }
  assert.match(read('src/styles/global.css'), /\.primary-nav a, \.header-profile \{ font-size: 0\.68rem; \}/);
  // Cards and chips read the cool tokens; no warm literal colours remain.
  assert.doesNotMatch(read('src/styles/global.css'), /#4f504a|241 240 233|229 227 217/);
  assert.match(read('src/styles/global.css'), /\.project-card \{[^}]*background: var\(--surface\);/);
});

test('inner pages with a compact intro use a smaller heading so content starts on the first screen', () => {
  const styles = read('src/styles/global.css');
  assert.match(styles, /\.page-intro\.compact h1 \{ font-size: clamp\(2\.6rem, 4\.6vw, 4\.6rem\);/);
  assert.match(styles, /\.page-intro\.compact h1 \{ font-size: min\(11vw, 3rem\); \}/);
  for (const page of ['labs/index', 'artifacts', 'evidence', 'protocol', 'notes/index', 'contact', 'labs/nir', 'labs/plasticity']) {
    assert.match(read(`src/pages/${page}.astro`), /class="page-intro compact"/, page);
  }
});

test('the site has a dark scheme through the tokens, and the hero drawing carries both edge sets', () => {
  const styles = read('src/styles/global.css');
  const hero = read('src/styles/hero.css');
  const island = read('src/components/NeuromorphicDemo.astro');
  const dark = styles.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\}/);
  assert.ok(dark, 'dark token block');
  for (const token of ['--ink', '--paper', '--surface', '--paper-deep', '--muted', '--line', '--line-strong', '--accent', '--accent-soft', '--secondary', '--spike', '--code-bg']) {
    assert.match(dark[1], new RegExp(`${token}:\\s*[^;]+;`), token);
  }
  assert.match(dark[1], /color-scheme: dark;/);
  assert.match(styles, /^code \{[^}]*background: var\(--code-bg\);/m);
  assert.match(read('src/layouts/BaseLayout.astro'), /name="theme-color" content="#f5f1ea" media="\(prefers-color-scheme: light\)"/);
  assert.match(read('src/layouts/BaseLayout.astro'), /name="theme-color" content="#0d0d0f" media="\(prefers-color-scheme: dark\)"/);
  assert.match(island, /staticMeshGeometry\(topology, SITE_TOPOLOGY_PALETTE_DARK\)/);
  assert.match(island, /class="hero-mesh-edges hero-mesh-edges-light"/);
  assert.match(island, /class="hero-mesh-edges hero-mesh-edges-dark"/);
  assert.match(hero, /\.hero-mesh-edges-dark \{ display: none; \}/);
  assert.match(hero, /@media \(prefers-color-scheme: dark\) \{\s*\.hero-mesh-edges-light \{ display: none; \}\s*\.hero-mesh-edges-dark \{ display: inline; \}/);
  assert.match(hero, /\.hero-mesh-nodes \{ fill: none; stroke: var\(--muted\);/);
  // Every lab canvas reads its colours from the tokens, so it follows the scheme.
  for (const file of ['src/runtime/telemetry-view.ts', 'src/runtime/enhance-plasticity.ts', 'src/runtime/topology-renderer.ts']) {
    assert.match(read(file), /getPropertyValue\(name\)/, file);
  }
});

test('the labs index previews each lab from its committed data, without JavaScript', () => {
  const page = read('src/pages/labs/index.astro');
  const data = read('src/data/labs.ts');
  assert.match(data, /preview: 'nir-diagram'/);
  assert.match(data, /preview: 'plasticity-network'/);
  assert.match(page, /NirDiagramPreview/);
  assert.match(page, /PlasticityNetworkPreview/);
  assert.doesNotMatch(page, /<script/);
  assert.match(read('src/components/NirDiagramPreview.astro'), /layoutNirDiagram\(projection\)/);
  assert.match(read('src/components/PlasticityNetworkPreview.astro'), /final_weight_bits/);
  assert.doesNotMatch(read('src/components/NirDiagramPreview.astro') + read('src/components/PlasticityNetworkPreview.astro'), /<script/);
});

test('publishing handoff values become live only when configured', () => {
  const contact = read('src/pages/contact.astro');
  const resume = read('src/pages/resume.astro');
  const site = read('src/data/site.ts');

  assert.match(contact, /site\.email/);
  assert.match(contact, /mailto:\$\{site\.email\}/);
  assert.match(resume, /site\.resumePath/);
  assert.match(resume, /href=\{site\.resumePath\}/);
  assert.match(site, /site\.resumePath \? \[\{ href: site\.resumePath, label: 'Résumé' \}\] : \[\]/);
});

test('the work page expands existing project data without unsupported outcomes or links', () => {
  const work = read('src/pages/work.astro');
  const projects = read('src/data/projects.ts');

  assert.match(work, /projects\.map/);
  assert.match(work, /Questions in view/);
  assert.match(work, /Working areas/);
  assert.match(work, /Evidence/);
  assert.match(work, /Next milestone/);
  assert.match(work, /Why it matters/);
  assert.match(projects, /questions: string\[\]/);
  assert.match(projects, /evidence\?: string/);
  assert.match(projects, /whyItMatters\?: string/);
  assert.match(work, /Each brief leads with its public evidence/);
  assert.doesNotMatch(projects, /https?:\/\/(?!github\.com\/(?:rmems|Limen-Neural)\/|huggingface\.co\/collections\/rmems\/)/);
  assert.match(work, /<p>\{fillCounts\(project\.evidence, counts\)\}<\/p>/);
  assert.match(work, /<p>\{fillCounts\(project\.next, counts\)\}<\/p>/);
  assert.match(read('src/components/ProjectCard.astro'), /fillCounts\(project\.evidence, counts\)/);

  // Evidence order: strongest public artifacts first, workstation then Grok-1 last.
  const order = [
    "'engram-parser'",
    "'Neuromorphic crate stack'",
    "'Synthetic Factory'",
    "'agoge-forger'",
    "'nir-rs'",
    "'medsynth'",
    "'euthymia'",
    "'AI-ML-SWE synthetic tutor'",
    "'Ship of Theseus Workstation'",
    "'Grok-1/SAAQ research'",
  ];
  let last = -1;
  for (const name of order) {
    const at = projects.indexOf(name);
    assert.ok(at > last, `${name} is in evidence order`);
    last = at;
  }

  // Every brief carries an evidence line, a next milestone and a why-it-matters line.
  // Headings carry the labels, so the strings themselves carry no "Evidence:" prefix.
  assert.doesNotMatch(projects, /(evidence|next|whyItMatters):\s*'(Evidence|Next milestone|Why it matters):/);
  const starts = order.map((name) => projects.indexOf(name));
  for (let i = 0; i < order.length; i++) {
    const block = projects.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : undefined);
    assert.match(block, /evidence:/, `${order[i]} has an evidence line`);
    assert.match(block, /next:/, `${order[i]} has a next milestone`);
    assert.match(block, /whyItMatters:/, `${order[i]} has a why-it-matters line`);
  }

  // Evidence numbers come from dated-snapshot tokens, never typed digits.
  // (The "Grok-1" name carries a digit; strip it before checking for counts.)
  for (const match of projects.matchAll(/evidence:\s*'([^']+)'/g)) {
    const line = match[1].replace(/Grok-1/g, 'Grok-one');
    assert.match(line, /\{\{\w+\}\}/, `evidence line is token-backed: ${line.slice(0, 60)}`);
    assert.doesNotMatch(line, /\b\d+\b/, `evidence line types no number by hand: ${line.slice(0, 60)}`);
  }
});

test('the agoge canary visual reads structured data that matches the brief copy', () => {
  // The numbers live in one structured export, not parsed out of prose, so a
  // copy edit cannot silently empty the visual (sourcery on #187); the test
  // below keeps the sentence and the data in agreement instead.
  const projects = read('src/data/projects.ts');
  const canary = /export const agogeCanary = \{ score: (\d+), total: (\d+), improved: (\d+), regressed: (\d+), tied: (\d+) \}(?: as const)?;/.exec(projects);
  assert.ok(canary, 'structured agoge canary');
  const [, score, total, improved, regressed, tied] = canary;
  assert.ok(
    projects.includes(`same ${score}/${total} on hidden cases (${improved} improved, ${regressed} regressed, ${tied} tied)`),
    'brief copy carries the canary numbers',
  );
  const visual = read('src/components/home/AgogeVisual.astro');
  assert.match(visual, /import \{ agogeCanary \} from '\.\.\/\.\.\/data\/projects'/);
  assert.doesNotMatch(visual, /\.match\(/, 'no regex parsing of copy');
  assert.match(read('src/pages/index.astro'), /<AgogeVisual \/>/);
});

test('the Grok-1/SAAQ brief is a long-term programme with public links and no claimed result', () => {
  const projects = read('src/data/projects.ts');
  const brief = projects.slice(projects.indexOf("'Grok-1/SAAQ research'"));
  assert.match(brief, /'Active research, long-term'/);
  assert.match(brief, /there is no validated result yet/);
  assert.match(brief, /The formulation is still being searched for\./);
  for (const repo of ['corinth-canal', 'xai-dissect', 'magere-brug', 'peira']) {
    assert.match(brief, new RegExp(`href: 'https://github\\.com/rmems/${repo}'`), repo);
  }
  assert.match(brief, /href: 'https:\/\/huggingface\.co\/collections\/rmems\/grok-1-dissection-and-ternary-packing-/);
  assert.match(brief, /featured: false/);
  // The Synthetic Factory evidence line names its share of the hero's dataset count, so the two read as one number set.
  assert.match(projects, /\{\{factoryDatasets\}\} datasets across \{\{factoryCollections\}\} Synthetic Factory collections, of \{\{datasets\}\} public datasets/);
});

test('public identity links use the verified profile destinations', () => {
  const identity = read('src/data/site.ts');

  assert.match(identity, /fullName: 'Raul Cardenas Montoya'/);
  assert.match(identity, /github: 'https:\/\/github\.com\/rmems'/);
  assert.match(identity, /linkedin: 'https:\/\/www\.linkedin\.com\/in\/raul-cardenas-montoya'/);
  assert.match(identity, /huggingface: 'https:\/\/huggingface\.co\/rmems'/);
  assert.match(identity, /instagram: 'https:\/\/www\.instagram\.com\/KeepOnSpiking'/);
  assert.match(identity, /threads: 'https:\/\/www\.threads\.com\/@KeepOnSpiking'/);
});

test('every profile link carries rel="me" and the 404 stays out of search results', () => {
  const layout = read('src/layouts/BaseLayout.astro');
  const contact = read('src/pages/contact.astro');
  const home = read('src/pages/index.astro');

  // The footer is the only place that builds profile links from `footerLinks`; it sets rel="me" inline.
  assert.match(layout, /rel=\{link\.external \? 'me noopener noreferrer' : undefined\}/);
  assert.match(read('src/data/site.ts'), /label: 'Limen Neural', href: site\.social\.limenneural, external: true/);
  assert.match(contact, /const profileRel = 'me noopener noreferrer'/);
  assert.match(contact, /profiles\.map\(\(profile\) => <a href=\{profile\.href\} target="_blank" rel=\{profile\.rel\}>/);
  assert.match(contact, /label: 'Limen Neural', href: site\.social\.limenneural, detail: '@Limen-Neural', rel: profileRel/);
  // The homepage's profile links are the dated-proof links (crates.io,
  // Hugging Face): they open in a new tab and carry rel="me" like the footer's,
  // so identity verification works from the first screen too.
  assert.match(home, /href: site\.social\.cratesio, external: true/);
  assert.match(home, /href: site\.social\.huggingface, external: true/);
  assert.match(home, /target=\{item\.external \? '_blank' : undefined\} rel=\{item\.external \? 'me noreferrer' : undefined\}/);

  // The 404 page is the one route a crawler must not rank, and no other page sets noindex.
  assert.match(read('src/pages/404.astro'), /<BaseLayout title="Page not found"[^>]*noindex>/);
  assert.match(layout, /\{noindex \? <meta name="robots" content="noindex" \/> : null\}/);
  assert.match(layout, /const \{[^}]*\bnoindex = false(?=\s*[,}])[^}]*\} = Astro\.props;/, 'noindex must default to false');
  for (const page of ['src/pages/index.astro', 'src/pages/about.astro', 'src/pages/contact.astro', 'src/pages/work.astro']) {
    assert.doesNotMatch(read(page), /\bnoindex\b/, `${page} must stay indexable`);
  }
});

test('the head metadata names one title, one description and one site name', () => {
  const layout = read('src/layouts/BaseLayout.astro');

  assert.match(layout, /<meta property="og:site_name" content=\{site\.fullName\} \/>/);
  // Social card alt text should follow the same student identity as the page title.
  assert.doesNotMatch(layout, /AI\/ML systems engineer/);
  assert.match(layout, /const socialImageAlt = `\$\{site\.fullName\} — \$\{site\.title\}, raulcardenasmontoya\.me`;/);
  assert.equal([...layout.matchAll(/content=\{socialImageAlt\}/g)].length, 2, 'og:image:alt and twitter:image:alt');
});

test('every profile URL in the source is a canonical site.social destination (#61)', () => {
  const identity = read('src/data/site.ts');
  const bare = (url) => url.replace(/^https?:\/\/(?:www\.)?/, '');
  const allowed = new Set([...identity.matchAll(/https:\/\/[^'"\s]+/g)].map(([url]) => bare(url)));
  // A profile destination written anywhere, with or without its scheme and `www`. The lookbehind stops the
  // match starting mid-hostname: `https://www.linux.com/news/` must not read as `x.com/news/`.
  const profileUrl = /(?<![\w.-])(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|instagram\.com|threads\.com|x\.com|twitter\.com|facebook\.com)\/[^\s'"`<>)]*/g;

  // The superseded LinkedIn slugs (still on other profiles) and the old Instagram handle never come back.
  assert.doesNotMatch(identity, /-8aa09839a|raccooncity_resident|facebook/i);

  // Sample strings pin both review findings: a lookalike host is not a profile link, and markdown is scanned
  // so a slug pasted into a note cannot ship.
  const matched = (text) => [...text.matchAll(profileUrl)].map(([url]) => url);
  assert.deepEqual(matched('See https://www.linux.com/news/ and https://notx.com/a for details.'), []);
  assert.deepEqual(matched('[LinkedIn](https://www.linkedin.com/in/raul-cardenas-montoya)'), ['https://www.linkedin.com/in/raul-cardenas-montoya']);
  assert.equal(isScanned('src/content/notes/first-field-note.md'), true);

  for (const file of readdirSync(new URL('../src', import.meta.url), { recursive: true })) {
    const path = `src/${file}`;
    if (!isScanned(path)) continue;
    for (const [url] of read(path).matchAll(profileUrl)) {
      assert.ok(allowed.has(bare(url)), `${path} links ${url}, which is not in site.social`);
    }
  }

  // #56 and #60 take the LinkedIn slug and the Instagram handle from the handoff, so derive them from site.ts.
  const handoff = read('CONTENT.md');
  const linkedin = [...allowed].find((url) => url.startsWith('linkedin.com/in/'));
  // The complete backticked URL, not a prefix: a stale slug starts with the canonical one, so `includes()` alone
  // would still pass if the canonical entry were removed from CONTENT.md.
  assert.ok(handoff.includes(`\`https://www.${linkedin}\``), 'CONTENT.md names the canonical LinkedIn URL in backticks');
  assert.match(handoff, /Instagram, X and Threads all use `KeepOnSpiking`/);
});

test('identity carries the student title, every profile link, and Person JSON-LD', () => {
  const identity = read('src/data/site.ts');
  const layout = read('src/layouts/BaseLayout.astro');

  assert.match(identity, /title: 'AI Engineering student'/);
  assert.match(layout, /affiliation: .*Western Governors University/);
  assert.doesNotMatch(layout, /jobTitle:/);
  const home = read('src/pages/index.astro');
  assert.match(home, /\{site\.title\} · Model training and experimentation/);
  assert.match(home, /B\.S\. at WGU · Expected September 2027/);
  assert.match(home, /home-why-portrait.*raul-cardenas-montoya-work-512\.jpg/);
  assert.doesNotMatch(home + identity + read('src/pages/contact.astro'), /careerRoles|internships|open to relocating|available for work/i);
  assert.match(identity, /x: 'https:\/\/x\.com\/KeepOnSpiking'/);
  assert.match(identity, /cratesio: 'https:\/\/crates\.io\/users\/rmems'/);
  assert.doesNotMatch(identity, /cursor:/);
  // Limen Neural is a profile destination like the rest: in `social`, in `sameAs`, and rel="me" on the site.
  assert.match(identity, /limenneural: 'https:\/\/github\.com\/Limen-Neural'/);
  assert.match(layout, /sameAs: Object\.values\(site\.social\)/);
  assert.match(layout, /'@type': 'Person'/);
  assert.match(layout, /application\/ld\+json/);
  assert.match(layout, /`\$\{site\.fullName\} — \$\{site\.title\}`/);
});

test('site.ts has no null placeholders and the résumé PDF ships', () => {
  const site = read('src/data/site.ts');
  assert.deepEqual([...site.matchAll(/^\s*(\w+):\s*null,/gm)].map((m) => m[1]), []);
  assert.match(site, /email: '[^'@\s]+@[^'@\s]+\.[a-z]+'/);
  assert.match(site, /resumePath: '\/resume\.pdf'/);
  assert.equal(existsSync(new URL('../public/resume.pdf', import.meta.url)), true);
});

test('the homepage, About, Contact and Work share the same responsive portrait', () => {
  const small = '/assets/raul-cardenas-montoya-work-256.jpg';
  const large = '/assets/raul-cardenas-montoya-work-512.jpg';
  for (const file of [small, large]) {
    assert.ok(existsSync(new URL('../public' + file, import.meta.url)), file);
  }
  for (const route of ['index', 'about', 'contact', 'work']) {
    const page = read('src/pages/' + route + '.astro');
    assert.ok(page.includes('src="' + large + '"'), route);
    assert.ok(page.includes('srcset="' + small + ' 256w, ' + large + ' 512w"'), route);
    assert.doesNotMatch(page, /raul-cardenas-montoya-(256|512)\.(webp|jpg)/);
  }
  // The width/height attributes would override aspect-ratio without this.
  assert.match(read('src/styles/about.css'), /\.about-profile img \{[^}]*height: auto;/);
  assert.match(read('src/pages/about.astro'), /alt="Raul Cardenas Montoya"/);
});

test('notes publish only non-draft Markdown entries and format date-only values in UTC', () => {
  const config = read('src/content.config.ts');
  const index = read('src/pages/notes/index.astro');
  const detail = read('src/pages/notes/[...slug].astro');

  assert.match(config, /pattern: '\*\*\/\*\.md'/);
  assert.doesNotMatch(config, /mdx/);
  assert.match(index, /getCollection\('notes', \(\{ data \}\) => !data\.draft\)/);
  assert.match(detail, /getCollection\('notes', \(\{ data \}\) => !data\.draft\)/);
  assert.match(index, /timeZone: 'UTC'/);
  assert.match(detail, /timeZone: 'UTC'/);
});

test('editable project cards receive their ordinal from the rendered collection order', () => {
  // The work page numbers every brief with the map index of the list it
  // renders — never with a slug lookup.
  const work = read('src/pages/work.astro');
  assert.match(work, /projects\.map\(\(project, index\) => \(/);
  assert.match(work, /String\(index \+ 1\)\.padStart\(2, '0'\)/);
  assert.ok(work.indexOf('projects.map((project, index) => (') < work.indexOf("String(index + 1).padStart(2, '0')"), 'the ordinal is the index of the rendered list');
  // The case-study articles are numbered by the same map index: the ordinal
  // inside the second `projects.map` (the `<article>` list) must come from
  // that map's index, not from a slug lookup — pinning only the index list
  // above would still pass if the articles regressed (sourcery on #184).
  const indexListMap = work.indexOf('projects.map((project, index) => (');
  const articleMap = work.indexOf('projects.map((project, index) => (', indexListMap + 1);
  const articleTag = work.indexOf('<article class="case-study"', articleMap);
  const articleOrdinal = work.indexOf("String(index + 1).padStart(2, '0')", articleTag);
  assert.ok(indexListMap !== -1 && articleMap > indexListMap, 'the work page renders an index list and an article list');
  assert.ok(articleTag > articleMap && articleOrdinal > articleTag, 'the case-study ordinal comes from the article list map index');
  assert.doesNotMatch(work, /\.indexOf\(project\.slug\)/);
  // The homepage renders the featured subset in collection order and marks the
  // first card from that same map index.
  const home = read('src/pages/index.astro');
  assert.match(home, /featured\.map\(\(project, index\) => \(/);
  assert.match(home, /<HomeProjectCard project=\{project\} featured=\{index === 0\}/);
  assert.doesNotMatch(home, /\.indexOf\(project\.slug\)/);
  // The editable card still takes the ordinal as a prop.
  assert.match(read('src/components/ProjectCard.astro'), /project, index/);
  assert.doesNotMatch(read('src/components/ProjectCard.astro'), /\.indexOf\(project\.slug\)/);
});

test('project cards expose configured external project links', () => {
  const card = read('src/components/ProjectCard.astro');
  const projects = read('src/data/projects.ts');
  const styles = read('src/styles/global.css');

  assert.match(projects, /links: \{ label: string; href: string \}\[\]/);
  assert.match(card, /project\.links\.map/);
  assert.match(card, /href=\{link\.href\}/);
  assert.match(card, /\{link\.label\}/);
  assert.match(styles, /\.project-external-link/);
});

test('supported Node versions match the locked build tooling', () => {
  const packageJson = JSON.parse(read('package.json'));
  const readme = read('README.md');

  assert.equal(packageJson.engines.node, '>=22.23.4');
  assert.match(readme, /Node 22\.23\.4 or newer/);
});

test('visual foundations use accessible tokens and honor reduced motion', () => {
  const styles = read('src/styles/global.css');

  // The journal palette (#181): warm paper, ink text, a text-safe rust accent.
  assert.match(styles, /--muted:\s*#5f574e/);
  assert.match(styles, /--accent:\s*#a8360c/);
  // Both schemes keep the text tokens readable: muted and accent at 4.5:1 or
  // better against the paper they are set on.
  const light = styles.match(/^:root \{([\s\S]*?)\}/m);
  const dark = styles.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\}/);
  assert.ok(light && dark, 'both token blocks');
  for (const [name, tokens] of [['light', tokenScheme(light[1])], ['dark', tokenScheme(dark[1])]]) {
    assert.ok(contrast(tokens.muted, tokens.paper) >= 4.5, `${name} muted on paper (${contrast(tokens.muted, tokens.paper).toFixed(2)}:1)`);
    assert.ok(contrast(tokens.accent, tokens.paper) >= 4.5, `${name} accent on paper (${contrast(tokens.accent, tokens.paper).toFixed(2)}:1)`);
  }
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
  assert.match(styles, /animation:\s*none/);
  assert.match(styles, /button:focus-visible/);
  assert.match(styles, /:focus-visible/);
});

test('the homepage ships a static neuromorphic diagram that remains usable without JavaScript', () => {
  const page = read('src/pages/index.astro');
  const island = read('src/components/NeuromorphicDemo.astro');
  const enhance = read('src/runtime/enhance-demo.ts');

  assert.match(page, /NeuromorphicDemo/);
  assert.doesNotMatch(page, /NativeEvidence/);
  assert.doesNotMatch(page, /loadPublishedNativeEvidence/);
  assert.doesNotMatch(read('docs/architecture/native-evidence.md'), /accepted for V1/);
  assert.match(read('docs/architecture/native-evidence.md'), /V2 isolated recorded-evidence surface outside the V1 critical path/);
  assert.match(read('src/data/site.ts'), /href: '\/evidence\/'/);
  assert.match(island, /data-neuromorphic-demo/);
  assert.match(island, /aria-labelledby="demo-title"/);
  assert.match(island, /<noscript>/);
  assert.match(island, /Play animation/);
  assert.match(island, /aria-live="polite"/);
  assert.match(island, /role="status"/);
  // The static first paint is a drawing of the exact live topology (#13).
  assert.match(island, /Static drawing of the live network/);
  assert.match(island, /origin="static-diagram"/);
  assert.match(island, /runtimeBound/);
  assert.doesNotMatch(island, /origin="live-wasm"/);
  assert.doesNotMatch(island, /LIVE · Rust\/WASM/);
  assert.match(read('src/components/ExecutionOrigin.astro'), /executionOriginLabel/);
  assert.match(read('src/native-evidence/types.ts'), /LIVE · Rust\/WASM/);
  assert.match(island, /href="\/evidence\/"/);
  assert.match(island, /data-demo-play hidden/);
  assert.match(enhance, /IntersectionObserver/);
  assert.match(enhance, /data-demo-origin/);
  assert.match(enhance, /astro:before-swap/);
  assert.match(enhance, /visibilitychange/);
  assert.match(enhance, /setInViewport\(visible\)\.then\(paint\)/);
  assert.match(enhance, /setDocumentHidden\(document\.hidden\)\.then\(paint\)/);
  assert.match(enhance, /onSnapshotChange\(paint\)/);
  assert.match(enhance, /pageshow/);
  assert.match(enhance, /event.persisted/);
  assert.match(enhance, /removeEventListener\('change', onMotionChange\)/);
  assert.match(enhance, /const pending = boundRuntime.play\(\)/);
  assert.match(read('src/runtime/demo-runtime.ts'), /onWorkerFailure:/);
  assert.match(read('src/runtime/demo-runtime.ts'), /onRendererError:/);
  assert.match(read('src/runtime/demo-runtime.ts'), /signal: AbortSignal/);
  assert.match(enhance, /removeEventListener\('webglcontextlost', onContextLost, contextLostCapture\)/);
  assert.match(enhance, /addEventListener\('webglcontextlost', onContextLost, contextLostCapture\)/);
  assert.doesNotMatch(island, /client:only/);
});

test('the homepage hero hosts the live demo static-first and traces it to its crates', () => {
  const page = read('src/pages/index.astro');
  const island = read('src/components/NeuromorphicDemo.astro');
  const styles = read('src/styles/hero.css');

  // The hero copy stays in the page and is the first thing in the island.
  assert.match(page, /<NeuromorphicDemo compact journal>\s*<div class="hero-heading" slot="heading">/);
  assert.match(page, /<h1 id="hero-title">An experimental AI research engineer interested in the emergence, adaptation, behavior and reliability of <em>artificial intelligence\.<\/em><\/h1>/);
  const mission = page.match(/<section class="hero-mission"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(mission, 'the homepage includes the personal research mission');
  assert.deepEqual([...mission.matchAll(/<p>(.*?)<\/p>/g)].map(match => match[1]), [
    'I want to build artificial intelligence that helps people understand themselves, while investigating how intelligence itself emerges, adapts and develops capabilities beyond our expectations.',
    'I am driven by curiosity about the unexpected, the possibility of discovery and the belief that understanding intelligence more deeply can improve human lives.',
  ]);
  // The two actions: the résumé (the primary) and the contact route that
  // carries the address, each with its own class.
  assert.match(page, /<div class="hero-actions"><a class="hero-cta hero-cta--primary" href=\{site\.resumePath\}/);
  assert.match(page, /<a class="hero-cta hero-cta--secondary" href="\/contact\/"/);
  assert.ok(page.indexOf('hero-cta--primary') < page.indexOf('hero-cta--secondary'), 'résumé first, contact second');
  // The section is labelled by the page's headline: the island takes the id
  // through a prop that defaults to `hero-title`, and the homepage passes no
  // override, so it always points at the h1 asserted above.
  assert.match(island, /labelledBy = 'hero-title'/);
  assert.match(island, /<section class="hero hero-live" aria-labelledby=\{labelledBy\}>/);
  assert.doesNotMatch(page, /labelledBy/, 'the homepage uses the default headline id');
  assert.ok(island.indexOf('<slot />') < island.indexOf('<figure class="hero-mesh"'), 'copy precedes the mesh');

  // Static first: the build draws the audited topology into a reserved box,
  // and the WebGL surface stacks over the same box.
  assert.match(island, /staticMeshGeometry\(topology\)/);
  assert.match(island, /const topology = auditedBrowserTopology\(\);/);
  assert.match(styles, /\.hero-mesh-stage \{[^}]*aspect-ratio: 1 \/ 1;/);
  assert.match(styles, /\.hero-mesh \.demo-surface\[hidden\] \{\s*display: block;\s*visibility: hidden;/);
  assert.match(styles, /\.hero-mesh \.demo-surface:not\(\[hidden\]\) \+ \.hero-mesh-static \{ visibility: hidden; \}/);
});

test('the homepage hero mesh has room to display pulses', () => {
  const styles = read('src/styles/hero.css');
  // RM-2354: the mesh column is at least 480 px wide at 1440 px, so the
  // 1/4-speed pulses have room to read. Dimensions below come from the
  // stylesheet tokens, each parsed where it lives, so the two computations
  // cannot drift apart when the stylesheet changes (mlai on #187). The 16px
  // root is the browser default the layout check runs at, not a token.
  const shellMax = Number(read('src/styles/global.css').match(/--max: (\d+)px/)[1]);
  const gutterCapRem = Number(read('src/styles/global.css').match(/--gutter: clamp\([\d.]+rem, [\d.]+vw, ([\d.]+)rem\)/)[1]);
  const ROOT_PX = 16;
  const GUTTER_PX = 2 * gutterCapRem * ROOT_PX;
  const heroRule = styles.match(/\.hero\.hero-live \{([^}]*)\}/);
  assert.ok(heroRule, 'the hero-live grid rule');
  const heroTracks = /grid-template-columns: ([^;]+);/.exec(heroRule[1]);
  assert.ok(heroTracks, 'the hero-live grid columns');
  const heroFr = [...heroTracks[1].matchAll(/minmax\(0, ([\d.]+)fr\)/g)].map((match) => Number(match[1]));
  assert.ok(heroFr.length === 2 && heroFr.every((fr) => fr > 0), 'two minmax(0, …fr) tracks');
  const heroGap = /column-gap: clamp\(([\d.]+)rem, ([\d.]+)vw, ([\d.]+)rem\)/.exec(heroRule[1]);
  assert.ok(heroGap, 'the hero-live column gap clamp');
  const [, gapMin, gapVw, gapMax] = heroGap.map(Number);
  const VIEWPORT_PX = 1440;
  const gapPx = Math.min(Math.max(gapMin * ROOT_PX, (VIEWPORT_PX * gapVw) / 100), gapMax * ROOT_PX);
  const meshColumnPx = (shellMax - GUTTER_PX - gapPx) * (heroFr[1] / (heroFr[0] + heroFr[1]));
  assert.ok(meshColumnPx >= 480, `the mesh column is ≥ 480 px at 1440 px (it is ${meshColumnPx.toFixed(1)} px)`);

  // The journal homepage re-grids the hero, so the same bar is measured
  // against the journal tracks (devin analysis on #187): the second track
  // hosts the stage, and the drawing itself is inset within the stage.
  const journalStyles = read('src/styles/hero-journal.css');
  const journalGrid = journalStyles.match(/\.live-hero--journal \.hero\.hero-live \{[^}]*grid-template-columns: ([^;]+);/);
  assert.ok(journalGrid, 'the journal hero grid columns');
  assert.match(journalStyles, /\.live-hero--journal \.hero\.hero-live \{[^}]*column-gap: 0;/);
  const journalInsetRule = journalStyles.match(/\.live-hero--journal \.hero-mesh-static,[\s\S]*?\.live-hero--journal \.hero-callouts \{([^}]*)\}/);
  assert.ok(journalInsetRule, 'the journal drawing inset rule');
  for (const declaration of ['top: 4%', 'left: 6%', 'width: 88%', 'height: 92%']) {
    assert.ok(journalInsetRule[1].includes(declaration), `inset keeps ${declaration} (order-independent)`);
  }
  const journalFr = [...journalGrid[1].matchAll(/minmax\(0, ([\d.]+)fr\)/g)].map((match) => Number(match[1]));
  assert.ok(journalFr.length === 2 && journalFr.every((fr) => fr > 0), 'two journal minmax(0, …fr) tracks');
  const insetLeft = Number(/left: ([\d.]+)%/.exec(journalInsetRule[1])[1]) / 100;
  const insetWidth = Number(/width: ([\d.]+)%/.exec(journalInsetRule[1])[1]) / 100;
  assert.equal(insetWidth, 1 - 2 * insetLeft, 'the inset is symmetric');
  const journalMeshPx = (shellMax - GUTTER_PX) * (journalFr[1] / (journalFr[0] + journalFr[1])) * insetWidth;
  assert.ok(journalMeshPx >= 480, `the journal drawing is ≥ 480 px at 1440 px (it is ${journalMeshPx.toFixed(1)} px)`);
});

test('the homepage hero labels its simulation and links its provenance', () => {
  const island = read('src/components/NeuromorphicDemo.astro');
  const styles = read('src/styles/hero.css');
  const telemetry = read('src/components/DemoTelemetry.astro');
  // Provenance: runtime-bound origin label, static crate links, evidence kept apart.
  assert.match(island, /simulating in this browser/);
  // The caption states the replay rate from the renderer's own constants, and
  // uses neutral wording whenever motion is off (including pauses).
  assert.match(island, /const simulationHz = 1000 \/ DEMO_TICK_MS;/);
  assert.match(island, /const pulseSpeedLabel = `1\/\$\{Math\.round\(1 \/ PULSE_DISPLAY_SPEED\)\}`;/);
  // Both spec lines state the rate: the homepage's compact one, and the full
  // one the labs island shows. The full branches are pinned inside their own
  // `data-when` spans (devin analysis on #184): asserting the bare text would
  // still pass if the message moved to the wrong state.
  assert.match(island, /<span data-when="live">\{compact \? `\$\{nodeCount\} neurons · \$\{edgeCount\} synapses · Rust → WASM · live at \$\{simulationHz\} Hz` : null\}/);
  assert.match(island, /<span data-when="live-still">\{compact \? `\$\{nodeCount\} neurons · \$\{edgeCount\} synapses · Rust → WASM · live at \$\{simulationHz\} Hz · view held still` : null\}/);
  assert.match(island, /<span data-when="live">\{compact \? `\$\{nodeCount\} neurons · \$\{edgeCount\} synapses · Rust → WASM · live at \$\{simulationHz\} Hz` : null\}\{compact \? null : <>\{nodeCount\} neurons · \{edgeCount\} synapses · simulating in this browser at \{simulationHz\} Hz · pulses shown at \{pulseSpeedLabel\} speed<\/>\}<\/span>/);
  // Reduced motion holds the camera still after Play; pulses still travel,
  // except in the lightest quality mode, which hides them.
  assert.match(island, /<span data-when="live-still">\{compact \? `\$\{nodeCount\} neurons · \$\{edgeCount\} synapses · Rust → WASM · live at \$\{simulationHz\} Hz · view held still` : null\}\{compact \? null : <>\{nodeCount\} neurons · \{edgeCount\} synapses · simulating in this browser at \{simulationHz\} Hz · pulses shown at \{pulseSpeedLabel\} speed \(none in the lightest quality mode\) · view held still<\/>\}<\/span>/);
  assert.doesNotMatch(island, /pulses off/);
  // The reduced-motion notice appears with the Play control: the media query
  // lets it show, and `data-mode` — which only the runtime writes — is what
  // shows it. The initializing, awaiting-play and live modes all lead to a
  // Play control, so the note is up before and while the network waits; a
  // no-JavaScript or fallback island, which has no Play control either,
  // never displays it.
  assert.match(island, /<p class="hero-mesh-motion-note">Your device asks for reduced motion, so the network waits until you press Play\./);
  assert.match(styles, /\.hero-mesh-motion-note \{[^}]*display: none;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\) \{\s*\.live-hero:is\(\[data-mode='live'\], \[data-mode='awaiting-play'\], \[data-mode='initializing'\]\) \.hero-mesh-motion-note \{ display: block; \}/);
  assert.match(styles, /\.live-hero\[data-mode='live'\]:not\(\[data-motion='off'\]\) \.hero-mesh-mode > \[data-when='live'\]/);
  assert.match(styles, /\.live-hero\[data-mode='live'\]\[data-motion='off'\] \.hero-mesh-mode > \[data-when='live-still'\]/);
  assert.match(island, /liveCrateLayers\.map/);
  assert.match(island, /href=\{crateLayerHref\(layer\)\}/);
  assert.match(island, /href="#live-telemetry"/);
  assert.match(telemetry, /id="live-telemetry"/);
  assert.match(island, /href="\/labs\/"/);
  assert.match(island, /href="\/protocol\/"/);
  assert.match(island, /CUDA and FPGA results are <a href="\/evidence\/">recorded separately<\/a> and never run in this browser/);
});

test('the homepage hero gates rendering and connects its controls', () => {
  const page = read('src/pages/index.astro');
  const island = read('src/components/NeuromorphicDemo.astro');
  const styles = read('src/styles/hero.css');
  const telemetry = read('src/components/DemoTelemetry.astro');
  const enhance = read('src/runtime/enhance-demo.ts');
  // Viewport gating follows the mesh and the panel, not the whole hero.
  assert.match(island, /<figure class="hero-mesh" data-demo-viewport>/);
  assert.match(telemetry, /data-demo-viewport/);
  assert.match(enhance, /querySelectorAll\('\[data-demo-viewport\]'\)/);

  // The encoder switch: radios in the caption, bound to the runtime, no labs code.
  assert.match(island, /<fieldset class="hero-mesh-encoder" data-demo-encoder disabled>/);
  assert.match(island, /ENCODER_MODE_NAMES\.map\(\(mode\) =>/);
  assert.match(island, /checked=\{mode === DEFAULT_ENCODER_MODE\}/);
  assert.match(enhance, /boundRuntime\.setEncoderMode\(requestedMode\)/);
  assert.match(enhance, /encoder\?\.removeEventListener\('change', onEncoderChange\)/);
  assert.match(styles, /\.live-hero:is\(\[data-mode='live'\], \[data-mode='awaiting-play'\], \[data-mode='initializing'\]\) \.hero-mesh-encoder \{/);

  // Reduced motion keeps an explicit Play, and a hidden Play stays hidden
  // (`.button` sets a display that would otherwise override `hidden`).
  // The homepage never loads the labs package.
  assert.match(island, /data-demo-play hidden>Play animation</);
  assert.match(read('src/styles/global.css'), /\.button\[hidden\] \{ display: none; \}/);
  assert.doesNotMatch(`${page}${island}${styles}`, /neuromorphic-adapter-labs|labs\/nir|plasticity/i);
});

test('the protocol route replays recorded corpus-ipc fixtures static-first and labels them distinctly', () => {
  assert.equal(existsSync(new URL('../src/pages/protocol.astro', import.meta.url)), true);
  const page = read('src/pages/protocol.astro');
  const card = read('src/components/ProtocolFixtureCard.astro');
  const enhance = read('src/protocol/enhance-protocol.ts');
  const inspector = read('src/protocol/inspector.ts');
  const catalog = read('src/protocol/catalog.ts');
  const styles = read('src/styles/protocol.css');

  // Static-first: rendered at build time from the checked-in fixtures.
  assert.match(page, /loadProtocolFixtureCatalog\(\)/);
  assert.match(page, /import '\.\.\/styles\/protocol\.css'/);
  assert.match(page, /data-protocol-viewer/);
  assert.match(page, /data-protocol-checks hidden/);
  assert.match(page, /role="status"/);
  assert.doesNotMatch(page, /client:(only|load|visible|idle)/);
  assert.match(card, /<pre><code>\{fixture\.text\}<\/code><\/pre>/);
  assert.match(card, /data-fixture-sha256=\{fixture\.sha256\}/);
  assert.match(card, /<details class="protocol-bytes" open>/);
  assert.match(enhance, /The recorded bytes and digests above remain the reference/);
  assert.match(inspector, /readBoundedBytes/);
  assert.doesNotMatch(`${catalog}${inspector}${enhance}`, /JSON\.parse\(\s*(text|bytes|decoder)/);

  // Distinct origin label, never the live Rust/WASM one.
  assert.match(page, /<ExecutionOrigin origin="recorded-protocol" \/>/);
  assert.doesNotMatch(page, /<ExecutionOrigin origin="live-wasm"/);
  assert.match(read('src/native-evidence/types.ts'), /PROTOCOL_ORIGIN_LABEL = 'RECORDED · corpus-ipc wire v1'/);
  assert.match(read('src/native-evidence/view.ts'), /case 'recorded-protocol':\s+return 'protocol';/);
  assert.match(styles, /\.execution-origin\[data-origin='protocol'\]/);
  assert.doesNotMatch(read('src/styles/global.css'), /data-origin='protocol'/);

  // Linked from the evidence intro; offline transport only.
  assert.match(read('src/pages/evidence.astro'), /href="\/protocol\/"/);
  assert.match(read('src/protocol/provenance.ts'), /No ZeroMQ, HTTP service, proxy, or live producer/);
  for (const file of ['manifest.json', 'kinetic-seed9-step14-stimuli.json', 'kinetic-seed9-step14-spikes.json', 'kinetic-seed9-step14-eligibility-traces.json']) {
    assert.equal(existsSync(new URL(`../public/protocol/fixtures/v1/${file}`, import.meta.url)), true, `${file} is missing`);
  }
});

test('the browser adapter keeps corpus-ipc on its no-default surface without ZeroMQ or the server', () => {
  const cargoToml = read('crates/neuromorphic-adapter/Cargo.toml');
  const policy = read('scripts/verify-browser-dependencies.mjs');
  const profiles = read('scripts/wasm-profiles.mjs');
  const packageJson = read('package.json');

  assert.match(cargoToml, /^corpus-ipc = \{ version = "=0\.2\.1", default-features = false \}$/m);
  assert.doesNotMatch(cargoToml, /corpus-ipc[^\n]*features = \[/);
  for (const name of ['zmq', 'zeromq', 'axum', 'axum-core', 'tokio', 'tokio-macros', 'hyper', 'tower', 'mio', 'socket2']) {
    assert.match(policy, new RegExp(`'${name}',`), `${name} must stay forbidden in the browser graph`);
  }
  assert.match(policy, /NATIVE_BUILD_PACKAGES = new Set\(\['bindgen', 'cc', 'cmake', 'pkg-config', 'vcpkg'\]\)/);
  assert.match(policy, /feature === 'server' \|\| feature === 'zmq'/);
  assert.match(packageJson, /node scripts\/verify-browser-dependencies\.mjs/);
  assert.match(packageJson, /node scripts\/verify-lockfile-sources\.mjs/);

  // The protocol decode path is a labs-only cargo feature.
  assert.match(cargoToml, /^protocol = \["dep:serde_json", "dep:sha2"\]$/m);
  assert.match(cargoToml, /^sha2 = \{ version = "=0\.11\.3", default-features = false, optional = true \}$/m);
  assert.match(profiles, /features: Object\.freeze\(\['nir', 'protocol', 'plasticity'\]\)/);
  assert.match(profiles, /excludedDirectDependencies: Object\.freeze\(\['nir-rs', 'serde', 'serde_json', 'sha2', 'plasticity-lab', 'limbic-critic'\]\)/);
  assert.match(read('src/protocol/provenance.ts'), /'\/wasm\/neuromorphic-adapter-labs\/neuromorphic_adapter\.js'/);
  assert.doesNotMatch(read('public/wasm/neuromorphic-adapter/neuromorphic_adapter.js'), /inspectProtocolFixture/);
  assert.match(read('public/wasm/neuromorphic-adapter-labs/neuromorphic_adapter.js'), /inspectProtocolFixture/);
});

test('page metadata includes canonical and complete social sharing basics', () => {
  const layout = read('src/layouts/BaseLayout.astro');

  assert.match(layout, /property="og:url"/);
  assert.match(layout, /property="og:image:alt"/);
  assert.match(layout, /name="twitter:title"/);
  assert.match(layout, /name="theme-color"/);
});

test('sitemap, robots.txt and a 1200x630 social card are wired up', () => {
  const png = readFileSync(new URL('../public/assets/social-card.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.match(read('astro.config.mjs'), /sitemap\(\)/);
  assert.match(read('public/robots.txt'), /^Sitemap: https:\/\/raulcardenasmontoya.me\/sitemap-index\.xml$/m);
  assert.match(read('src/layouts/BaseLayout.astro'), /og:image:width" content="1200"/);
});

test('repository identity uses raulcardenasmontoya.me', () => {
  const packageJson = JSON.parse(read('package.json'));
  const identityFiles = [
    'README.md',
    'AGENTS.md',
    'CLAUDE.md',
    'astro.config.mjs',
    'docs/coverage-and-quality.md',
    'package.json',
    'package-lock.json',
    'src/native-evidence/view.ts',
    'test/hero-live-mesh.test.mjs',
    '.github/workflows/deploy.yml',
    '.github/workflows/quality.yml',
    '.coderabbit.yaml',
    '.cursor/environment.json',
    '.agents/setup',
  ];

  assert.equal(packageJson.name, 'raulcardenasmontoya.me');
  assert.equal(packageJson.repository.type, 'git');
  assert.equal(packageJson.repository.url, 'git+https://github.com/rmems/raulcardenasmontoya.me.git');
  assert.match(read('README.md'), /^# raulcardenasmontoya\.me$/m);
  assert.match(
    read('docs/coverage-and-quality.md'),
    /https:\/\/app\.codecov\.io\/gh\/rmems\/raulcardenasmontoya\.me\b/,
  );
  assert.match(
    read('src/native-evidence/view.ts'),
    /PORTFOLIO_REPOSITORY_URL = 'https:\/\/github\.com\/rmems\/raulcardenasmontoya\.me'/,
  );
  for (const path of identityFiles) {
    assert.doesNotMatch(read(path), /raulcardenasmontoya\.dev/, `${path} still names the old repository`);
    assert.doesNotMatch(read(path), /rmems\/shipoftheseus\.dev/, `${path} still names the old repository`);
  }
});

test('portfolio stays static and deploys only through GitHub Pages', () => {
  const astroConfig = read('astro.config.mjs');
  const workflow = read('.github/workflows/quality.yml');
  const deploy = read('.github/workflows/deploy.yml');
  const readme = read('README.md');

  assert.match(astroConfig, /output:\s*'static'/);
  assert.match(astroConfig, /site:\s*'https:\/\/raulcardenasmontoya.me'/);
  assert.match(workflow, /npm run validate/);
  assert.doesNotMatch(workflow, /deploy|wrangler|cloudflare/i);
  assert.doesNotMatch(deploy, /wrangler|cloudflare|netlify/i);
  assert.match(deploy, /branches: \[main\]/);
  assert.match(deploy, /npm run validate/);
  assert.match(deploy, /npm run build/);
  assert.match(deploy, /actions\/upload-pages-artifact@[0-9a-f]{40}/);
  assert.match(deploy, /path: dist/);
  assert.match(deploy, /actions\/deploy-pages@[0-9a-f]{40}/);
  assert.match(deploy, /pages: write/);
  assert.match(deploy, /id-token: write/);
  assert.match(deploy, /name: github-pages/);
  assert.equal(read('public/CNAME').trim(), 'raulcardenasmontoya.me');
  assert.match(deploy, /if: github\.ref == 'refs\/heads\/main'/);
  assert.match(readme, /^# raulcardenasmontoya\.me$/m);
  assert.match(readme, /Custom domain: `raulcardenasmontoya.me`/);
  assert.doesNotMatch(readme, /raulcardenasmontoya\.dev|shipoftheseus\.dev/);
  const packageJson = JSON.parse(read('package.json'));
  assert.equal(packageJson.name, 'raulcardenasmontoya.me');
  assert.equal(packageJson.repository.type, 'git');
  assert.equal(packageJson.repository.url, 'git+https://github.com/rmems/raulcardenasmontoya.me.git');
  assert.equal(
    read('src/native-evidence/view.ts').match(/PORTFOLIO_REPOSITORY_URL = '([^']+)'/)?.[1],
    'https://github.com/rmems/raulcardenasmontoya.me',
  );
  assert.doesNotMatch(read('docs/coverage-and-quality.md'), /raulcardenasmontoya\.dev|shipoftheseus\.dev/);
  const deployWorkflows = readdirSync(new URL('../.github/workflows/', import.meta.url)).filter((f) => f === 'deploy.yml');
  assert.deepEqual(deployWorkflows, ['deploy.yml']);
  for (const path of ['.openai/hosting.json', 'public/_redirects', '_redirects', 'wrangler.toml', 'netlify.toml']) {
    assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), false, `${path} conflicts with the GitHub Pages deploy`);
  }
});

test('quality CI validates the locked Rust/WASM adapter before the frontend contract', () => {
  const workflow = read('.github/workflows/quality.yml');
  const readme = read('README.md');

  // Dependabot-managed actions must stay full-SHA pinned; the exact revision
  // moves with each update PR. dtolnay/rust-toolchain stays literal because it
  // moves atomically with the Rust toolchain pin (test/rust-toolchain-pin.test.mjs).
  assert.match(workflow, /actions\/checkout@[0-9a-f]{40}/);
  assert.match(workflow, /dtolnay\/rust-toolchain@fb523f40495206854c36b250850817ae0f83e3d1/);
  assert.match(workflow, /actions\/setup-node@[0-9a-f]{40}/);
  assert.match(workflow, /wasm32-unknown-unknown/);
  assert.match(workflow, /cargo fmt --manifest-path crates\/neuromorphic-adapter\/Cargo\.toml --check/);
  assert.match(workflow, /cargo clippy --manifest-path crates\/neuromorphic-adapter\/Cargo\.toml --locked --all-targets -- -D warnings/);
  assert.match(workflow, /cargo test --manifest-path crates\/neuromorphic-adapter\/Cargo\.toml --locked/);
  assert.match(workflow, /cargo check --manifest-path crates\/neuromorphic-adapter\/Cargo\.toml --locked --target wasm32-unknown-unknown/);
  assert.match(workflow, /taiki-e\/install-action@[0-9a-f]{40}[^\n]*\n {8}with:\n {10}tool: wasm-bindgen@0\.2\.130/);
  assert.match(workflow, /cargo llvm-cov \\\s+--manifest-path crates\/neuromorphic-adapter\/Cargo\.toml \\\s+--all-targets \\\s+--all-features \\/);
  assert.match(workflow, /browser-actions\/setup-chrome@[0-9a-f]{40}/);
  assert.match(workflow, /chrome-version: stable/);
  assert.match(workflow, /BROWSER_BIN="\$\{\{ steps\.chrome\.outputs\.chrome-path \}\}" npm run validate/);
  const packageJson = read('package.json');
  assert.match(packageJson, /"validate:rust":/);
  assert.match(packageJson, /"validate": "npm test && npm run lint && npm run typecheck && npm run build && npm run validate:rust && npm run test:wasm-adapter && npm run test:wasm-web-pkg && npm run test:wasm-browser && npm run test:layout"/);
  assert.match(readme, /Rust 1\.99\.0/);
  assert.match(readme, /wasm32-unknown-unknown/);
  assert.match(readme, /wasm-bindgen-cli 0\.2\.130/);
});

test('primary navigation lists Labs between Evidence and About', () => {
  const site = read('src/data/site.ts');
  const evidence = site.indexOf("{ href: '/evidence/', label: 'Evidence', requires: 'evidence' }");
  const labs = site.indexOf("{ href: '/labs/', label: 'Labs' }");
  const about = site.indexOf("{ href: '/about/', label: 'About' }");

  assert.ok(evidence >= 0 && labs > evidence && about > labs, 'Labs must sit between Evidence and About');
  assert.equal(site.match(/label: 'Labs'/g).length, 1);
});

test('the labs index is a list driven by one data array', () => {
  const index = read('src/pages/labs/index.astro');
  const labs = read('src/data/labs.ts');

  assert.match(index, /labs\.map\(\(lab\) =>/);
  // Honesty rule: a live-wasm lab has no runtime on the static index, so it must
  // render the static "UNAVAILABLE · Rust/WASM" state instead of asserting LIVE
  // where no runtime runs. The index has no script to upgrade the badge, so no
  // runtimeBound flag is passed here (unlike the lab page).
  assert.match(
    index,
    /<ExecutionOrigin origin=\{lab\.origin === 'live-wasm' \? 'unavailable-wasm' : lab\.origin\} \/>/,
  );
  assert.match(index, /href=\{lab\.href\}/);
  assert.match(labs, /export const labs: readonly LabEntry\[\] = \[/);
  assert.match(labs, /href: '\/labs\/nir\/'/);
  assert.match(labs, /origin: 'imported-nir'/);
  assert.match(labs, /href: '\/labs\/plasticity\/'/);
  assert.match(labs, /origin: 'live-wasm',\s*\n\s*crates: \['limbic-critic', 'plasticity-lab', 'neuromod'\]/);
});

test('the plasticity lab is static-first, keeps reward state apart from spike state, and states its limits', () => {
  const page = read('src/pages/labs/plasticity.astro');
  const enhance = read('src/runtime/enhance-plasticity.ts');
  const runtime = read('src/runtime/plasticity-lab.ts');
  const styles = read('src/styles/plasticity-lab.css');

  // Static first: the committed golden session renders at build time.
  assert.match(page, /scripted-session\.v1\.json\?raw/);
  assert.match(page, /parsePlasticityGolden\(JSON\.parse\(goldenText\)\)/);
  assert.match(page, /data-plasticity-golden-source/);
  assert.match(page, /goldenRows\.map\(\(row\) =>/);
  assert.match(page, /data-plasticity-controls hidden/);
  assert.match(page, /data-plasticity-live hidden/);
  assert.match(page, /<noscript>/);
  assert.match(page, /role="status"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /<ExecutionOrigin origin="unavailable-wasm" runtimeBound \/>/);
  assert.match(page, /import '\.\.\/\.\.\/styles\/plasticity-lab\.css'/);
  assert.doesNotMatch(page, /client:/);

  // Reward/modulator state and neuron/spike state live in separate panels.
  assert.match(page, /data-plasticity-panel="reward"/);
  assert.match(page, /data-plasticity-panel="network"/);
  assert.ok(page.indexOf('data-plasticity-panel="reward"') < page.indexOf('data-plasticity-panel="network"'));
  assert.ok(!page.slice(page.indexOf('data-plasticity-panel="reward"'), page.indexOf('data-plasticity-panel="network"')).includes('data-plasticity-raster'));
  assert.match(styles, /\.plasticity-panel-reward \{\s*border: 1px dashed var\(--accent\)/);
  assert.match(styles, /\.plasticity-panel-network \{\s*border: 1px solid var\(--ink\)/);

  // Enabled mechanisms and the limits of the crates are stated plainly.
  assert.match(page, /What is enabled, exactly\./);
  assert.match(page, /not an actor-critic/);
  assert.match(page, /No penalty-driven weakening/);
  assert.match(page, /SimpleCritic::try_assess/);
  assert.match(page, /bridge::to_neuromodulators/);
  assert.match(page, /train_step_with_modulators_and_rng/);
  assert.match(page, /run_eval_with_rng/);
  // The page shows the pinned release, its source tag, and the published
  // archive digest, so a visitor can audit the crates.io artifact from the page.
  assert.match(page, /PLASTICITY_LAB_ARCHIVE_SHA256/);
  assert.match(page, /PLASTICITY_LAB_SOURCE_SHA/);
  assert.match(page, /archive SHA-256/);

  // Bounded buffers, throttled rendering, pausing, and reduced motion.
  assert.match(runtime, /createSpikeRaster/);
  assert.match(runtime, /export const PLASTICITY_HISTORY_STEPS = \d+;/);
  assert.match(enhance, /createFlushScheduler/);
  assert.match(enhance, /prefers-reduced-motion: reduce/);
  assert.match(enhance, /visibilitychange/);
  assert.match(enhance, /IntersectionObserver/);
  assert.match(enhance, /document\.hidden/);
  assert.match(enhance, /astro:before-swap/);
  assert.match(enhance, /pagehide/);
  assert.match(enhance, /session\?\.dispose\(\)/);
  assert.match(enhance, /executionOriginLabel\(originKind\)/);

  // Every step, from Run or Step, consumes the one-slot reward input queue;
  // nothing calls the session's step directly. The controls' behavior is
  // exercised end to end in test/plasticity-lab-dom.test.mjs; these checks
  // only keep the single step path from being bypassed.
  assert.equal(enhance.match(/stepWithRewardInput\(session, stimulus, rewardInput\)/g)?.length, 1);
  assert.doesNotMatch(enhance, /session\.step\(/);
  assert.match(enhance, /case 'step':\s*\n\s*if \(!stepOnce\(selectedStimulus\(\)\)\) return;/);
  assert.match(enhance, /if \(stepOnce\(selectedStimulus\(\)\)\) \{\s*\n\s*scheduler\.request\(\);/);
  assert.match(enhance, /case 'new-episode':[\s\S]*?rewardInput\.clear\(\);[\s\S]*?session\.newEpisode\(\);/);
  assert.match(enhance, /const freshSession = \(\) => \{[\s\S]*?rewardInput\.clear\(\);/);
  assert.match(page, /data-plasticity-field="queued"/);
});

test('the plasticity lab ships only in the labs package and never touches the homepage', () => {
  const lib = read('crates/neuromorphic-adapter/src/lib.rs');
  const manifest = read('crates/neuromorphic-adapter/Cargo.toml');

  assert.match(lib, /#\[cfg\(feature = "plasticity"\)\]\s*\npub mod plasticity;/);
  assert.match(manifest, /^plasticity = \["dep:limbic-critic", "dep:plasticity-lab"\]$/m);
  assert.match(manifest, /^\[\[test\]\]\r?\nname = "plasticity_session"\r?\nrequired-features = \["plasticity"\]$/m);
  assert.match(read('src/runtime/plasticity-lab.ts'), /'\/wasm\/neuromorphic-adapter-labs\/neuromorphic_adapter\.js'/);
  assert.match(read('public/wasm/neuromorphic-adapter-labs/neuromorphic_adapter.js'), /WasmPlasticityLab/);
  assert.doesNotMatch(read('public/wasm/neuromorphic-adapter/neuromorphic_adapter.js'), /WasmPlasticityLab/);
  for (const path of ['src/pages/index.astro', 'src/components/NeuromorphicDemo.astro', 'src/runtime/enhance-demo.ts', 'src/runtime/wasm-session.ts', 'src/runtime/neuromorphic-worker.ts']) {
    assert.doesNotMatch(read(path), /plasticity|neuromorphic-adapter-labs/i, `${path} must not reach the plasticity lab`);
  }
  assert.match(read('.gitattributes'), /^src\/data\/plasticity\/\*\.json text eol=lf$/m);
});

test('the NIR lab is static-first and labelled as imported structure, not the live simulation', () => {
  const page = read('src/pages/labs/nir.astro');
  const enhance = read('src/runtime/enhance-nir.ts');
  const types = read('src/native-evidence/types.ts');
  const home = read('src/pages/index.astro');
  const demo = read('src/components/NeuromorphicDemo.astro');

  assert.match(page, /<ExecutionOrigin origin="imported-nir" \/>/);
  assert.match(types, /IMPORTED_NIR_ORIGIN_LABEL = 'IMPORTED · NIR structure'/);
  assert.match(page, /not a simulation/);
  assert.match(page, /data-nir-lab/);
  assert.match(page, /layoutNirDiagram\(projection\)/);
  assert.match(page, /lif-readout-example\.v1\.inspection\.json\?raw/);
  assert.match(page, /data-nir-static-projection/);
  assert.match(page, /<svg viewBox=/);
  assert.match(page, /href=\{`#\$\{node\.anchorId\}`\}/);
  assert.match(page, /<table class="nir-field-table">/);
  assert.match(page, /<noscript>/);
  assert.match(page, /role="status"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /data-nir-inspector aria-label="Operator inspector" hidden/);
  assert.match(page, /import '\.\.\/\.\.\/styles\/nir-lab\.css'/);
  assert.doesNotMatch(page, /client:/);
  assert.doesNotMatch(page, /origin="live-wasm"/);
  assert.match(enhance, /astro:before-swap/);
  assert.match(enhance, /pagehide/);
  assert.match(enhance, /session\?\.dispose\(\)/);
  assert.doesNotMatch(home, /labs\/nir|imported-nir/);
  assert.doesNotMatch(demo, /imported-nir/);
});

test('the NIR browser path never ships native HDF5', () => {
  const manifest = read('crates/neuromorphic-adapter/Cargo.toml');
  const policy = read('scripts/verify-browser-dependencies.mjs');

  assert.match(manifest, /nir-rs = \{ version = "=0\.4\.5", default-features = false, features = \["serde"\], optional = true \}/);
  assert.match(manifest, /\[features\]\s*\ndefault = \[\]/);
  assert.match(manifest, /nir = \["dep:nir-rs", "dep:serde", "dep:serde_json"\]/);
  assert.doesNotMatch(manifest, /hdf5/);
  assert.match(policy, /\/hdf5\/i\.test\(pkg\.name\)/);
  assert.match(policy, /NATIVE_FEATURES = new Set\(\['hdf5'\]\)/);
  assert.equal(existsSync(new URL('../public/nir/lif-readout-example.v1.json', import.meta.url)), true);
  assert.doesNotMatch(read('public/nir/lif-readout-example.v1.json'), /\.nir"|hdf5/i);
});

test('NIR inspection ships only in the labs package, never in the homepage package', () => {
  const lib = read('crates/neuromorphic-adapter/src/lib.rs');
  const packageJson = JSON.parse(read('package.json'));
  const rust = packageJson.scripts['validate:rust'];

  assert.match(lib, /#\[cfg\(feature = "nir"\)\]\s*\npub mod nir;/);
  for (const command of ['clippy', 'test', 'check']) {
    const runs = rust.split(' && ').filter((step) => step.includes(` ${command} `));
    assert.equal(runs.length, 2, `${command} must run for the default build and with every labs feature`);
    assert.equal(runs.filter((step) => step.includes('--all-features')).length, 1, command);
    assert.equal(runs.filter((step) => step.includes('--features')).length, 0, `${command} uses --all-features, not a partial list`);
  }
  assert.match(rust, /node scripts\/verify-browser-dependencies\.mjs$/);
  assert.match(read('src/runtime/nir-inspection.ts'), /'\/wasm\/neuromorphic-adapter-labs\/neuromorphic_adapter\.js'/);
  assert.match(read('src/runtime/wasm-session.ts'), /'\/wasm\/neuromorphic-adapter\/neuromorphic_adapter\.js'/);
  assert.match(read('scripts/wasm-profiles.mjs'), /outputDirectory: 'public\/wasm\/neuromorphic-adapter-labs'/);
  for (const file of ['neuromorphic_adapter.js', 'neuromorphic_adapter.d.ts', 'neuromorphic_adapter_bg.wasm']) {
    assert.equal(existsSync(new URL(`../public/wasm/neuromorphic-adapter-labs/${file}`, import.meta.url)), true, file);
  }
  assert.doesNotMatch(read('public/wasm/neuromorphic-adapter/neuromorphic_adapter.js'), /WasmNirInspection/);
});

test('the brand, footer, and contact page lead with Raul Cardenas Montoya, email, and the résumé', () => {
  const header = read('src/components/SiteHeader.astro');
  const layout = read('src/layouts/BaseLayout.astro');
  const contact = read('src/pages/contact.astro');
  assert.match(read('src/data/site.ts'), /name: 'Raul Cardenas Montoya'/);
  assert.match(header, /<span>\{site\.name\}<\/span>/);
  assert.match(header, /mailto:\$\{site\.email\}/);
  assert.doesNotMatch(header + layout, /Ship of Theseus/);
  assert.match(layout, /\{site\.fullName\}<\/p>/);
  assert.ok(contact.indexOf('mailto:') < contact.indexOf('profiles.map'), 'email comes first on Contact');
});

test('Evidence and Notes stay out of the nav until they have published entries; Projects folds into Work', () => {
  const site = read('src/data/site.ts');
  const header = read('src/components/SiteHeader.astro');
  assert.match(site, /label: 'Evidence', requires: 'evidence'/);
  assert.match(site, /label: 'Notes', requires: 'notes'/);
  assert.match(header, /navigation\.filter\(\(item\) => !item\.requires \|\| available\[item\.requires\]\)/);
  assert.equal(existsSync(new URL('../src/pages/projects.astro', import.meta.url)), false);
  assert.match(read('astro.config.mjs'), /'\/projects\/': '\/work\/'/);
});

test('the about page is first person and the main pages carry their own meta descriptions', () => {
  const about = read('src/pages/about.astro');
  assert.match(about, /<h1 id="about-title">About \{site\.fullName\}<\/h1>/);
  assert.match(about, /<p>I'm \{site\.fullName\}, an AI Engineering student at Western Governors University/);
  assert.match(about, /born in Los Angeles and raised in San Marcos, Texas/);
  assert.match(about, /import '\.\.\/styles\/about\.css';/);
  const headings = [...about.matchAll(/<h2>([^<]+)<\/h2>/g)].map((match) => match[1]);
  assert.deepEqual(headings, ['Why I build AI', 'What I build', 'Education', 'Tools and contact']);
  assert.match(about, /description=\{`\$\{site\.fullName\} is an AI Engineering student at WGU/);
  const areas = [...about.matchAll(/<h3>([^<]+)<\/h3>/g)].map(match => match[1]);
  assert.deepEqual(areas, [
    'Synthetic data research and generation',
    'Model training and experimentation',
    'Neuromorphic and hybrid architectures',
  ]);
  assert.match(about, /Western Governors University, expected September 2027/);
  assert.match(about, /Texas State University \(Electrical Engineering, Spring 2026\), Concordia University Texas \(Computer Science, Fall 2025\), and Austin Community College \(2019–2020 and 2024–2025\)/);
  assert.doesNotMatch(about, /Concordia Texas University|2023/);
  assert.doesNotMatch(about, /\b\d+ (?:datasets|crates|downloads)\b|\b\d{1,3},\d{3}\b/);
  assert.doesNotMatch(about, /systems-minded approach/);
  for (const page of ['index', 'about', 'manifesto', 'contact', 'resume']) {
    // A literal string, or a template expression that derives counts from the snapshots.
    assert.match(read(`src/pages/${page}.astro`), /<BaseLayout[^>]* description=(?:"[^"]{40,}"|\{`[^`]{40,}`\})/, page);
  }
});

test('the manifesto page publishes the full essay with typographic apostrophes, proof links, and nav entry', () => {
  const site = read('src/data/site.ts');
  const home = read('src/pages/index.astro');
  const manifesto = read('src/pages/manifesto.astro');

  assert.match(site, /\{ href: '\/manifesto\/', label: 'Manifesto' \}/);
  assert.match(manifesto, /<BaseLayout\s+preloadSerif/);
  assert.match(manifesto, /import '\.\.\/styles\/manifesto\.css';/);

  // Lead paragraph without the stale second sentence.
  assert.match(
    manifesto,
    /I build AI to help people, not replace them\. Understanding what that means to me took several changes of direction and a failed attempt at an AI tutor\./,
  );
  assert.doesNotMatch(manifesto, /But the story began with a concussion/);

  // Five sections and exact narrative milestones.
  assert.match(manifesto, /Why I build AI/);
  assert.match(manifesto, /In 7th grade, a hit in football changed my brain/);
  assert.match(manifesto, /I hit one deadline and missed the other by a day\./);
  assert.match(manifesto, /Turning into a doomer/);
  assert.match(manifesto, /The fallout at TXST and my anger at the system solidified that withdrawal\./);
  assert.match(manifesto, /I wasn’t less necessary that night\. I was the point\./);
  assert.match(manifesto, /Now, I am not a doomer/);
  assert.match(manifesto, /I’ll tell you the truth I have: there’s still a place for you\. I found mine on the fourth try\./);
  assert.match(manifesto, /My hope/);
  assert.match(manifesto, /What I’ll hold to as an AI Engineering student/);

  // Principles point at existing proof targets and preserve list semantics in Safari VoiceOver.
  assert.match(manifesto, /<ol class="manifesto-principles" role="list">/);
  assert.match(manifesto, /<blockquote class="manifesto-pullquote">/);
  assert.doesNotMatch(manifesto, /<span class="manifesto-pullquote">/);
  assert.match(manifesto, /href="\/work\/#agoge-forger"/);
  assert.match(manifesto, /href="\/work\/#synthetic-factory"/);
  assert.match(manifesto, /href="\/artifacts\/"/);

  // All apostrophes in the manifesto body are typographic (’), never straight (').
  const body = manifesto.slice(manifesto.indexOf('<header class="manifesto-hero"'));
  assert.doesNotMatch(body, /'/, 'manifesto body must use typographic apostrophes (’)');

  // Homepage remains untouched by manifesto copy.
  assert.doesNotMatch(home, /concussion|doomer|Jacob Coxon/i);
});


