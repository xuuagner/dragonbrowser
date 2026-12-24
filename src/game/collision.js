export function rectsOverlap(a, b, pad = 0) {
  return (
    a.x + pad < b.x + b.w - pad &&
    a.x + a.w - pad > b.x + pad &&
    a.y + pad < b.y + b.h - pad &&
    a.y + a.h - pad > b.y + pad
  );
}

export function dragonHitbox(dragon) {
  return {
    x: dragon.x + 10,
    y: dragon.y + 8,
    w: dragon.w - 20,
    h: dragon.h - 14,
  };
}
