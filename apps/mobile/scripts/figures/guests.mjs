/**
 * Gäste: kleine Büsten, eine pro Platz beim Buchen. Alle gleich groß, damit sie in einer Reihe
 * stehen. Der Körper reicht unter den Rahmen (128), damit beim Aufstehen keine Kante sichtbar wird.
 */
import { createPad, shape, SKIN } from './parts.mjs';

function bust({ skin, top, lean = 0, ...head }) {
  const pad = createPad();
  pad.neck([46, 94], [48 + lean / 2, 62], 10, skin);
  pad.add(shape('22 88, 46 79 c, 68 85, 86 104, 86 156 c, 6 156 c, 8 106'), top[0]);
  pad.detail(shape('57 81.5 c, 68 85, 86 104, 86 156 c, 62 156 c, 57 106'), top[1]);
  pad.head(52 + lean, 48, { skin, ...head });
  return { width: 92, height: 128, ghost: [9, -5], shapes: pad.shapes };
}

export const gast1 = () =>
  bust({
    skin: SKIN.light,
    top: ['coral', 'coralDeep'],
    hair: 'bun',
    hairColor: 'hairBrown',
    rotate: 5,
    lean: 2,
  });

export const gast2 = () =>
  bust({ skin: SKIN.dark, top: ['blue', 'blueDeep'], hair: 'beard', rotate: -5, lean: -2 });

export const gast3 = () =>
  bust({
    skin: SKIN.tan,
    top: ['cream', 'creamDeep'],
    hair: 'hat',
    accent: 'coral',
    accentDeep: 'coralDeep',
    rotate: 4,
  });

export const gast4 = () =>
  bust({ skin: SKIN.brown, top: ['gold', 'goldDeep'], hair: 'curly', rotate: -4 });

export const gast5 = () =>
  bust({
    skin: SKIN.tan,
    top: ['sky', 'skyDeep'],
    hair: 'hijab',
    accent: 'blue',
    accentDeep: 'blueLight',
    rotate: 3,
    lean: 2,
  });

export const gast6 = () =>
  bust({
    skin: SKIN.light,
    top: ['leaf', 'leafDeep'],
    hair: 'cap',
    hairColor: 'hairBrown',
    accent: 'gold',
    rotate: -3,
  });
