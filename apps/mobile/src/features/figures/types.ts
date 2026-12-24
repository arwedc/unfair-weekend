import type { FigureColor } from '../../theme/figure-palette';

/** Eine gefärbte Fläche. Der Pfad liegt im Raster der Figur (`width` × `height`). */
export interface FigureShape {
  d: string;
  fill: FigureColor;
}

/** Eine Ebene der Figur: der Körper oder ein bewegliches Teil wie der winkende Arm. */
export interface FigureLayer {
  part: string;
  /** Drehpunkt des Teils, im Raster der Figur. */
  pivot?: readonly number[];
  /** Umriss aller Flächen in einem Pfad, für den versetzten Schatten. */
  ghost: string;
  shapes: readonly FigureShape[];
}

export interface FigureData {
  /** Raster für das Layout. Köpfe, Hände und Schatten dürfen darüber hinausragen. */
  width: number;
  height: number;
  /** Tatsächlicher Platz aller Flächen samt Schatten: x, y, Breite, Höhe. */
  bounds: readonly number[];
  /** Versatz des Schattens nach rechts oben. */
  ghostOffset: readonly number[];
  /** Farbige Fläche hinter der Figur. */
  plane?: string;
  /** Von hinten nach vorn. */
  layers: readonly FigureLayer[];
}
