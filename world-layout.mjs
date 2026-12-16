// The play floor and the street use one vertical datum so the factory sits on
// the pavement without changing player or camera scale.
export const floor = Object.freeze({
  centerY: -0.32,
  factoryThickness: 0.45,
  sideRoomThickness: 0.49,
});

export const street = Object.freeze({
  y: -0.66,
  sidewalkCenterY: 0,
  sidewalkThickness: 0.24,
  skylineBaseHeight: 2.75,
  skylineStepHeight: 0.28,
  busScale: Object.freeze([2.9, 2.85, 2.78]),
  carScale: Object.freeze([2.63, 1.96, 2.2]),
});
