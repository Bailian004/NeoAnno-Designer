/**
 * Helper to lighten hex color (mix with white)
 * @param hex The hex color string (e.g., "#FF0000" or "FF0000")
 * @param percent The percentage to lighten (0-100)
 * @returns The lightened hex color string (e.g., "#FF8080")
 */
export const lightenColor = (hex: string, percent: number): string => {
    // Strip hash
    const num = parseInt(hex.replace('#', ''), 16);
    // Bitwise split
    let r = (num >> 16) + Math.round(255 * (percent / 100));
    let g = (num >> 8 & 0x00FF) + Math.round(255 * (percent / 100));
    let b = (num & 0x0000FF) + Math.round(255 * (percent / 100));

    // Clamp
    r = Math.min(255, r);
    g = Math.min(255, g);
    b = Math.min(255, b);

    // Reassemble
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};
