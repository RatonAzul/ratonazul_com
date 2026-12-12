import test from 'node:test';
import assert from 'node:assert/strict';
import { getRecentlyWatchedListSize } from '../src/lib/utils/mediaTracker/utils.ts';

test('the empty current card leaves four slots for recent anime or manga', () => {
    assert.equal(getRecentlyWatchedListSize(0), 4);
});

test('each current anime or manga uses one of the five slots', () => {
    for (const count of [1, 2, 3, 4]) {
        assert.equal(getRecentlyWatchedListSize(count), 5 - count);
    }
});

import { mediaRatingColor } from '../src/lib/utils/mediaTracker/rating.ts';

test('rating colors use RT-006 thresholds on both scales', () => {
    for (const [score, expected] of [[0, 'gray'], [1, 'red'], [5, 'red'], [5.1, 'yellow'], [7.9, 'yellow'], [8, 'green'], [10, 'green']] as const) {
        assert.equal(mediaRatingColor(score), expected);
        assert.equal(mediaRatingColor(score * 10, 100), expected);
    }
    assert.equal(mediaRatingColor(null), 'gray');
});
