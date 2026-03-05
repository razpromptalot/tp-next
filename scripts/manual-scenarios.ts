import { createEmptyProject } from '../src/shared/planning';
import { runFallbackPlanner } from '../src/server/fallbackPlanner';
import { formatInTimezone } from '../src/shared/time';

function print(title: string, lines: string[]) {
  console.log(`\n=== ${title} ===`);
  for (const line of lines) {
    console.log(line);
  }
}

let project = createEmptyProject();

const scenarioOne = runFallbackPlanner('Skapa en 2-veckors plan för hotellrenovering i Stockholm.', project);
project = scenarioOne.project;
print('Scenario 1: 2-week plan via chat', [
  scenarioOne.reply,
  `Stages: ${project.stages.length}`,
  `Timezone: ${project.timezone}`,
  `First activity: ${project.stages[0].activities[0].name}`,
]);

const scenarioTwo = runFallbackPlanner('Bryt ner aktivitet "MEP-samordning" till timnivå.', project);
project = scenarioTwo.project;
const mep = project.stages[1].activities.find((activity) => activity.name === 'MEP-samordning');
print('Scenario 2: Breakdown to hourly detail', [
  scenarioTwo.reply,
  `Children: ${mep?.children.length ?? 0}`,
  `Window: ${mep?.children.map((child) => child.name).join(' | ') ?? 'n/a'}`,
]);

const scenarioThree = runFallbackPlanner(
  'Flytta aktivitet "MEP-samordning" till 2026-03-18 08:00 i America/New_York.',
  project,
);
project = scenarioThree.project;
const moved = project.stages[1].activities.find((activity) => activity.name === 'MEP-samordning');
print('Scenario 3: Timezone move', [
  scenarioThree.reply,
  `Stored UTC: ${moved?.startUtc ?? 'n/a'}`,
  `Rendered in New York: ${moved ? formatInTimezone(moved.startUtc, 'America/New_York', 'en-US', 'long') : 'n/a'}`,
  `Rendered in Stockholm: ${moved ? formatInTimezone(moved.startUtc, 'Europe/Stockholm', 'sv-SE', 'long') : 'n/a'}`,
]);

