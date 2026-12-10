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
