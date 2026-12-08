export type ThemeMode = 'light' | 'dark';

export interface LandmarkConfig {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  external?: boolean;
}

export interface WorldHeroConfig {
  lang: string;
  landmarks: LandmarkConfig[];
  ui: {
    rotateBridge: string;
    pauseMotion: string;
    resumeMotion: string;
    openLink: string;
    hint: string;
    fallbackNotice: string;
  };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Waypoint {
  pos: Vec3;
  pause?: number;
}
