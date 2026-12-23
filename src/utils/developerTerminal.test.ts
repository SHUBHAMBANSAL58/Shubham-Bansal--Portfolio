import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTerminalCommand } from './developerTerminal';
import { getBaselinePortfolioData } from '../services/portfolioCms';

test('evaluateTerminalCommand handles safe portfolio navigation & inspection commands', () => {
  const baseline = getBaselinePortfolioData();
  const ctx = {
    profile: baseline.profile,
    projects: baseline.projects,
    skillCategories: baseline.skillCategories,
    experiences: baseline.experiences,
    education: baseline.education,
    certifications: baseline.certifications,
  };

  const helpRes = evaluateTerminalCommand('help', ctx);
  assert.ok(helpRes.lines.some((l) => l.includes('projects')));
  assert.equal(helpRes.effect.type, 'none');

  const aboutRes = evaluateTerminalCommand('about', ctx);
  assert.ok(aboutRes.lines.some((l) => l.includes(baseline.profile.name)));
  assert.deepEqual(aboutRes.effect, { type: 'navigate', href: '#about' });

  const openRes = evaluateTerminalCommand('open skillsync', ctx);
  assert.deepEqual(openRes.effect, { type: 'open_project', projectId: 'skillsync-ai' });

  const themeRes = evaluateTerminalCommand('theme', ctx);
  assert.deepEqual(themeRes.effect, { type: 'toggle_theme' });

  const lightModeRes = evaluateTerminalCommand('theme light', ctx);
  assert.deepEqual(lightModeRes.effect, { type: 'set_mode', mode: 'light' });

  const darkModeRes = evaluateTerminalCommand('theme dark', ctx);
  assert.deepEqual(darkModeRes.effect, { type: 'set_mode', mode: 'dark' });

  const shortlistEmptyRes = evaluateTerminalCommand('shortlist', ctx);
  assert.deepEqual(shortlistEmptyRes.effect, { type: 'open_shortlist' });
  assert.ok(shortlistEmptyRes.lines[0].includes('empty'));

  const shortlistPopulatedRes = evaluateTerminalCommand('saved', {
    ...ctx,
    savedProjectIds: ['skillsync-ai'],
  });
  assert.deepEqual(shortlistPopulatedRes.effect, { type: 'open_shortlist' });
  assert.ok(shortlistPopulatedRes.lines.some((l) => l.includes('SkillSync AI')));

  const compareRes = evaluateTerminalCommand('compare', ctx);
  assert.deepEqual(compareRes.effect, { type: 'open_compare' });

  const auroraThemeRes = evaluateTerminalCommand('theme aurora', ctx);
  assert.deepEqual(auroraThemeRes.effect, { type: 'set_theme', variant: 'aurora' });

  const badThemeRes = evaluateTerminalCommand('theme rainbow', ctx);
  assert.equal(badThemeRes.effect.type, 'none');
  assert.ok(badThemeRes.lines[0].includes('Unknown theme'));

  const tourRes = evaluateTerminalCommand('tour architecture', ctx);
  assert.deepEqual(tourRes.effect, { type: 'start_tour', tourId: 'architecture' });

  const deckRes = evaluateTerminalCommand('presentation', ctx);
  assert.deepEqual(deckRes.effect, { type: 'open_presentation' });

  const mapRes = evaluateTerminalCommand('map', ctx);
  assert.deepEqual(mapRes.effect, { type: 'open_map' });

  const clearRes = evaluateTerminalCommand('clear', ctx);
  assert.deepEqual(clearRes.effect, { type: 'clear' });

  const stackRes = evaluateTerminalCommand('stack', ctx);
  assert.ok(stackRes.lines[0].includes('Technology Frequency'));
  assert.ok(stackRes.lines.length >= 2);
  assert.equal(stackRes.effect.type, 'none');

  const searchRes = evaluateTerminalCommand('search react', ctx);
  assert.ok(searchRes.lines[0].includes('Matches for "react"'));
  assert.equal(searchRes.effect.type, 'none');

  const emptySearchRes = evaluateTerminalCommand('search', ctx);
  assert.ok(emptySearchRes.lines[0].includes('Usage:'));

  const linksRes = evaluateTerminalCommand('links', ctx);
  assert.ok(linksRes.lines.some((l) => l.includes('GitHub')));
  assert.equal(linksRes.effect.type, 'none');

  const statusRes = evaluateTerminalCommand('status', ctx);
  assert.ok(statusRes.lines.some((l) => l.includes('Published Projects')));
  assert.ok(statusRes.lines.some((l) => l.includes('Read-only')));
  assert.equal(statusRes.effect.type, 'none');

  const unknownRes = evaluateTerminalCommand('rm -rf /', ctx);
  assert.ok(unknownRes.lines[0].includes('Command not recognized'));
  assert.equal(unknownRes.effect.type, 'none');
});
