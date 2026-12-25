/**
 * Deterministic one-page, ATS-friendly, text-selectable PDF generator.
 * Reads directly from src/data/portfolioData.ts with exact computed byte offsets
 * in the PDF xref table so every PDF reader validates it cleanly.
 *
 * Run: npx tsx scripts/generate-resume-pdf.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  PERSONAL_INFO,
  EDUCATION,
  EXPERIENCES,
  CERTIFICATIONS,
  PROJECTS,
  SKILL_CATEGORIES,
} from '../src/data/portfolioData';

function pdfEscape(input: string): string {
  return input
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2022|\u00b7/g, '|')
    .replace(/\u2019|\u2018/g, "'")
    .replace(/\u201c|\u201d/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text: string, maxChars: number): string[] {
  const words = pdfEscape(text).split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildResumePdf(): Buffer {
  // US Letter: 612 x 792 pt
  const pageWidth = 612;
  const pageHeight = 792;
  const marginX = 42;
  let y = pageHeight - 38;

  const ops: string[] = [];

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    size: number,
    font: 'F1' | 'F2' = 'F1',
    rgb: [number, number, number] = [0.1, 0.13, 0.19]
  ) => {
    ops.push(`BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(2)} ${yPos.toFixed(2)} Tm (${pdfEscape(text)}) Tj ET`);
  };

  const drawLine = (x1: number, yPos: number, x2: number, rgb: [number, number, number] = [0.78, 0.82, 0.88], width = 0.75) => {
    ops.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} RG ${width} w ${x1.toFixed(2)} ${yPos.toFixed(2)} m ${x2.toFixed(2)} ${yPos.toFixed(2)} l S`);
  };

  const sectionHeader = (title: string) => {
    y -= 8;
    drawText(title.toUpperCase(), marginX, y, 8.5, 'F2', [0.22, 0.24, 0.62]);
    y -= 3;
    drawLine(marginX, y, pageWidth - marginX, [0.22, 0.24, 0.62], 0.75);
    y -= 10;
  };

  // Header
  drawText(PERSONAL_INFO.name, marginX, y, 20, 'F2', [0.06, 0.09, 0.16]);
  y -= 14;
  drawText(PERSONAL_INFO.role, marginX, y, 9.8, 'F1', [0.22, 0.24, 0.62]);
  y -= 12;
  drawText(
    `${PERSONAL_INFO.location} | ${PERSONAL_INFO.email} | github.com/SHUBHAMBANSAL58`,
    marginX,
    y,
    8.1,
    'F1',
    [0.3, 0.35, 0.43]
  );
  y -= 10;
  drawText(
    `linkedin.com/in/shubham-bansal-600099424 | skills.google/public_profiles/ce4bcd61-6585-4179-bb76-dc4781eb64fc`,
    marginX,
    y,
    7.6,
    'F1',
    [0.35, 0.4, 0.49]
  );
  y -= 6;
  drawLine(marginX, y, pageWidth - marginX, [0.78, 0.82, 0.88], 0.75);

  // Summary
  sectionHeader('Summary');
  for (const line of wrapText(PERSONAL_INFO.bio, 108)) {
    drawText(line, marginX, y, 8.4, 'F1', [0.15, 0.2, 0.27]);
    y -= 10.6;
  }

  // Education
  sectionHeader('Education');
  for (const ed of EDUCATION) {
    const label = ed.affiliation ? `${ed.institution} (${ed.affiliation})` : ed.institution;
    drawText(ed.degree, marginX, y, 8.5, 'F2', [0.08, 0.11, 0.18]);
    drawText(ed.period, pageWidth - marginX - 58, y, 7.8, 'F1', [0.35, 0.4, 0.49]);
    y -= 9.5;
    const detail = ed.score ? `${label} | ${ed.status} | Score: ${ed.score}` : `${label} | ${ed.status}`;
    drawText(detail, marginX, y, 7.7, 'F1', [0.28, 0.33, 0.42]);
    y -= 10.5;
  }

  // Skills
  sectionHeader('Technical Skills');
  for (const cat of SKILL_CATEGORIES) {
    const names = cat.skills.map((s) => s.name).join(', ');
    const fullLine = `${cat.title}: ${names}`;
    const wrapped = wrapText(fullLine, 114);
    for (const line of wrapped) {
      drawText(line, marginX, y, 7.8, 'F1', [0.15, 0.2, 0.27]);
      y -= 9.4;
    }
  }

  // Experience
  sectionHeader('Experience & Leadership');
  for (const exp of EXPERIENCES) {
    drawText(`${exp.role} - ${exp.organization}`, marginX, y, 8.6, 'F2', [0.08, 0.11, 0.18]);
    drawText(exp.period, pageWidth - marginX - 96, y, 7.6, 'F1', [0.35, 0.4, 0.49]);
    y -= 10.0;
    for (const bullet of exp.responsibilities.slice(0, 2)) {
      for (const line of wrapText(`- ${bullet}`, 112)) {
        drawText(line, marginX + 6, y, 7.8, 'F1', [0.2, 0.25, 0.33]);
        y -= 9.5;
      }
    }
    y -= 4.0;
  }

  // Selected Projects
  sectionHeader('Selected Projects');
  for (const proj of PROJECTS.slice(0, 6)) {
    const stack = proj.technologies.slice(0, 5).join(', ');
    drawText(`${proj.title}`, marginX, y, 8.4, 'F2', [0.08, 0.11, 0.18]);
    drawText(proj.dateCompleted || '2026', pageWidth - marginX - 42, y, 7.5, 'F1', [0.35, 0.4, 0.49]);
    y -= 9.2;
    for (const line of wrapText(`${proj.tagline} | Tech: ${stack}`, 114)) {
      drawText(line, marginX + 6, y, 7.6, 'F1', [0.2, 0.25, 0.33]);
      y -= 9.0;
    }
    y -= 2.0;
  }

  // Certifications
  sectionHeader('Certifications');
  for (const cert of CERTIFICATIONS) {
    const line = `- ${cert.title} (${cert.issuer})${cert.verificationUrl ? ' - Verified Credential' : ''}`;
    for (const w of wrapText(line, 114)) {
      drawText(w, marginX + 4, y, 7.7, 'F1', [0.2, 0.25, 0.33]);
      y -= 9.2;
    }
  }

  // Subtle footer line
  drawLine(marginX, 34, pageWidth - marginX, [0.85, 0.88, 0.92], 0.5);
  drawText(
    `${PERSONAL_INFO.name} | ${PERSONAL_INFO.email} | github.com/SHUBHAMBANSAL58`,
    marginX,
    22,
    7.0,
    'F1',
    [0.45, 0.5, 0.58]
  );

  const streamContent = ops.join('\n');
  const streamBytes = Buffer.byteLength(streamContent, 'utf8');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let cursor = Buffer.byteLength(header, 'utf8');

  for (const obj of objects) {
    offsets.push(cursor);
    parts.push(obj);
    cursor += Buffer.byteLength(obj, 'utf8');
  }

  const xrefOffset = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(xref, trailer);

  const pdfBuffer = Buffer.from(parts.join(''), 'utf8');

  // Strict self-check: verify every recorded xref byte offset points to "<n> 0 obj"
  for (let i = 1; i <= objects.length; i++) {
    const slice = pdfBuffer.subarray(offsets[i], offsets[i] + 10).toString('utf8');
    if (!slice.startsWith(`${i} 0 obj`)) {
      throw new Error(`Invalid xref offset for object ${i}: found "${slice}"`);
    }
  }
  if (y < 42) {
    throw new Error(`Resume PDF overflowed single page! Final y=${y.toFixed(1)} (must be >= 42)`);
  }

  console.log(`Generated single-page resume PDF: y_bottom=${y.toFixed(1)}pt, bytes=${pdfBuffer.byteLength}, objects=${objects.length}`);
  return pdfBuffer;
}

const outPath = path.resolve(process.cwd(), 'public', 'Shubham_Bansal_Resume.pdf');
const pdf = buildResumePdf();
fs.writeFileSync(outPath, pdf);
console.log(`Wrote ${outPath}`);
