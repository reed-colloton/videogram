import { demo, type Deck } from './deck.ts';

const eclipse: Deck = {
  title: 'What causes a solar eclipse?',
  slides: [
    {
      eyebrow: 'SUN, MOON AND EARTH',
      title: 'A shadow in broad daylight',
      body: 'A solar eclipse happens when the Moon passes between the Sun and Earth.',
      points: ['New Moon', 'Alignment', 'A moving shadow'],
      narration:
        'Hold your thumb at arm’s length, and you can hide a building behind it. During a solar eclipse, the Moon does something similar. It passes between us and the Sun, casting a shadow that sweeps across Earth.',
    },
    {
      eyebrow: 'APPARENT SIZE',
      title: 'A remarkable coincidence',
      body: 'The Moon and the Sun look almost the same size in our sky.',
      points: [
        'A much larger Sun',
        'A much closer Moon',
        'Similar apparent sizes',
      ],
      narration:
        'The Sun is about four hundred times wider than the Moon. It’s also about four hundred times farther away. So from here, the two disks look nearly equal in size. Sometimes the Moon can cover the entire bright face of the Sun.',
    },
    {
      eyebrow: 'THE ORBIT',
      title: 'Why not every month?',
      body: 'The Moon’s orbit tilts by about five degrees relative to Earth’s path around the Sun.',
      points: ['Tilted orbit', 'Two crossing points', 'Timing matters'],
      narration:
        'At every new moon, the Moon passes roughly between Earth and the Sun. But its orbit is tilted. Most months its shadow misses us, passing above or below Earth. An eclipse needs a new moon near a crossing of the two orbital planes.',
    },
    {
      eyebrow: 'ON THE GROUND',
      title: 'One event, many views',
      body: 'Where you stand in the shadow determines how much of the Sun disappears.',
      points: ['Central shadow', 'Partial shadow', 'Solar viewing protection'],
      narration:
        'During a total eclipse, people in a narrow strip see the Sun’s bright face disappear. Farther out, the Moon takes just a bite out of the Sun. Always use proper solar viewing protection whenever any part of the bright Sun is visible.',
    },
  ],
};

const waves: Deck = {
  title: 'Why do ocean waves break?',
  slides: [
    {
      eyebrow: 'FROM WIND TO WATER',
      title: 'Energy on the move',
      body: 'A wave can cross an ocean while most of the water stays close to home.',
      points: ['Wind', 'Energy transfer', 'Moving wave'],
      narration:
        'Watch a buoy as waves roll past. It bobs up and down, but it doesn’t race to shore. Wind has put energy into the water, and that energy can travel a long way. So what changes when the wave reaches the beach?',
    },
    {
      eyebrow: 'BELOW THE SURFACE',
      title: 'The seabed comes into play',
      body: 'As the water gets shallower, the seabed starts to affect the motion of the wave.',
      points: ['Deep water', 'Circular motion', 'Shallow water'],
      narration:
        'In deep water, the water beneath a passing wave moves in nearly circular paths. That movement gets smaller with depth. As the seafloor rises, it restricts the vertical motion near the bottom, flattening those circles into ovals. The wave begins to slow down.',
    },
    {
      eyebrow: 'NEAR THE SHORE',
      title: 'The crests bunch up',
      body: 'With less distance between crests and more height, the wave becomes steeper.',
      points: ['Lower speed', 'Shorter wavelength', 'Steeper face'],
      narration:
        'Imagine a line of runners reaching a patch of sand. The leaders slow down first, and the gaps close. In a similar way, the distance between wave crests shrinks. In shallow water, the wave also grows taller as its energy gets concentrated.',
    },
    {
      eyebrow: 'THE BREAK',
      title: 'Gravity takes over',
      body: 'The crest spills or plunges forward, trapping air and making white foam.',
      points: ['Unstable crest', 'Tumbling water', 'Foam and bubbles'],
      narration:
        'Eventually the wave gets too steep to hold its shape. Water near the crest rushes forward and tumbles down the face. A gently sloping beach often gives a slow, foamy spill. A steeper seabed can give surfers that spectacular curling wall of water.',
    },
  ],
};

export const examples = {
  eclipse: { deck: eclipse, topic: 'Astronomy', seconds: 54 },
  waves: { deck: waves, topic: 'Ocean science', seconds: 65 },
  internet: { deck: demo, topic: 'Technology', seconds: 76 },
};
export type ExampleId = keyof typeof examples;
export const exampleIds = Object.keys(examples) as ExampleId[];

export function exampleAudio(id: ExampleId, index: number, narration: string) {
  if (narration !== examples[id].deck.slides[index]?.narration) return;
  const prefix = id === 'internet' ? 'slide' : id;
  return `/demo/${prefix}-${index + 1}.mp3`;
}
