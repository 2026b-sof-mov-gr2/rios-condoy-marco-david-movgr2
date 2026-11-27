import { NativeScriptConfig } from '@nativescript/core';

export default {
  id: 'ec.edu.epn.campuspocket.proyecto',
  appPath: 'app',
  appResourcesPath: 'App_Resources',
  android: {
    v8Flags: '--expose_gc',
    markingMode: 'none'
  }
} as NativeScriptConfig;