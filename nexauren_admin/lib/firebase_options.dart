import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;

class DefaultFirebaseOptions {
  static const android = FirebaseOptions(
    apiKey: 'AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw',
    appId: '1:311732324848:android:REPLACE_WITH_ANDROID_APP_ID',
    messagingSenderId: '311732324848',
    projectId: 'nexauren-story-e8327',
    storageBucket: 'nexauren-story-e8327.firebasestorage.app',
  );

  static FirebaseOptions get currentPlatform {
    if (defaultTargetPlatform == TargetPlatform.android) return android;
    throw UnsupportedError('O Nexauren Admin foi preparado para Android.');
  }

  static bool get isConfigured => !android.appId.contains('REPLACE_WITH_ANDROID_APP_ID');
}
