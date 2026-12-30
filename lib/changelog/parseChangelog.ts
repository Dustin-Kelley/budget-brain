export type ChangelogSectionKind =
  | 'features'
  | 'fixes'
  | 'other';

export type ChangelogSection = {
  title: string;
  kind: ChangelogSectionKind;
  items: string[];
};

export type ChangelogRelease = {
  version: string;
  date: string | null;
  sections: ChangelogSection[];
};

const VERSION_HEADING =
  /^## \[([^\]]+)\](?:\([^)]*\))?(?: - (\d{4}-\d{2}-\d{2}))?(?: \((\d{4}-\d{2}-\d{2})\))?/;
const SECTION_HEADING = /^### (.+)$/;
const LIST_ITEM = /^[*-]\s+(.+)$/;

function sectionKind(title: string): ChangelogSectionKind {
  const normalized = title.trim().toLowerCase();
  if (normalized === 'features' || normalized === 'feature') {
    return 'features';
  }
  if (
    normalized === 'bug fixes' ||
    normalized === 'fixes' ||
    normalized === 'fix' ||
    normalized === 'bug fix'
  ) {
    return 'fixes';
  }
  return 'other';
}

function displaySectionTitle(kind: ChangelogSectionKind, raw: string): string {
  if (kind === 'features') {
    return 'Features';
  }
  if (kind === 'fixes') {
    return 'Fixes';
  }
  return raw.trim();
}

/** Strip release-please / conventional-changelog link noise for end-user copy. */
export function stripChangelogItemMarkdown(input: string): string {
  let text = input.trim();
  text = text.replace(/\s*\(\[[^\]]*]\([^)]*\)\)\s*$/, '');
  text = text.replace(/\s*\[[^\]]*]\([^)]*\)\s*$/, '');
  text = text.replace(/\s*\([a-f0-9]{7,40}\)\s*$/i, '');
  text = text.replace(/\s*#\d+\s*$/, '');
  return text.trim();
}

export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let current: ChangelogRelease | null = null;
  let currentSection: ChangelogSection | null = null;

  for (const line of markdown.split(/\r?\n/)) {
    const versionMatch = line.match(VERSION_HEADING);
    if (versionMatch) {
      current = {
        version: versionMatch[1]!.trim(),
        date: versionMatch[2] ?? versionMatch[3] ?? null,
        sections: [],
      };
      releases.push(current);
      currentSection = null;
      continue;
    }

    if (!current) {
      continue;
    }

    const sectionMatch = line.match(SECTION_HEADING);
    if (sectionMatch?.[1]) {
      const rawTitle = sectionMatch[1];
      const kind = sectionKind(rawTitle);
      currentSection = {
        title: displaySectionTitle(kind, rawTitle),
        kind,
        items: [],
      };
      current.sections.push(currentSection);
      continue;
    }

    const itemMatch = line.match(LIST_ITEM);
    if (itemMatch?.[1] && currentSection) {
      const cleaned = stripChangelogItemMarkdown(itemMatch[1]);
      if (cleaned) {
        currentSection.items.push(cleaned);
      }
    }
  }

  return releases;
}