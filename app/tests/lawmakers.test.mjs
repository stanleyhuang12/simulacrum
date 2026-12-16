import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lawmakers, avatarAssets, matchLawmaker } from '../src/lib/lawmakers.ts';

test('each library profile has its own match across political orientations and states', () => {
    assert.equal(lawmakers.length, 30);
    for (const profile of lawmakers) {
        for (const [state, ideology] of [['Michigan', 'Very liberal'], ['Ohio', 'Very conservative']]) {
            const match = matchLawmaker({ ...profile, state, ideology, lawmaker_name: 'Custom name' });
            assert.equal(match?.id, profile.id);
        }
    }
});

test('every fully specified combination either matches exactly or returns no portrait', () => {
    const options = key => new Set(lawmakers.map(p => p[key]));
    let matched = 0;
    let missing = 0;
    for (const age of options('age')) {
        for (const gender of options('gender')) {
            for (const ethnicity of options('ethnicity')) {
                const profile = matchLawmaker({ age, gender, ethnicity });
                if (profile) {
                    assert.equal(profile.age, age);
                    assert.equal(profile.gender, gender);
                    assert.equal(profile.ethnicity, ethnicity);
                    matched++;
                } else {
                    missing++;
                }
            }
        }
    }
    assert.deepEqual({ matched, missing }, { matched: 30, missing: 78 });
});

test('only an explicit opt-out relaxes the corresponding field', () => {
    const any = 'prefer-not-to-say';
    const selected = matchLawmaker({ age: '45-54', gender: any, ethnicity: 'asian' });
    assert.equal(selected.age, '45-54');
    assert.equal(selected.ethnicity, 'asian');
    assert.equal(matchLawmaker({ age: '45-54', gender: 'female', ethnicity: any }).gender, 'female');
    assert.equal(matchLawmaker({ age: '45-54', ethnicity: 'asian' }), undefined);
    assert.equal(matchLawmaker({ age: '', gender: any, ethnicity: any }), undefined);
});

test('media paths require known profile IDs', () => {
    assert.equal(avatarAssets('../14'), null);
    assert.equal(avatarAssets(undefined), null);
    assert.deepEqual(avatarAssets('14'), {
        portrait: '/lawmakers/14/portrait.jpg',
        listening: '/lawmakers/14/listening.mp4',
        speaking: '/lawmakers/14/speaking.mp4'
    });
});
