import { Difficulty } from './types';

export const APP_NAME = "Islamic Quiz — AI Session";

export const CATEGORIES = [
  "Ramadan",
  "Salah (Prayer)",
  "Zakah (Charity)",
  "Hajj (Pilgrimage)",
  "Battles & History",
  "Seerah (Life of Prophet ﷺ)",
  "Quran",
  "Angels",
  "The Hereafter (Jannah/Hell)",
  "Prophets (General)",
  "Islamic Ethics (Adab)"
];

export const QUESTION_COUNTS = [2, 5, 10, 20];

export const DEFAULT_DIFFICULTY = Difficulty.MIXED;

export const THEME = {
  primary: "teal-600",
  primaryHover: "teal-700",
  bg: "slate-50",
  card: "white",
  textMain: "slate-800",
  textSec: "slate-500"
};