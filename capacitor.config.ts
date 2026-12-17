import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gridsketch.app',
  appName: 'GridSketch',
  webDir: 'out',
  backgroundColor: '#0b0f14',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0b0f14',
    },
    SplashScreen: {
      // The web splash hides this itself the moment it mounts, so in practice
      // the native image is only up for the web boot and the animation then
      // runs uninterrupted. launchShowDuration is just a fallback cap for the
      // case where the web layer never loads — autoHide stays true so a failed
      // boot degrades to a blank app rather than a splash frozen forever.
      launchShowDuration: 2500,
      launchAutoHide: true,
      backgroundColor: '#0b0f14',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
