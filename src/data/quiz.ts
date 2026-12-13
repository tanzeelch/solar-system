export interface QuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    topic: 'Cosmic Distance',
    question: 'What physical quantity does a light-year measure?',
    options: [
      'The time required for starlight to reach Earth',
      'The distance light travels in a vacuum during one Julian year',
      'The age of a star based on its luminosity',
      'The orbital period of Earth around the Milky Way',
    ],
    correctIndex: 1,
    explanation:
      'A light-year is strictly a unit of distance (~9.461 × 10¹² km) — the distance light travels in one year, not a measure of time.',
  },
  {
    id: 2,
    topic: 'Planetary Atmospheres',
    question: 'Which planet has the hottest average surface temperature in the Solar System?',
    options: ['Mercury', 'Venus', 'Mars', 'Jupiter'],
    correctIndex: 1,
    explanation:
      'Venus averages ~464 °C because its dense 96.5% carbon dioxide atmosphere traps thermal radiation in an extreme greenhouse effect.',
  },
  {
    id: 3,
    topic: 'Planetary Rotation',
    question: 'Which planet rotates on its side with an axial tilt of about 97.77°?',
    options: ['Neptune', 'Saturn', 'Uranus', 'Venus'],
    correctIndex: 2,
    explanation:
      'Uranus’s 97.77° axial tilt causes it to roll along its orbital path, producing 42-year-long polar summers and winters.',
  },
  {
    id: 4,
    topic: 'Giant Planets',
    question: 'Which planet has a bulk density lower than liquid water (0.687 g/cm³)?',
    options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'],
    correctIndex: 1,
    explanation:
      'Saturn is composed mostly of hydrogen and helium and has an average density of 0.687 g/cm³, making it less dense than water (1.0 g/cm³).',
  },
  {
    id: 5,
    topic: 'Terrestrial Worlds',
    question: 'Approximately how tall is Olympus Mons on Mars above the Martian datum?',
    options: ['8.8 km', '14.2 km', '21.9 km', '45.0 km'],
    correctIndex: 2,
    explanation:
      'Olympus Mons rises ~21.9 km above the Martian datum — roughly 2.5 times the height of Mount Everest above sea level.',
  },
  {
    id: 6,
    topic: 'Orbital Dynamics',
    question: 'Why does the Earth-to-Mars distance change dramatically over a 26-month cycle?',
    options: [
      'Mars’s orbit shrinks and expands every two years',
      'Earth and Mars orbit the Sun at different speeds and radii, alternating between opposition and conjunction',
      'Jupiter pulls Mars toward Earth every other orbit',
      'The Sun’s gravity fluctuates over the 11-year solar cycle',
    ],
    correctIndex: 1,
    explanation:
      'Earth completes an orbit in 1 year while Mars takes 1.88 years, so their separation ranges from ~55 million km near opposition to over 400 million km near conjunction.',
  },
  {
    id: 7,
    topic: 'Moons & Ocean Worlds',
    question: 'Which moon in the Solar System is larger in diameter than the planet Mercury?',
    options: ['Europa', 'Titan', 'Ganymede', 'Triton'],
    correctIndex: 2,
    explanation:
      'Jupiter’s moon Ganymede has a diameter of 5,268 km, making it larger than Mercury (4,879 km).',
  },
  {
    id: 8,
    topic: 'Solar Physics',
    question: 'Roughly what percentage of the entire Solar System’s mass is contained within the Sun?',
    options: ['74.5%', '88.2%', '95.4%', '99.86%'],
    correctIndex: 3,
    explanation:
      'The Sun holds about 99.86% of the Solar System’s total mass, with Jupiter accounting for most of the remaining 0.14%.',
  },
  {
    id: 9,
    topic: 'Ice Giants',
    question: 'How was the planet Neptune first discovered in 1846?',
    options: [
      'By mathematical prediction from gravitational perturbations in Uranus’s orbit',
      'During a total solar eclipse',
      'By Voyager 2’s flyby imaging',
      'Via radio telescope interferometry',
    ],
    correctIndex: 0,
    explanation:
      'Urbain Le Verrier and John Couch Adams independently calculated Neptune’s position by analyzing deviations in Uranus’s orbital path.',
  },
  {
    id: 10,
    topic: 'Light Travel Time',
    question: 'Approximately how long does light take to travel 1 Astronomical Unit (Sun to Earth)?',
    options: ['1.3 seconds', '8 minutes 20 seconds', '43 minutes', '4.2 hours'],
    correctIndex: 1,
    explanation:
      '1 AU (~149,597,871 km) divided by the speed of light (~299,792.5 km/s) equals ~499 seconds, or 8 minutes and 20 seconds.',
  },
];
