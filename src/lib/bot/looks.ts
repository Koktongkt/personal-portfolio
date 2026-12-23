export const LOOKS = ["glitch", "cat", "cursor"] as const;
export type Look = (typeof LOOKS)[number];

export const isLook = (name: string | null | undefined): name is Look => LOOKS.some((look) => look === name);
