/**
 * Which directions the on-screen joystick presses for a knob offset (dx, dy) from its centre, in pixels.
 * Sideways needs a little push; up and down need a clearer push, so walking does not jump or crouch by accident.
 */
export function joystickKeys(dx: number, dy: number, radius: number): { left: boolean; right: boolean; up: boolean; down: boolean } {
  const x = dx / radius;
  const y = dy / radius;
  return { left: x < -0.35, right: x > 0.35, up: y < -0.6, down: y > 0.5 };
}
