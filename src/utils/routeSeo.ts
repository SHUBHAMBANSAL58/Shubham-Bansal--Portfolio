export interface RouteSeoProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image?: string;
  githubUrl?: string;
  primaryTechnologies?: string[];
  technologies: string[];
}

export interface RouteSeoInput {
  reqPath: string;
  queryProject?: string;
  baseUrl: string;
  projects: RouteSeoProject[];
  personName: string;
}

export function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function resolveOgImageUrl(image: string | undefined, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  if (!image || !image.trim()) {
    return `${cleanBase}/og-image.png`;
  }
  const trimmed = image.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const webpCandidate = trimmed.replace(
    /^(\/assets\/images\/project_[a-zA-Z0-9_-]+)\.jpg$/,
    '$1-1280.webp'
  );
  return `${cleanBase}${webpCandidate.startsWith('/') ? '' : '/'}${webpCandidate}`;
}

export function injectRouteSeoHtml(html: string, input: RouteSeoInput): string {
  const baseUrl = input.baseUrl.replace(/\/$/, '');
  const reqPath = input.reqPath === '/' || !input.reqPath ? '/' : input.reqPath.replace(/\/$/, '');
  let canonical = `${baseUrl}${reqPath}`;
  let title = `${input.personName} | Full Stack Developer Portfolio`;
  let description = `Portfolio of ${input.personName}, a Computer Science Engineering student and Full Stack Developer building React, TypeScript, Node.js, and AI web applications.`;
  let ogImage = `${baseUrl}/og-image.png`;
  let extraJsonLd = '';

  const caseStudyMatch = reqPath.match(/^\/case-study\/([a-z0-9-]+)$/i);
  const workMatch = reqPath.match(/^\/work\/([a-z0-9-]+)$/i);
  const projectParam = typeof input.queryProject === 'string' ? input.queryProject.trim() : '';

  const matchedProject = caseStudyMatch
    ? input.projects.find((p) => p.id.toLowerCase() === caseStudyMatch[1].toLowerCase())
    : workMatch
      ? input.projects.find((p) => p.id.toLowerCase() === workMatch[1].toLowerCase())
      : projectParam
        ? input.projects.find((p) => p.id.toLowerCase() === projectParam.toLowerCase())
        : undefined;

  if (matchedProject) {
    canonical = caseStudyMatch
      ? `${baseUrl}/case-study/${matchedProject.id}`
      : `${baseUrl}/work/${matchedProject.id}`;
    title = `${matchedProject.title} — Case Study | ${input.personName}`;
    description = `${matchedProject.tagline}. ${matchedProject.description}`.slice(0, 160);
    ogImage = resolveOgImageUrl(matchedProject.image, baseUrl);

    const schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: matchedProject.title,
      description: matchedProject.description,
      url: canonical,
      codeRepository: matchedProject.githubUrl,
      programmingLanguage:
        matchedProject.primaryTechnologies && matchedProject.primaryTechnologies.length > 0
          ? matchedProject.primaryTechnologies
          : matchedProject.technologies.slice(0, 3),
      author: { '@type': 'Person', name: input.personName },
    };
    extraJsonLd = `<script type="application/ld+json">${JSON.stringify(schemaObj).replace(/</g, '\\u003c')}</script>`;
  } else if (reqPath === '/privacy-policy') {
    title = `Privacy Policy | ${input.personName}`;
    description = `Privacy policy covering data handling, contact inquiries, browser storage, and owner-only integrations on ${input.personName}'s portfolio.`;
  }

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeAttr(title)}</title>`)
    .replace('<!-- CANONICAL_PLACEHOLDER -->', () => `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, () => `<meta name="description" content="${escapeAttr(description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, () => `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, () => `<meta property="og:title" content="${escapeAttr(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, () => `<meta property="og:description" content="${escapeAttr(description)}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, () => `<meta property="og:image" content="${escapeAttr(ogImage)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:title" content="${escapeAttr(title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:description" content="${escapeAttr(description)}" />`)
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, () => `<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`)
    .replace('</head>', () => (extraJsonLd ? `${extraJsonLd}\n  </head>` : '</head>'));
}
