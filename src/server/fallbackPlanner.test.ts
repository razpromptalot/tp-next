import { describe, expect, it } from 'vitest';

import { createEmptyProject } from '../shared/planning';
import { runFallbackPlanner } from './fallbackPlanner';

describe('fallback planner', () => {
  it('creates a two week plan', () => {
    const response = runFallbackPlanner('Skapa en 2-veckors plan för sjukhusrenovering i Stockholm.', createEmptyProject());
    expect(response.mode).toBe('fallback');
    expect(response.project.stages).toHaveLength(3);
    expect(response.project.timezone).toBe('Europe/Stockholm');
  });

  it('breaks down a matching activity into hourly children', () => {
    const created = runFallbackPlanner('Skapa en 2-veckors plan för sjukhusrenovering i Stockholm.', createEmptyProject());
    const response = runFallbackPlanner('Bryt ner aktivitet "MEP-samordning" till timnivå.', created.project);
    const productionStage = response.project.stages.find((stage) => stage.name === 'Produktion');
    const activity = productionStage?.activities.find((item) => item.name === 'MEP-samordning');
    expect(activity?.children.length).toBeGreaterThan(0);
  });

  it('moves an activity into a different timezone', () => {
    const created = runFallbackPlanner('Skapa en 2-veckors plan för sjukhusrenovering i Stockholm.', createEmptyProject());
    const response = runFallbackPlanner(
      'Flytta aktivitet "MEP-samordning" till 2026-03-18 08:00 i America/New_York.',
      created.project,
    );
    const productionStage = response.project.stages.find((stage) => stage.name === 'Produktion');
    const activity = productionStage?.activities.find((item) => item.name === 'MEP-samordning');
    expect(activity?.timezone).toBe('America/New_York');
    expect(activity?.startUtc).toBe('2026-03-18T12:00:00.000Z');
  });
});

