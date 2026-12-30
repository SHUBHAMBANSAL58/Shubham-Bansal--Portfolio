import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { PROJECTS, PERSONAL_INFO } from '../data/portfolioData.ts';
import { escapeAttr, injectRouteSeoHtml, resolveOgImageUrl } from './routeSeo.ts';

const INDEX_HTML_PATH = path.resolve(process.cwd(), 'index.html');
const TEMPLATE_HTML = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
const BASE_URL = 'https://shubhambansal.example';

function renderSeo(reqPath: string, queryProject?: string) {
  return injectRouteSeoHtml(TEMPLATE_HTML, {
    reqPath,
    queryProject,
    baseUrl: BASE_URL,
    projects: PROJECTS,
    personName: PERSONAL_INFO.name,
  });
}

describe('routeSeo', () => {
  it('replaces canonical, og:url, og:image, and twitter:image for home route', () => {
    const html = renderSeo('/');
    assert.match(html, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/" \/>/);
    assert.match(html, /<meta property="og:url" content="https:\/\/shubhambansal\.example\/" \/>/);
    assert.match(html, /<meta property="og:image" content="https:\/\/shubhambansal\.example\/og-image\.png" \/>/);
    assert.match(html, /<meta name="twitter:image" content="https:\/\/shubhambansal\.example\/og-image\.png" \/>/);
    assert.doesNotMatch(html, /<!-- CANONICAL_PLACEHOLDER -->/);
  });

  it('sets dedicated title and description for /privacy-policy', () => {
    const html = renderSeo('/privacy-policy/');
    assert.match(html, /<title>Privacy Policy \| Shubham Bansal<\/title>/);
    assert.match(html, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/privacy-policy" \/>/);
    assert.match(html, /content="Privacy policy covering data handling/);
  });

  it('injects per-project metadata, -1280.webp preview image, and JSON-LD for /case-study/skillsync-ai', () => {
    const html = renderSeo('/case-study/skillsync-ai');
    assert.match(html, /<title>SkillSync AI 4\.0 — Case Study \| Shubham Bansal<\/title>/);
    assert.match(html, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/case-study\/skillsync-ai" \/>/);
    assert.match(html, /<meta property="og:url" content="https:\/\/shubhambansal\.example\/case-study\/skillsync-ai" \/>/);
    assert.match(
      html,
      /<meta property="og:image" content="https:\/\/shubhambansal\.example\/assets\/images\/project_skillsync_ai_1793725440448-1280\.webp" \/>/
    );
    assert.match(
      html,
      /<meta name="twitter:image" content="https:\/\/shubhambansal\.example\/assets\/images\/project_skillsync_ai_1793725440448-1280\.webp" \/>/
    );
    assert.match(html, /"@type":"SoftwareSourceCode"/);
    assert.match(html, /"name":"SkillSync AI 4\.0"/);
  });

  it('maps /case-study/aethergrid, /case-study/nexora-v3, and /case-study/quizverse-nexus accurately and excludes removed slugs', () => {
    const aetherHtml = renderSeo('/case-study/aethergrid');
    assert.match(aetherHtml, /<title>AETHERGRID — Case Study \| Shubham Bansal<\/title>/);
    assert.match(aetherHtml, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/case-study\/aethergrid" \/>/);
    assert.match(aetherHtml, /project_aethergrid-1280\.webp/);

    const nexoraHtml = renderSeo('/case-study/nexora-v3');
    assert.match(nexoraHtml, /<title>NEXORA V3 — Case Study \| Shubham Bansal<\/title>/);
    assert.match(nexoraHtml, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/case-study\/nexora-v3" \/>/);
    assert.match(nexoraHtml, /project_nexora_v3-1280\.webp/);

    const quizHtml = renderSeo('/case-study/quizverse-nexus');
    assert.match(quizHtml, /<title>QuizVerse Nexus — Case Study \| Shubham Bansal<\/title>/);
    assert.match(quizHtml, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/case-study\/quizverse-nexus" \/>/);
    assert.match(quizHtml, /project_quizverse_nexus-1280\.webp/);

    for (const removedPath of [
      '/work/hrms-system',
      '/case-study/hrms-system',
      '/case-study/simple-ecommerce-store',
      '/case-study/project-management-tool',
    ]) {
      const removedHtml = renderSeo(removedPath);
      assert.doesNotMatch(removedHtml, /— Case Study \|/);
      assert.match(removedHtml, /<meta property="og:image" content="https:\/\/shubhambansal\.example\/og-image\.png" \/>/);
    }
  });

  it('supports ?project= fallback canonicalized to /work/:id', () => {
    const html = renderSeo('/', 'tracenest');
    assert.match(html, /<link rel="canonical" href="https:\/\/shubhambansal\.example\/work\/tracenest" \/>/);
    assert.match(html, /<title>TRACENEST — Case Study \| Shubham Bansal<\/title>/);
  });

  it('falls back to /og-image.png when project image is empty or missing', () => {
    assert.equal(resolveOgImageUrl('', BASE_URL), `${BASE_URL}/og-image.png`);
    assert.equal(resolveOgImageUrl(undefined, `${BASE_URL}/`), `${BASE_URL}/og-image.png`);
    assert.equal(
      resolveOgImageUrl('https://cdn.example.com/shot.png', BASE_URL),
      'https://cdn.example.com/shot.png'
    );

    const html = injectRouteSeoHtml(TEMPLATE_HTML, {
      reqPath: '/case-study/no-image-demo',
      baseUrl: BASE_URL,
      personName: 'Shubham Bansal',
      projects: [
        {
          id: 'no-image-demo',
          title: 'Demo App',
          tagline: 'Tagline',
          description: 'No image yet',
          technologies: ['TypeScript'],
        },
      ],
    });
    assert.match(html, /<meta property="og:image" content="https:\/\/shubhambansal\.example\/og-image\.png" \/>/);
  });

  it('escapes HTML attributes and prevents </script> injection inside JSON-LD', () => {
    assert.equal(escapeAttr('a & "b" <c>'), 'a &amp; &quot;b&quot; &lt;c&gt;');

    const html = injectRouteSeoHtml(TEMPLATE_HTML, {
      reqPath: '/case-study/xss-check',
      baseUrl: BASE_URL,
      personName: 'Shubham Bansal',
      projects: [
        {
          id: 'xss-check',
          title: 'Proj "X" <script>alert(1)</script> $&',
          tagline: 'Fast & "Safe"',
          description: 'Breaks </script><img src=x onerror=1>',
          technologies: ['React'],
        },
      ],
    });
    assert.match(html, /<title>Proj &quot;X&quot; &lt;script&gt;alert\(1\)&lt;\/script&gt; \$&amp; — Case Study \| Shubham Bansal<\/title>/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.doesNotMatch(html, /<\/script><img src=x/);
    assert.match(html, /\\u003c\/script>/);
  });
});
