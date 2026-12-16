import library from './lawmakers.json' with { type: 'json' };
import type { Persona } from '../models/+utils';

export type Lawmaker = Pick<Persona, 'age' | 'gender' | 'ethnicity'> & {
    id: string;
    name: string;
};

export const lawmakers = library as Lawmaker[];

// Unspecified fields place no constraint on the match. Never substitute a
// different specified demographic, or use the topic, state, name or ideology.
export function matchLawmaker({ age, gender, ethnicity }: Record<string, string>) {
    return lawmakers.find((person) =>
        person.age === age &&
        (gender === 'prefer-not-to-say' || person.gender === gender) &&
        (ethnicity === 'prefer-not-to-say' || person.ethnicity === ethnicity)
    );
}

export function avatarAssets(id: string | undefined) {
    if (!lawmakers.some((person) => person.id === id)) return null;
    const base = `/lawmakers/${id}`;
    return {
        portrait: `${base}/portrait.jpg`,
        listening: `${base}/listening.mp4`,
        speaking: `${base}/speaking.mp4`
    };
}
