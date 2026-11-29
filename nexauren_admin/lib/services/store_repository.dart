import 'package:cloud_firestore/cloud_firestore.dart';

bool _isFirstPartyApkUrl(Uri uri) {
  if (uri.scheme != 'https:' || !uri.path.toLowerCase().endsWith('.apk')) return false;
  final host = uri.host.toLowerCase();
  final ownDomain = host == 'nexaurenstory.com' || host == 'www.nexaurenstory.com';
  final githubRelease = host == 'github.com'
      && uri.pathSegments.isNotEmpty
      && uri.pathSegments.first.toLowerCase() == 'nexauren1'
      && uri.path.toLowerCase().contains('/releases/download/');
  final firebaseStorage = host == 'firebasestorage.googleapis.com'
      || host.endsWith('.firebasestorage.app')
      || host.endsWith('.appspot.com');
  final blockedStore = host == 'apkpure.com' || host.endsWith('.apkpure.com');
  return !blockedStore && (ownDomain || githubRelease || firebaseStorage);
}

class StoreApp {
  const StoreApp({required this.id, required this.data});
  final String id;
  final Map<String, dynamic> data;

  String text(String key, [String fallback = '']) => (data[key] as String?)?.trim() ?? fallback;
  bool flag(String key) => data[key] == true;
  int number(String key) => (data[key] as num?)?.toInt() ?? 0;
  String get name => text('name', 'Aplicação sem nome');
  String get status => text('status', 'draft');
  String get latestVersion => text('latestVersion');
  String get packageId => text('packageId');
}

class StoreRepository {
  StoreRepository._();
  static final StoreRepository instance = StoreRepository._();
  final FirebaseFirestore _db = FirebaseFirestore.instance;
  CollectionReference<Map<String, dynamic>> get _apps => _db.collection('storeApps');

  Stream<List<StoreApp>> watchApps() {
    return _apps.snapshots().map((snapshot) {
      final apps = snapshot.docs.map((doc) => StoreApp(id: doc.id, data: doc.data())).toList();
      apps.sort((a, b) {
        final byOrder = a.number('sortOrder').compareTo(b.number('sortOrder'));
        return byOrder != 0 ? byOrder : a.name.toLowerCase().compareTo(b.name.toLowerCase());
      });
      return apps;
    });
  }

  Stream<List<QueryDocumentSnapshot<Map<String, dynamic>>>> watchVersions(String appId) {
    return _apps.doc(appId).collection('versions').snapshots().map((snapshot) {
      final versions = snapshot.docs.toList();
      versions.sort((a, b) => ((b.data()['versionCode'] as num?) ?? 0).compareTo((a.data()['versionCode'] as num?) ?? 0));
      return versions;
    });
  }

  Future<int> importMissingInitialApps() async {
    final existing = await _apps.get();
    final existingIds = existing.docs.map((doc) => doc.id).toSet();
    final seeds = <Map<String, dynamic>>[
      {'id':'image-tools','slug':'image-tools','name':'Image Tools: Edit & Resize','shortDescription':'Ferramentas de imagem para o dia a dia.','description':'Redimensiona, comprime, converte e prepara imagens no Android.','packageId':'com.nexauren.imagetools','category':'Imagem e produtividade','iconText':'IT','latestVersion':'1.21.0','minimumAndroid':'Android 10+','downloadUrl':'','sortOrder':1,'featured':true},
      {'id':'pdf-max','slug':'pdf-max','name':'PDF Max: PDF Editor, Reader & Converter','shortDescription':'Lê e organiza documentos PDF no Android.','description':'Ferramentas para ler, organizar, editar, comprimir e converter documentos PDF.','packageId':'com.nexauren.pdfmax','category':'Documentos','iconText':'PDF','latestVersion':'','minimumAndroid':'Android','downloadUrl':'','sortOrder':2,'featured':true},
      {'id':'qr-studio','slug':'qr-studio','name':'QR Studio','shortDescription':'Cria e lê códigos QR e códigos de barras.','description':'Cria, personaliza, lê, organiza e partilha códigos QR e códigos de barras.','packageId':'com.nexauren.qr_studio','category':'Produtividade','iconText':'QR','latestVersion':'','minimumAndroid':'Android','downloadUrl':'','sortOrder':3,'featured':true},
      {'id':'archiver','slug':'archiver','name':'Archiver','shortDescription':'Mantém ficheiros compactados organizados.','description':'Gestão de arquivos compactados para manter documentos e ficheiros organizados.','packageId':'com.nexauren.archiver','category':'Ficheiros','iconText':'A','latestVersion':'','minimumAndroid':'Android','downloadUrl':'','sortOrder':4,'featured':false},
      {'id':'music-player','slug':'music-player','name':'Music Player','shortDescription':'Ouve e organiza música no teu dispositivo.','description':'Leitor de música para ouvir e organizar ficheiros de áudio no Android.','packageId':'com.nexauren.musicplayer2','category':'Áudio','iconText':'♫','latestVersion':'','minimumAndroid':'Android','downloadUrl':'','sortOrder':5,'featured':false},
    ];
    final missing = seeds.where((seed) => !existingIds.contains(seed['id'])).toList();
    if (missing.isEmpty) return 0;
    final batch = _db.batch();
    for (final seed in missing) {
      final id = seed.remove('id') as String;
      batch.set(_apps.doc(id), {...seed, 'status':'draft', 'createdAt':FieldValue.serverTimestamp(), 'updatedAt':FieldValue.serverTimestamp()});
    }
    await batch.commit();
    return missing.length;
  }

  Future<String> saveApp({String? id, required Map<String, dynamic> values}) async {
    final slug = (values['slug'] as String).trim();
    final document = _apps.doc(id?.isNotEmpty == true ? id : slug);
    final current = await document.get();
    if ((id == null || id.isEmpty) && current.exists) throw StateError('Já existe uma aplicação com este identificador. Escolhe outro slug.');
    await document.set({
      ...values, 'slug':slug, 'apkPureUrl':FieldValue.delete(), 'updatedAt':FieldValue.serverTimestamp(),
      if (!current.exists) 'createdAt':FieldValue.serverTimestamp(),
    }, SetOptions(merge:true));
    return document.id;
  }

  Future<void> addVersion(String appId, Map<String, dynamic> values) async {
    final apkUrl = (values['apkUrl'] as String? ?? '').trim();
    final apkUri = Uri.tryParse(apkUrl);
    if (apkUri == null || !_isFirstPartyApkUrl(apkUri)) {
      throw StateError('O APK deve ser um ficheiro .apk HTTPS alojado no domínio Nexauren, numa GitHub Release da conta nexauren1 ou no Firebase Storage. Links de outras lojas não são aceites.');
    }
    final code = values['versionCode'] as int;
    final reference = _apps.doc(appId).collection('versions').doc(code.toString());
    if ((await reference.get()).exists) throw StateError('Já existe uma versão com este código interno.');
    await reference.set({...values, 'status':'draft', 'createdAt':FieldValue.serverTimestamp()});
  }

  Future<void> publishVersion(String appId, String versionId) async {
    final appRef = _apps.doc(appId);
    final versionsRef = appRef.collection('versions');
    final selectedRef = versionsRef.doc(versionId);
    final selected = await selectedRef.get();
    if (!selected.exists) throw StateError('A versão selecionada já não existe.');
    final version = selected.data()!;
    final apkUrl = (version['apkUrl'] as String? ?? '').trim();
    final uri = Uri.tryParse(apkUrl);
    if (uri == null || !_isFirstPartyApkUrl(uri)) {
      throw StateError('A versão precisa de um ficheiro .apk direto alojado pela Nexauren ou numa GitHub Release da conta nexauren1. Links de outras lojas não são aceites.');
    }
    final allVersions = await versionsRef.get();
    final batch = _db.batch();
    for (final oldVersion in allVersions.docs) {
      if (oldVersion.id != versionId && oldVersion.data()['status'] == 'published') {
        batch.update(oldVersion.reference, {'status':'superseded'});
      }
    }
    batch.update(selectedRef, {'status':'published', 'publishedAt':FieldValue.serverTimestamp()});
    batch.update(appRef, {
      'status':'published', 'latestVersion':version['versionName'], 'latestVersionCode':version['versionCode'],
      'minimumAndroid':version['minimumAndroid'], 'downloadUrl':apkUrl,
      'releasePageUrl':version['releasePageUrl'] ?? '', 'updatedAt':FieldValue.serverTimestamp(),
      'publishedAt':FieldValue.serverTimestamp(),
    });
    await batch.commit();
  }

  Future<void> archiveApp(String appId) => _apps.doc(appId).update({'status':'archived', 'updatedAt':FieldValue.serverTimestamp()});
  Future<void> restoreApp(String appId) async {
    final reference = _apps.doc(appId);
    final snapshot = await reference.get();
    if (!snapshot.exists) throw StateError('A aplicação já não existe.');
    final data = snapshot.data() ?? <String, dynamic>{};
    final hasPublishedRelease = (data['downloadUrl'] as String? ?? '').trim().isNotEmpty
        && (data['latestVersion'] as String? ?? '').trim().isNotEmpty;
    await reference.update({
      'status': hasPublishedRelease ? 'published' : 'draft',
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }
}
