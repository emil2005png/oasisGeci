import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const escape = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const routes = { about: '/about', initiatives: '/events', gallery: '/gallery' };
const stories = {
  harsham: [
    'harsham-palliative-fest',
    'A street play gives students a place to talk about what palliative care means. At Harsham, that conversation continues in workshops where volunteers practise listening and speaking with patients. The festival also connects campus fundraising with the cost of care kits for families in Idukki.',
  ],
  outreach: [
    'old-age-home-outreach',
    'A visit can start with a story. During visits to elder care homes in Idukki, Oasis volunteers spend time listening to residents one to one. Returning regularly gives students a chance to pick up conversations where they left off and learn what would make daily life more comfortable.',
  ],
  festive: [
    'festive-care-drives',
    'For families who spend Onam at home caring for a loved one, joining a public celebration can be difficult. Oasis volunteers bring the feast to the doorstep. Music and time together give patients and caregivers a chance to share the celebration with visitors.',
  ],
};

function section(html, id, title) {
  const start = html.indexOf(`<section id="${id}"`);
  const end = html.indexOf('</section>', start);
  if (start < 0 || end < 0) throw Error('Missing section ' + id);
  return html
    .slice(start, end + 10)
    .replace(/<h2([^>]*)>[^<]+<\/h2>/, `<h1$1>${title}</h1>`)
    .replaceAll('<h3 ', '<h2 ')
    .replaceAll('</h3>', '</h2>');
}

export async function publishPages(template, root) {
  const events = JSON.parse(await readFile('data/initiatives.json', 'utf8'));
  const photos = JSON.parse(await readFile('data/gallery.json', 'utf8'));
  await mkdir('public/images', { recursive: true });
  for (const event of events) {
    const image = sharp(event.image);
    const { width, height } = await image.metadata();
    event.imageWidth = width;
    event.imageHeight = height;
    const thumb = 'images/' + event.id + '-preview.webp';
    await image
      .resize({ width: 560, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile('public/' + thumb);
    template = template.replace(
      `src="${event.image}"`,
      `src="${event.image}" srcset="${thumb} 560w, ${event.image} ${width}w" sizes="(min-width: 1024px) 350px, 100vw" decoding="async"`
    );
  }
  const organization = JSON.parse(template.match(/application\/ld\+json">([^<]+)/)[1]);
  delete organization['@context'];
  organization.alternateName = ['Oasis GECI', 'Oasis GEC Idukki'];
  const publisher = { '@id': organization['@id'] };
  const site = {
    '@type': 'WebSite',
    '@id': root + '#website',
    name: 'Oasis GECI',
    alternateName: 'Oasis GEC Idukki',
    url: root,
    publisher,
  };
  const urls = [];
  const main = /(<main id="main-content">)[\s\S]*?<\/main>/;
  if (!main.test(template)) throw Error('Missing main content');
  const footer = template.indexOf('<footer');
  const links = /href="#(about|initiatives|gallery)"/g;
  const link = (_, key) => `href="${routes[key]}"`;
  const shell = template.slice(0, footer) + template.slice(footer).replace(links, link);

  function page(path, title, description, body, type = 'WebPage', images = []) {
    const url = root + path;
    urls.push(url);
    const entity = {
      '@type': type,
      '@id': url + '#page',
      url,
      name: title,
      description,
      isPartOf: { '@id': site['@id'] },
      publisher,
      inLanguage: 'en-IN',
      about: publisher,
      image: images.length ? images : [root + 'images/og-image.jpg'],
    };
    if (type === 'Article') Object.assign(entity, { headline: title, author: publisher });
    const schema = { '@context': 'https://schema.org', '@graph': [organization, site, entity] };
    let html = shell;
    if (path) {
      html = html
        .replace(main, (_, open) => open + body + '</main>')
        .replace(links, link)
        .replaceAll('href="#committee"', 'href="/#committee"')
        .replaceAll('href="#impact"', 'href="/#impact"')
        .replace('href="#"', 'href="/"')
        .replace(/<link rel="preload" as="image"[^>]+>/, '');
    } else {
      html = html
        .replace(
          'At Government Engineering College Idukki, student volunteers',
          'Oasis GECI volunteers at Government Engineering College Idukki'
        )
        .replace('Awakening Empathy Through Action', 'About Oasis GECI')
        .replace('id="hero-art"', 'id="hero-art" fetchpriority="high"')
        .replace(
          /<link rel="preload" as="image"[^>]+>/,
          `<meta property="og:video" content="${root}video/hero-optimized.mp4">\n  <meta property="og:video:type" content="video/mp4">`
        )
        .replace('<video class=', '<video poster="images/hero-bg-hands.webp" class=');
    }
    html = html
      .replace(/<title>.*?<\/title>/, '<title>' + escape(title) + '</title>')
      .replace(
        /(<link rel="canonical" href="|<meta (?:property="og:url"|name="twitter:url") content=")[^"]+/g,
        '$1' + url
      )
      .replace(
        /(<meta (?:property="og:title"|name="twitter:title") content=")[^"]+/g,
        '$1' + escape(title)
      )
      .replace(
        /(<meta (?:name="description"|property="og:description"|name="twitter:description")\s+content=")[^"]+/g,
        '$1' + escape(description)
      )
      .replace(
        /(<script type="application\/ld\+json">)[^<]+/,
        (_, tag) => tag + JSON.stringify(schema).replaceAll('<', '\\u003c')
      )
      .replace(
        'property="og:site_name" content="Oasis GEC Idukki"',
        'property="og:site_name" content="Oasis GECI"'
      );
    if (type === 'Article')
      html = html.replace(
        'property="og:type" content="website"',
        'property="og:type" content="article"'
      );
    return writeFile('public/' + (path || 'index') + '.html', html);
  }

  await page(
    '',
    'Oasis GECI – Official Website | Pain & Palliative Care Unit, GEC Idukki',
    'Oasis GECI is the student-led Pain & Palliative Care Unit at Government Engineering College Idukki, Kerala. Explore our visits, events and volunteer team.'
  );
  await page(
    'about',
    'About Oasis GECI | GEC Idukki',
    'Learn how Oasis GEC Idukki volunteers support patients and family caregivers through companionship, practical help and palliative care awareness.',
    section(shell, 'about', 'About Oasis GECI')
  );
  let listing = section(shell, 'initiatives', 'Oasis GECI Events &amp; Initiatives');
  for (const event of events) {
    const [slug, intro] = stories[event.id];
    const title = escape(event.title);
    const button = new RegExp(
      '<button type="button" data-initiative="' + event.id + '"[^>]*>([\\s\\S]*?)</button>'
    );
    listing = listing.replace(
      button,
      `<a href="/${slug}" class="btn-secondary w-full text-sm" aria-label="Read about ${title}">$1</a>`
    );
    const body = `<article class="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6">
      <a class="section-badge" href="/events">Oasis GECI events</a>
      <h1 class="font-heading text-2xl sm:text-3xl md:text-4xl text-[#0B3D91]">${title}</h1>
      <p class="text-base sm:text-lg leading-relaxed">${intro}</p>
      <img class="mx-auto rounded-xl" style="max-height:65vh;width:100%;object-fit:contain" fetchpriority="high" src="${event.image}" alt="${escape(event.alt)}" width="${event.imageWidth}" height="${event.imageHeight}">
      <h2 class="font-heading text-xl text-[#0B3D91]">What volunteers do</h2>
      <ul style="list-style:disc;padding-left:1.25rem">${event.modal.points.map((p) => '<li class="mb-3">' + escape(p) + '</li>').join('')}</ul>
      <a class="btn-primary" href="#contact">Contact Oasis GECI</a></article>`;
    await page(slug, event.title + ' | Oasis GECI', event.description, body, 'Article', [
      root + event.image,
    ]);
  }
  await page(
    'events',
    'Events & Initiatives | Oasis GECI',
    'Explore Harsham Palliative Fest, elder care home visits and festive care drives by student volunteers at GEC Idukki.',
    listing,
    'CollectionPage',
    events.map((e) => root + e.image)
  );
  const gallery = section(shell, 'gallery', 'Oasis GECI Photo Gallery');
  const pictures = photos
    .map(
      (p) =>
        `<a href="${p.full}" class="gallery-card"><img loading="lazy" src="${p.thumb}" alt="${escape(p.alt)}"><h2 class="p-5 font-heading">${escape(p.title)}</h2></a>`
    )
    .join('');
  await page(
    'gallery',
    'Photo Gallery | Oasis GECI',
    'Browse photos of Oasis GECI volunteers at awareness programmes, cultural events and community visits across Idukki.',
    gallery.replace('aria-label="Photo gallery collection">', '$&' + pictures),
    'ImageGallery',
    photos.map((p) => ({ '@type': 'ImageObject', contentUrl: root + p.full, caption: p.title }))
  );
  await writeFile(
    'public/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => '  <url><loc>' + url + '</loc></url>').join('\n')}
</urlset>\n`
  );
}
