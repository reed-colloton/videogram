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

const gps: Deck = {
  title: 'How does GPS find you?',
  slides: [
    {
      eyebrow: 'THE BLUE DOT',
      title: 'Your phone listens to space',
      body: 'GPS satellites broadcast where they are and when each signal left.',
      points: ['Orbiting clocks', 'Radio signals', 'Your receiver'],
      narration:
        'You’re hiking with no cell service. How can the blue dot still move on a map you downloaded? Your phone is listening to satellites. Each one broadcasts information about its orbit, along with a precise time stamp. Your phone never needs to send a message back.',
    },
    {
      eyebrow: 'SIGNAL TRAVEL TIME',
      title: 'A stopwatch for light',
      body: 'In 70 milliseconds, a radio signal travels about 21,000 kilometers.',
      points: ['Travel time', 'Speed of light', 'Distance'],
      narration:
        'Imagine a signal takes seventy thousandths of a second to reach you. Radio waves travel at about three hundred thousand kilometers per second. Multiply those numbers, and the satellite was roughly twenty-one thousand kilometers away when it sent the signal.',
    },
    {
      eyebrow: 'THE GEOMETRY',
      title: 'Where the distances agree',
      body: 'Each distance puts you on the surface of an imaginary sphere around a satellite.',
      points: ['One sphere', 'A shared circle', 'Possible locations'],
      narration:
        'Suppose the clocks agree perfectly. Knowing one distance puts you somewhere on a giant sphere. A second sphere cuts the first along a circle. A third can narrow that circle down to two points. Usually only one makes sense for a hiker on Earth.',
    },
    {
      eyebrow: 'THE FOURTH SIGNAL',
      title: 'Your clock is part of the puzzle',
      body: 'Four satellite signals let the receiver solve for three position coordinates and its clock error.',
      points: ['Position', 'Clock correction', 'Map location'],
      narration:
        'Here’s the catch. A tiny error in your phone’s clock affects every distance estimate. Even a millionth of a second means about three hundred meters. With a fourth satellite, your phone can work out its clock error and its position together. There’s your blue dot.',
    },
  ],
};

const sunglasses: Deck = {
  title: 'How do sunglasses cut glare?',
  slides: [
    {
      eyebrow: 'ON THE WATER',
      title: 'Why the lake looks silver',
      body: 'Sunlight reflecting off the surface can overwhelm the light coming from under the water.',
      points: ['Sunlight', 'Reflection', 'Glare'],
      narration:
        'You’re standing on a dock. The lake looks like a sheet of silver. Put on polarized sunglasses, and suddenly you can see rocks under the water. How did the glasses dim the reflection while letting you see what’s underneath?',
    },
    {
      eyebrow: 'POLARIZATION',
      title: 'Glare has a direction',
      body: 'Light reflected from a lake at an angle often has a strong horizontal polarization.',
      points: ['Many orientations', 'Flat surface', 'Horizontal glare'],
      narration:
        'Light is a wave. Its electric field can vibrate in different directions. In sunlight, those directions are mixed. When light bounces off a flat lake at just the right angle, much of the reflected light vibrates horizontally, parallel to the water.',
    },
    {
      eyebrow: 'THE LENS TEST',
      title: 'Give the lens a quarter turn',
      body: 'An upright polarized lens passes mostly vertically polarized light, cutting horizontal glare.',
      points: ['Hold upright', 'Rotate 90°', 'Watch the reflection'],
      narration:
        'Hold the glasses in front of you and look through one lens at the reflection. Upright, the filter blocks much of that horizontal glare. Now turn the glasses sideways. The filter turns too, and the bright reflection comes back into view.',
    },
    {
      eyebrow: 'CHOOSING A PAIR',
      title: 'Check the UV label, too',
      body: 'Look for UV400 or 100% UVA and UVB protection, even on dark or polarized lenses.',
      points: [
        'Tint dims light',
        'Polarization cuts glare',
        'UV filters protect',
      ],
      narration:
        'When you pick a pair, check three things. Tint controls how bright the world looks. Polarization cuts reflected glare. And ultraviolet protection shields your eyes from light you can’t see. Look for a label that says U V four hundred, or one hundred percent U V A and U V B protection.',
    },
  ],
};

export const examples = {
  gps: { deck: gps, topic: 'Navigation', seconds: 66 },
  sunglasses: { deck: sunglasses, topic: 'Optics', seconds: 60 },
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

export function exampleArt(id: ExampleId, index: number) {
  if (index === 0) return `/demo/${id}.webp`;
  if (id === 'gps' || id === 'sunglasses')
    return `/demo/${id}-${index + 1}.webp`;
  if (index === examples[id].deck.slides.length - 1) return `/demo/${id}.webp`;
}
