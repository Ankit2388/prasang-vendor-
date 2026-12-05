import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupe,
  filterMasterCuisines,
  getQuickAddCuisines,
  isStandard,
  normalize,
  parseCuisinesFromApi,
  shouldShowCustomAdd,
  splitPastedCuisines,
  toTitleCase,
} from '../cuisine-utils';

describe('toTitleCase', () => {
  it('trims, collapses whitespace, and title-cases words', () => {
    assert.equal(toTitleCase('  surti   locho '), 'Surti Locho');
    assert.equal(toTitleCase('SURTI LOCHO'), 'Surti Locho');
    assert.equal(toTitleCase('chaat & street food'), 'Chaat & Street Food');
  });

  it('returns empty string for whitespace-only input', () => {
    assert.equal(toTitleCase('   \t\n '), '');
  });
});

describe('isStandard', () => {
  it('matches master cuisines case-insensitively', () => {
    assert.equal(isStandard('North Indian'), true);
    assert.equal(isStandard('  north   indian '), true);
    assert.equal(isStandard('PURE JAIN'), true);
    assert.equal(isStandard('Chaat & Street Food'), true);
  });

  it('returns false for custom or empty cuisines', () => {
    assert.equal(isStandard('Surti Locho'), false);
    assert.equal(isStandard(''), false);
    assert.equal(isStandard('   '), false);
  });
});

describe('normalize', () => {
  it('returns canonical spelling for master cuisines regardless of case or extra spaces', () => {
    assert.equal(normalize('punjabi'), 'Punjabi');
    assert.equal(normalize('PUNJABI'), 'Punjabi');
    assert.equal(normalize('  south   indian  '), 'South Indian');
    assert.equal(normalize('chaat & street food'), 'Chaat & Street Food');
  });

  it('preserves already-selected casing to prevent duplicates', () => {
    assert.equal(normalize('surti locho', ['Surti Locho']), 'Surti Locho');
    assert.equal(normalize('SURTI   LOCHO', ['Surti Locho']), 'Surti Locho');
  });

  it('title-cases new custom cuisines', () => {
    assert.equal(normalize('surti locho', ['North Indian']), 'Surti Locho');
    assert.equal(normalize('  kathi   roll ', []), 'Kathi Roll');
  });

  it('returns empty string for empty or whitespace-only input', () => {
    assert.equal(normalize('   '), '');
  });
});

describe('dedupe', () => {
  it('dedupes case-insensitively while preserving first-seen order', () => {
    assert.deepEqual(
      dedupe(['North Indian', 'Gujarati', 'north indian', 'Chinese', 'GUJARATI']),
      ['North Indian', 'Gujarati', 'Chinese']
    );
  });

  it('ignores empty/whitespace entries and collapses spaces', () => {
    assert.deepEqual(dedupe(['', '  ', '  Surti   Locho ', 'surti locho']), [
      'Surti Locho',
    ]);
  });
});

describe('parseCuisinesFromApi', () => {
  it('handles array payloads and normalizes master spellings', () => {
    assert.deepEqual(
      parseCuisinesFromApi(['north indian', 'Gujarati', 'Surti Locho', 'NORTH INDIAN']),
      ['North Indian', 'Gujarati', 'Surti Locho']
    );
  });

  it('handles legacy comma-separated string payloads', () => {
    assert.deepEqual(
      parseCuisinesFromApi('North Indian, gujarati, Chinese, chinese, Surti Locho'),
      ['North Indian', 'Gujarati', 'Chinese', 'Surti Locho']
    );
  });

  it('handles null and undefined cleanly', () => {
    assert.deepEqual(parseCuisinesFromApi(null), []);
    assert.deepEqual(parseCuisinesFromApi(undefined), []);
  });
});

describe('filterMasterCuisines', () => {
  it('ranks prefix matches before substring matches', () => {
    const results = filterMasterCuisines('pu').map((c) => c.label);
    assert.deepEqual(results, ['Punjabi', 'Pure Jain']);
  });

  it('places prefix match ahead of contains match', () => {
    const results = filterMasterCuisines('ra').map((c) => c.label);
    assert.deepEqual(results, ['Rajasthani', 'Gujarati', 'Swaminarayan']);
  });
});

describe('shouldShowCustomAdd', () => {
  it('returns true for partial or novel non-empty queries not matching master or selected', () => {
    assert.equal(shouldShowCustomAdd('Pu', ['North Indian']), true);
    assert.equal(shouldShowCustomAdd('Surti Locho', ['North Indian']), true);
  });

  it('returns false when query matches master item or already-selected item exactly', () => {
    assert.equal(shouldShowCustomAdd('punjabi', []), false);
    assert.equal(shouldShowCustomAdd('PUNJABI', []), false);
    assert.equal(shouldShowCustomAdd('surti locho', ['Surti Locho']), false);
    assert.equal(shouldShowCustomAdd('   ', []), false);
  });
});

describe('getQuickAddCuisines', () => {
  it('returns initial 4 quick-add pills and backfills when one is selected', () => {
    assert.deepEqual(getQuickAddCuisines(['North Indian', 'Gujarati', 'Chinese']), [
      'Punjabi',
      'Kathiyawadi',
      'South Indian',
      'Pure Jain',
    ]);

    assert.deepEqual(
      getQuickAddCuisines(['North Indian', 'Gujarati', 'Chinese', 'Punjabi']),
      ['Kathiyawadi', 'South Indian', 'Pure Jain', 'Rajasthani']
    );
  });
});

describe('splitPastedCuisines', () => {
  it('splits comma-separated pasted input and drops blanks', () => {
    assert.deepEqual(splitPastedCuisines('Punjabi, , Surti Locho,  '), [
      'Punjabi',
      'Surti Locho',
    ]);
  });
});
