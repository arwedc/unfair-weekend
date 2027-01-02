// Automatisch erzeugt von scripts/figures.ts aus den Figuren der App. Nicht von Hand ändern.
import type { StaticImageData } from 'next/image';
import type { OfferCategory } from '@repo/shared';
import ausguckSvg from './svg/ausguck.svg';
import crewSvg from './svg/crew.svg';
import gast2Svg from './svg/gast2.svg';
import gast4Svg from './svg/gast4.svg';
import gast5Svg from './svg/gast5.svg';
import gast6Svg from './svg/gast6.svg';
import griffSvg from './svg/griff.svg';
import herzSvg from './svg/herz.svg';
import hilfeSvg from './svg/hilfe.svg';
import jubelSvg from './svg/jubel.svg';
import kabelSvg from './svg/kabel.svg';
import kiepeSvg from './svg/kiepe.svg';
import kochenSvg from './svg/kochen.svg';
import kreativSvg from './svg/kreativ.svg';
import kulturSvg from './svg/kultur.svg';
import lugtSvg from './svg/lugt.svg';
import megafonSvg from './svg/megafon.svg';
import nadelSvg from './svg/nadel.svg';
import pauseSvg from './svg/pause.svg';
import sonstigesSvg from './svg/sonstiges.svg';
import sportSvg from './svg/sport.svg';
import ticketSvg from './svg/ticket.svg';
import wellnessSvg from './svg/wellness.svg';
import zeigSvg from './svg/zeig.svg';
import kiepeWinktSvg from './svg/kiepeWinkt.svg';
import stadtSvg from './svg/stadt.svg';
import horizontSvg from './svg/horizont.svg';
import silhouetteSvg from './svg/silhouette.svg';
import lambertiSvg from './svg/lamberti.svg';
import koelnerDomSvg from './svg/koelnerDom.svg';
import kiepeVollSvg from './svg/kiepeVoll.svg';
import abendSchattenSvg from './svg/abendSchatten.svg';
import abendSchattenNachtSvg from './svg/abendSchattenNacht.svg';
import abendSvg from './svg/abend.svg';
import abendVorneSvg from './svg/abendVorne.svg';
import abendDeckeSvg from './svg/abendDecke.svg';
import abendKatzeSvg from './svg/abendKatze.svg';
import abendKatzeSchlaeftSvg from './svg/abendKatzeSchlaeft.svg';
import raumPotteryBackSvg from './svg/raumPotteryBack.svg';
import raumBoulderingBackSvg from './svg/raumBoulderingBack.svg';
import raumBoulderingMatSvg from './svg/raumBoulderingMat.svg';
import raumTapasBackSvg from './svg/raumTapasBack.svg';
import raumTapasTableSvg from './svg/raumTapasTable.svg';
import raumConcertBackSvg from './svg/raumConcertBack.svg';
import raumConcertCrowdSvg from './svg/raumConcertCrowd.svg';
import raumPaddlingSkylineSvg from './svg/raumPaddlingSkyline.svg';
import raumPaddlingBankSvg from './svg/raumPaddlingBank.svg';
import raumPaddlingCanoeSvg from './svg/raumPaddlingCanoe.svg';
import raumPaddlingWavesSvg from './svg/raumPaddlingWaves.svg';
import raumPaddlingRipplesSvg from './svg/raumPaddlingRipples.svg';
import raumPaddlingDuckSvg from './svg/raumPaddlingDuck.svg';
import raumPaddlingPaddleSvg from './svg/raumPaddlingPaddle.svg';
import wareKochenSvg from './svg/wareKochen.svg';
import wareSportSvg from './svg/wareSport.svg';
import wareKreativSvg from './svg/wareKreativ.svg';
import wareWellnessSvg from './svg/wareWellness.svg';
import wareKulturSvg from './svg/wareKultur.svg';
import wareSonstigesSvg from './svg/wareSonstiges.svg';

export interface FigureData {
  image: StaticImageData;
  /** Raster für das Layout. Köpfe, Hände und Schatten ragen darüber hinaus. */
  size: readonly [number, number];
  /** Platz des Bildes in diesem Raster: links, oben, Breite, Höhe. */
  bounds: readonly [number, number, number, number];
  /** Fläche hinter der Figur, als Pfad im selben Raster. */
  plane?: string;
}

// Einzeln statt als Liste: So kommt nur in den Browser, was eine Seite wirklich zeigt.
export const ausguck: FigureData = {
  image: ausguckSvg,
  size: [300, 330],
  bounds: [7, 1, 320, 330],
  plane: 'M8 142C8 133 13 128 22 128C156 128 292 156.28 292 330L8 330Z',
};
export const crew: FigureData = {
  image: crewSvg,
  size: [360, 270],
  bounds: [7, 16, 400, 255],
  plane: 'M8 130C8 121 13 116 22 116C187.2 116 352 137.56 352 270L8 270Z',
};
export const gast2: FigureData = { image: gast2Svg, size: [92, 128], bounds: [4, 0, 95, 157] };
export const gast4: FigureData = { image: gast4Svg, size: [92, 128], bounds: [2, -14, 97, 171] };
export const gast5: FigureData = { image: gast5Svg, size: [92, 128], bounds: [3, -5, 96, 162] };
export const gast6: FigureData = { image: gast6Svg, size: [92, 128], bounds: [4, -9, 104, 166] };
export const griff: FigureData = { image: griffSvg, size: [300, 26], bounds: [32, -15, 264, 44] };
export const herz: FigureData = {
  image: herzSvg,
  size: [270, 262],
  bounds: [7, -27, 279, 296],
  plane: 'M8 106C8 97 13 92 22 92C140.4 92 262 115.8 262 262L8 262Z',
};
export const hilfe: FigureData = {
  image: hilfeSvg,
  size: [300, 276],
  bounds: [7, -1, 308, 278],
  plane: 'M8 118C8 109 13 104 22 104C130 104 242 128.08 242 276L8 276Z',
};
export const jubel: FigureData = { image: jubelSvg, size: [370, 370], bounds: [27, -4, 358, 375] };
export const kabel: FigureData = {
  image: kabelSvg,
  size: [320, 280],
  bounds: [7, 15, 333, 266],
  plane: 'M8 118C8 109 13 104 22 104C166.4 104 312 128.64 312 280L8 280Z',
};
export const kiepe: FigureData = { image: kiepeSvg, size: [420, 420], bounds: [68, -8, 332, 426] };
export const kochen: FigureData = {
  image: kochenSvg,
  size: [240, 250],
  bounds: [7, -19, 246, 270],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const kreativ: FigureData = {
  image: kreativSvg,
  size: [240, 250],
  bounds: [7, -15, 255, 266],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const kultur: FigureData = {
  image: kulturSvg,
  size: [240, 250],
  bounds: [7, -14, 255, 265],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const lugt: FigureData = { image: lugtSvg, size: [300, 134], bounds: [-3, -1, 272, 182] };
export const megafon: FigureData = {
  image: megafonSvg,
  size: [310, 276],
  bounds: [7, 8, 321, 269],
  plane: 'M8 118C8 109 13 104 22 104C140.4 104 262 128.08 262 276L8 276Z',
};
export const nadel: FigureData = { image: nadelSvg, size: [350, 400], bounds: [29, -6, 344, 405] };
export const pause: FigureData = {
  image: pauseSvg,
  size: [420, 260],
  bounds: [19, 5, 433, 251],
  plane: 'M20 251C20 176 96 146 176 146C300 146 404 176 404 237C404 246 399 251 390 251Z',
};
export const sonstiges: FigureData = {
  image: sonstigesSvg,
  size: [240, 250],
  bounds: [4, -35, 255, 286],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const sport: FigureData = {
  image: sportSvg,
  size: [240, 250],
  bounds: [-9, -9, 268, 260],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const ticket: FigureData = {
  image: ticketSvg,
  size: [350, 424],
  bounds: [65, 16, 288, 414],
};
export const wellness: FigureData = {
  image: wellnessSvg,
  size: [240, 250],
  bounds: [7, -37, 252, 306],
  plane: 'M8 98C8 89 13 84 22 84C112 84 232 104 232 250L8 250Z',
};
export const zeig: FigureData = { image: zeigSvg, size: [112, 150], bounds: [1, 2, 127, 166] };

/** Der Kiepenkerl winkt einmal, sobald das Bild da ist. */
export const WAVING: StaticImageData = kiepeWinktSvg;

/** Münster im Kleinen für große goldene Flächen. */
export const CITY: StaticImageData = stadtSvg;

/** Mühle, Giebel und Dom auf einem Hügel, für niedrige goldene Flächen. */
export const HORIZON: StaticImageData = horizontSvg;

/** Umrisse von Münster und Köln, lässt sich nebeneinander wiederholen. */
export const SKYLINE: StaticImageData = silhouetteSvg;

/** Türme der Startstädte, unten bündig. */
export const TOWERS = { muenster: lambertiSvg, koeln: koelnerDomSvg } as const satisfies Record<
  string,
  StaticImageData
>;

/** Die Kiepe mit allen sechs Waren. */
export const BASKET: StaticImageData = kiepeVollSvg;

/** Ein Teil einer Szene mit seinem Platz auf der Leinwand: links, oben, Breite, Höhe. */
export interface ScenePiece {
  image: StaticImageData;
  at: readonly [number, number, number, number];
}

/** Die Abendszene in Lagen. */
export const EVENING = {
  shade: { image: abendSchattenSvg, at: [0, -470, 1216, 470] },
  shadeNight: { image: abendSchattenNachtSvg, at: [0, -470, 1216, 470] },
  houses: { image: abendSvg, at: [0, -470, 1216, 470] },
  front: { image: abendVorneSvg, at: [224, -126, 950, 126] },
  blanket: { image: abendDeckeSvg, at: [128, -96, 104, 74] },
  cat: { image: abendKatzeSvg, at: [168, -156, 80, 89] },
  catAsleep: { image: abendKatzeSchlaeftSvg, at: [104, -96, 80, 45] },
} as const satisfies Record<string, ScenePiece>;

/** Die Räume hinter der Ladentür, jeder in Lagen. */
export const ROOMS = {
  pottery: { back: { image: raumPotteryBackSvg, at: [-140, -438, 849, 438] } },
  bouldering: {
    back: { image: raumBoulderingBackSvg, at: [-140, -431, 849, 431] },
    mat: { image: raumBoulderingMatSvg, at: [190, -54, 244, 32] },
  },
  tapas: {
    back: { image: raumTapasBackSvg, at: [-140, -393, 865, 393] },
    table: { image: raumTapasTableSvg, at: [-24, -176, 608, 162] },
  },
  concert: {
    back: { image: raumConcertBackSvg, at: [-140, -355, 855, 355] },
    crowd: { image: raumConcertCrowdSvg, at: [-52, -98, 290, 98] },
  },
  paddling: {
    skyline: { image: raumPaddlingSkylineSvg, at: [24, -166, 1324, 170] },
    bank: { image: raumPaddlingBankSvg, at: [0, -121, 849, 121] },
    canoe: { image: raumPaddlingCanoeSvg, at: [57, -134, 534, 106] },
    waves: { image: raumPaddlingWavesSvg, at: [-236, -63, 1056, 63] },
    ripples: { image: raumPaddlingRipplesSvg, at: [-236, -27, 1056, 27] },
    duck: { image: raumPaddlingDuckSvg, at: [-4, 26, 69, 69] },
    paddle: { image: raumPaddlingPaddleSvg, at: [-18, -103, 36, 226] },
  },
} as const satisfies Record<string, Record<string, ScenePiece>>;

/** Ware aus der Kiepe je Kategorie. */
export const GOODS: Record<OfferCategory, StaticImageData> = {
  kochen_essen: wareKochenSvg,
  sport_bewegung: wareSportSvg,
  kreativ_workshops: wareKreativSvg,
  wellness_beauty: wareWellnessSvg,
  kultur_events: wareKulturSvg,
  sonstiges: wareSonstigesSvg,
};
