import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.apexdeclutter.app',
  appName: 'Apex Declutter and Order',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
