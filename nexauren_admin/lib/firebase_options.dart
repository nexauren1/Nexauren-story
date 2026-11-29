import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform;

/// Firebase configuration for the Nexauren Admin Android app.
///
/// Values are taken from the project's google-services.json. These are public
/// client identifiers; authorization must remain enforced by Firebase rules.
class DefaultFirebaseOptions {
  static const android = FirebaseOptions(
    apiKey: 'AIzaSyDFIKaoskAzCYrhNjXgesoOrKzlgrqDc6A',
    appId: '1:311732324848:android:bbc143e86a2a676cdf3535',
    messagingSenderId: '311732324848',
    projectId: 'nexauren-story-e8327',
    storageBucket: 'nexauren-story-e8327.firebasestorage.app',
  );

  static FirebaseOptions get currentPlatform {
    if (defaultTargetPlatform == TargetPlatform.android) return android;
    throw UnsupportedError('O Nexauren Admin foi preparado para Android.');
  }

  static bool get isConfigured =>
      android.appId == '1:311732324848:android:bbc143e86a2a676cdf3535' &&
      android.projectId == 'nexauren-story-e8327';
}
