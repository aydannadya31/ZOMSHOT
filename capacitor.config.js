const capacitorConfig = {
  appId: 'com.zomshot.game',
  appName: 'Zomshot',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#111315',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default capacitorConfig;
