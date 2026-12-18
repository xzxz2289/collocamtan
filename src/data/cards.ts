import type { Flashcard } from '../types';
import { CARDS_PART_1 } from './cardsPart1';
import { CARDS_PART_2 } from './cardsPart2';
import { CARDS_PART_3 } from './cardsPart3';
import { CARDS_TABLES } from './cardsTables';
import { TOPICS } from './topics';

export { TOPICS };

export const SEED_CARDS: Flashcard[] = [
  ...CARDS_TABLES,
  ...CARDS_PART_1,
  ...CARDS_PART_2,
  ...CARDS_PART_3,
];
