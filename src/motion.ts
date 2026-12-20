/** Initial vertical velocity and gravity are in px/s and px/s². */
export function jumpHeight(seconds: number) {
  const t = Math.max(0, seconds);
  const flight = 0.39;
  const gravity = 8 * 12 / (flight * flight);
  const elapsed = t < flight ? t : t - flight;
  const duration = t < flight ? flight : flight / 3;
  return Math.max(0, gravity * elapsed * (duration - elapsed) / 2);
}
