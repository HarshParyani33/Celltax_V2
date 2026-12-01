export const STORYBOOK_BACKGROUNDS = {
  investigationRoom: '/images/storybook/bg_investigation_room.png',
  carRoad: '/images/storybook/bg_scenic_car_road.png',
  scenicOverlook: '/images/storybook/bg_scenic_overlook.png',
  sunsetMeadowDate: '/images/storybook/bg_sunset_meadow_date.png',
} as const;

export const STORYBOOK_HERO_SPRITES = {
  girl: {
    detectiveHappy: '/images/storybook/girl_detective_happy.png',
    detectiveSurprised: '/images/storybook/girl_detective_surprised.png',
    promDress: '/images/storybook/girl_prom_dress.png',
  },
  boy: {
    detective: '/images/storybook/boy_detective.png',
    kneelingProposal: '/images/storybook/boy_kneeling_proposal.png',
    formalSuit: '/images/storybook/boy_formal_suit.png',
  },
  props: {
    carCruiser: '/images/storybook/car_cruiser.png',
    bouquet: '/images/storybook/bouquet_sprite.png',
  },
} as const;

export const STORYBOOK_WITNESS_SPRITES: Record<number, string> = {
  1: '/images/storybook/witness_01.png',
  2: '/images/storybook/witness_02.png',
  3: '/images/storybook/witness_03.png',
  4: '/images/storybook/witness_04.png',
  5: '/images/storybook/witness_05.png',
  6: '/images/storybook/witness_06.png',
  7: '/images/storybook/witness_07.png',
  8: '/images/storybook/witness_08.png',
};

export const ALL_STORYBOOK_PRELOAD_IMAGES: string[] = [
  STORYBOOK_BACKGROUNDS.investigationRoom,
  STORYBOOK_BACKGROUNDS.carRoad,
  STORYBOOK_BACKGROUNDS.scenicOverlook,
  STORYBOOK_BACKGROUNDS.sunsetMeadowDate,
  STORYBOOK_HERO_SPRITES.girl.detectiveHappy,
  STORYBOOK_HERO_SPRITES.girl.detectiveSurprised,
  STORYBOOK_HERO_SPRITES.girl.promDress,
  STORYBOOK_HERO_SPRITES.boy.detective,
  STORYBOOK_HERO_SPRITES.boy.kneelingProposal,
  STORYBOOK_HERO_SPRITES.boy.formalSuit,
  STORYBOOK_HERO_SPRITES.props.carCruiser,
  STORYBOOK_HERO_SPRITES.props.bouquet,
  ...Object.values(STORYBOOK_WITNESS_SPRITES),
];
