import 'dart:async';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:file_picker/file_picker.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../services/store_repository.dart';

bool _isFirstPartyApkUrl(String value) {
  final uri = Uri.tryParse(value.trim());
  if (uri == null || uri.scheme != 'https' || !uri.path.toLowerCase().endsWith('.apk')) return false;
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

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});
  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _index = 0;
  @override
  Widget build(BuildContext context) {
    final pages = [_OverviewTab(onOpenApps: () => setState(() => _index = 1)), const _ApplicationsTab(), const _HelpTab()];
    return Scaffold(
      appBar: AppBar(
        title: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Nexauren Admin', style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: -0.5)),
          Text('GESTÃO DA STORE', style: TextStyle(fontSize: 9, letterSpacing: 1.4, color: Color(0xFF7F94B7))),
        ]),
        actions: [IconButton(tooltip: 'Terminar sessão', onPressed: () => FirebaseAuth.instance.signOut(), icon: const Icon(Icons.logout_rounded)), const SizedBox(width: 6)],
      ),
      body: SafeArea(child: IndexedStack(index: _index, children: pages)),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index, onDestinationSelected: (value) => setState(() => _index = value),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.space_dashboard_outlined), selectedIcon: Icon(Icons.space_dashboard_rounded), label: 'Resumo'),
          NavigationDestination(icon: Icon(Icons.apps_rounded), label: 'Aplicações'),
          NavigationDestination(icon: Icon(Icons.help_outline_rounded), label: 'Ajuda'),
        ],
      ),
    );
  }
}

class _OverviewTab extends StatelessWidget {
  const _OverviewTab({required this.onOpenApps});
  final VoidCallback onOpenApps;

  @override
  Widget build(BuildContext context) => StreamBuilder<List<StoreApp>>(
    stream: StoreRepository.instance.watchApps(),
    builder: (context, snapshot) {
      if (snapshot.hasError) return const _ErrorPanel(message: 'Não foi possível ler o catálogo. Verifica as regras Firestore.');
      if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
      final apps = snapshot.data!;
      final published = apps.where((app) => app.status == 'published').length;
      final drafts = apps.where((app) => app.status == 'draft').length;
      final archived = apps.where((app) => app.status == 'archived').length;
      return ListView(padding: const EdgeInsets.fromLTRB(18, 12, 18, 30), children: [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(23),
            border: Border.all(color: const Color(0xFFE5EBF4)),
            boxShadow: [BoxShadow(color: const Color(0xFF193565).withValues(alpha: .06), blurRadius: 26, offset: const Offset(0, 10))],
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('CENTRO DE CONTROLO', style: TextStyle(color: Color(0xFF145BFF), fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.6)),
            const SizedBox(height: 12),
            const Text('A tua distribuição.\nSob o teu controlo.', style: TextStyle(color: Color(0xFF172541), fontSize: 26, height: 1.12, fontWeight: FontWeight.w900, letterSpacing: -1)),
            const SizedBox(height: 12),
            const Text('Gere o catálogo Nexauren, prepara novas versões e publica quando estiverem prontas.', style: TextStyle(color: Color(0xFF65738B), height: 1.5, fontSize: 12)),
            const SizedBox(height: 18),
            Wrap(spacing: 9, runSpacing: 8, children: [_HeroMetric(label:'PUBLICADAS', value:published.toString()), _HeroMetric(label:'RASCUNHOS', value:drafts.toString())]),
          ]),
        ),
        const SizedBox(height: 20),
        Text('Visão geral', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: MediaQuery.sizeOf(context).width > 650 ? 3 : 2,
          shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: 1.45,
          children: [
            _MetricCard(label:'Aplicações', value:apps.length.toString(), icon:Icons.apps_rounded, color:const Color(0xFF145BFF)),
            _MetricCard(label:'Publicadas', value:published.toString(), icon:Icons.check_circle_outline_rounded, color:const Color(0xFF12A86B)),
            _MetricCard(label:'Arquivadas', value:archived.toString(), icon:Icons.inventory_2_outlined, color:const Color(0xFFF5B900)),
          ],
        ),
        const SizedBox(height: 20),
        if (apps.isEmpty) _EmptyCatalog(onSeed: () async {
          try {
            final count = await StoreRepository.instance.importMissingInitialApps();
            if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(count.toString() + ' aplicações iniciais adicionadas.')));
          } catch (error) {
            if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Não foi possível importar: ' + error.toString())));
          }
        }),
        if (apps.isNotEmpty) Card(child: Padding(
          padding: const EdgeInsets.all(17),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [Expanded(child: Text('Aplicações recentes', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w900))), TextButton(onPressed: onOpenApps, child: const Text('Ver todas'))]),
            const SizedBox(height: 6),
            ...apps.take(3).map((app) => ListTile(
              contentPadding: EdgeInsets.zero, leading: _AppAvatar(text: app.text('iconText', 'N')),
              title: Text(app.name, maxLines: 1, overflow: TextOverflow.ellipsis),
              subtitle: Text(app.latestVersion.isEmpty ? app.status.toUpperCase() : 'Versão ' + app.latestVersion),
              trailing: _StatusPill(status: app.status),
            )),
          ]),
        )),
        const SizedBox(height: 15),
        const _ReleaseSafetyNote(),
      ]);
    },
  );
}

class _ApplicationsTab extends StatelessWidget {
  const _ApplicationsTab();
  Future<void> _importInitialApps(BuildContext context) async {
    try {
      final count = await StoreRepository.instance.importMissingInitialApps();
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(count == 0 ? 'O catálogo inicial já está completo.' : count.toString() + ' aplicações iniciais importadas.')));
    } catch (error) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Falha ao importar: ' + error.toString())));
    }
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<List<StoreApp>>(
    stream: StoreRepository.instance.watchApps(),
    builder: (context, snapshot) {
      if (snapshot.hasError) return const _ErrorPanel(message: 'Erro ao carregar aplicações. Confirma a autorização de administrador.');
      if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
      final apps = snapshot.data!;
      return Column(children: [
        Padding(padding: const EdgeInsets.fromLTRB(18, 18, 18, 10), child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('As minhas aplicações', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w900)),
            Text(apps.length.toString() + ' registos no catálogo', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
          ])),
          IconButton.filledTonal(tooltip: 'Importar aplicações existentes', onPressed: () => _importInitialApps(context), icon: const Icon(Icons.library_add_outlined)),
          FilledButton.icon(onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const AppEditorScreen())), icon: const Icon(Icons.add_rounded), label: const Text('Nova')),
        ])),
        Expanded(child: apps.isEmpty
          ? _EmptyCatalog(onSeed: () async {
              try {
                final count = await StoreRepository.instance.importMissingInitialApps();
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(count.toString() + ' aplicações iniciais importadas.')));
              } catch (error) {
                if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Falha: ' + error.toString())));
              }
            })
          : ListView.separated(
              padding: const EdgeInsets.fromLTRB(18, 8, 18, 26), itemCount: apps.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final app = apps[index];
                return Card(child: InkWell(
                  borderRadius: BorderRadius.circular(20),
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => AppDetailsScreen(app: app))),
                  child: Padding(padding: const EdgeInsets.all(14), child: Row(children: [
                    _AppAvatar(text: app.text('iconText', 'N'), size: 50),
                    const SizedBox(width: 13),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(app.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w900)),
                      const SizedBox(height: 4),
                      Text(app.latestVersion.isEmpty ? app.packageId : 'Versão ' + app.latestVersion + ' · ' + app.packageId, maxLines: 1, overflow: TextOverflow.ellipsis, style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant)),
                      const SizedBox(height: 8), _StatusPill(status: app.status),
                    ])),
                    const Icon(Icons.chevron_right_rounded),
                  ])),
                ));
              },
            )),
      ]);
    },
  );
}

class AppDetailsScreen extends StatelessWidget {
  const AppDetailsScreen({super.key, required this.app});
  final StoreApp app;

  @override
  Widget build(BuildContext context) {
    final appRef = FirebaseFirestore.instance.collection('storeApps').doc(app.id);
    return StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
      stream: appRef.snapshots(),
      builder: (context, appSnapshot) {
        final current = appSnapshot.data?.data() ?? app.data;
        final currentApp = StoreApp(id: app.id, data: current);
        return Scaffold(
          appBar: AppBar(title: Text(currentApp.name, maxLines: 1, overflow: TextOverflow.ellipsis)),
          floatingActionButton: FloatingActionButton.extended(onPressed: () => showModalBottomSheet<void>(context: context, isScrollControlled: true, useSafeArea: true, builder: (_) => VersionEditorSheet(appId: app.id)), icon: const Icon(Icons.add_rounded), label: const Text('Nova versão')),
          body: ListView(padding: const EdgeInsets.fromLTRB(18, 8, 18, 100), children: [
            Card(child: Padding(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [_AppAvatar(text: currentApp.text('iconText', 'N'), size: 58), const SizedBox(width: 13), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(currentApp.name, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w900)),
                const SizedBox(height: 6), _StatusPill(status: currentApp.status),
              ]))]),
              const SizedBox(height: 18),
              _InfoLine(label:'Identificador', value:currentApp.packageId),
              _InfoLine(label:'Versão atual', value:currentApp.latestVersion.isEmpty ? 'Ainda não publicada' : currentApp.latestVersion),
              _InfoLine(label:'Categoria', value:currentApp.text('category', 'Android')),
              _InfoLine(label:'Android mínimo', value:currentApp.text('minimumAndroid', 'Não definido')),
              const SizedBox(height: 12),
              OutlinedButton.icon(onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => AppEditorScreen(app: currentApp))), icon: const Icon(Icons.edit_outlined), label: const Text('Editar informações')),
              const SizedBox(height: 8),
              if (currentApp.status == 'archived')
                FilledButton.tonalIcon(onPressed: () async {
                  await StoreRepository.instance.restoreApp(app.id);
                  if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Aplicação reativada.')));
                }, icon: const Icon(Icons.unarchive_outlined), label: const Text('Reativar aplicação'))
              else
                TextButton.icon(onPressed: () => _archive(context), icon: const Icon(Icons.archive_outlined), label: const Text('Arquivar aplicação')),
            ]))),
            const SizedBox(height: 22),
            Row(children: [Expanded(child: Text('Histórico de versões', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w900))), const Icon(Icons.history_rounded)]),
            const SizedBox(height: 10),
            StreamBuilder<List<QueryDocumentSnapshot<Map<String, dynamic>>>>(
              stream: StoreRepository.instance.watchVersions(app.id),
              builder: (context, versionsSnapshot) {
                if (versionsSnapshot.hasError) return const _ErrorPanel(message: 'Não foi possível ler as versões.');
                if (!versionsSnapshot.hasData) return const Padding(padding: EdgeInsets.all(22), child: Center(child: CircularProgressIndicator()));
                final versions = versionsSnapshot.data!;
                if (versions.isEmpty) return const _HintCard(icon:Icons.inventory_2_outlined,title:'Ainda não há versões',text:'Adiciona uma versão e guarda o endereço HTTPS do APK alojado numa GitHub Release.');
                return Column(children: versions.map((version) {
                  final data = version.data();
                  return Card(child: Padding(padding: const EdgeInsets.all(15), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [Expanded(child: Text('Versão ' + (data['versionName'] ?? version.id).toString(), style: const TextStyle(fontWeight: FontWeight.w900))), _StatusPill(status: (data['status'] as String?) ?? 'draft')]),
                    const SizedBox(height: 6),
                    Text('Código ' + (data['versionCode'] ?? '—').toString() + ' · ' + (data['minimumAndroid'] ?? '—').toString(), style: Theme.of(context).textTheme.bodySmall),
                    if ((data['releaseNotes'] as String? ?? '').isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(data['releaseNotes'] as String)),
                    if ((data['apkUrl'] as String? ?? '').isNotEmpty) TextButton.icon(onPressed: () => _openUrl(data['apkUrl'] as String), icon: const Icon(Icons.open_in_new_rounded), label: const Text('Abrir endereço do APK')),
                    if (data['status'] == 'draft') SizedBox(width: double.infinity, child: FilledButton(onPressed: () => _publish(context, version.id), child: const Text('Rever e publicar versão'))),
                  ])));
                }).toList());
              },
            ),
          ]),
        );
      },
    );
  }

  Future<void> _publish(BuildContext context, String versionId) async {
    final confirmed = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
      title: const Text('Publicar esta versão?'),
      content: const Text('A versão ficará visível no Nexauren Store e a nova ligação do APK substituirá a versão atual. Confirma que testaste o ficheiro e o endereço?'),
      actions: [TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Rever depois')), FilledButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Publicar versão'))],
    ));
    if (confirmed != true) return;
    try {
      await StoreRepository.instance.publishVersion(app.id, versionId);
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Versão publicada no catálogo.')));
    } catch (error) {
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Não foi possível publicar: ' + error.toString())));
    }
  }

  Future<void> _archive(BuildContext context) async {
    final confirmed = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
      title: const Text('Arquivar aplicação?'),
      content: const Text('A aplicação deixa de aparecer no catálogo público. O histórico e as versões ficam guardados.'),
      actions: [TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Cancelar')), FilledButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Arquivar'))],
    ));
    if (confirmed == true) {
      await StoreRepository.instance.archiveApp(app.id);
      if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Aplicação arquivada.')));
    }
  }
}

class AppEditorScreen extends StatefulWidget {
  const AppEditorScreen({super.key, this.app});
  final StoreApp? app;
  @override
  State<AppEditorScreen> createState() => _AppEditorScreenState();
}

class _AppEditorScreenState extends State<AppEditorScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name, _slug, _summary, _description, _package, _category, _minimumAndroid;
  bool _featured = false, _busy = false, _slugManuallyEdited = false;

  @override
  void initState() {
    super.initState();
    final app = widget.app;
    _name = TextEditingController(text: app?.text('name') ?? '');
    _slug = TextEditingController(text: app?.text('slug') ?? '');
    _summary = TextEditingController(text: app?.text('shortDescription') ?? '');
    _description = TextEditingController(text: app?.text('description') ?? '');
    _package = TextEditingController(text: app?.packageId ?? '');
    _category = TextEditingController(text: app?.text('category') ?? 'Produtividade');
    _minimumAndroid = TextEditingController(text: app?.text('minimumAndroid') ?? 'Android');
    _featured = app?.flag('featured') ?? false;
  }

  @override
  void dispose() { for (final c in [_name,_slug,_summary,_description,_package,_category,_minimumAndroid]) { c.dispose(); } super.dispose(); }

  String _makeSlug(String value) => value.toLowerCase().trim().replaceAll(RegExp(r'[^a-z0-9]+'), '-').replaceAll(RegExp(r'^-+|-+$'), '');

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.app == null ? 'Nova aplicação' : 'Editar aplicação')),
    body: Form(key:_formKey,child:ListView(padding:const EdgeInsets.fromLTRB(18,10,18,30),children:[
      const _HintCard(icon:Icons.edit_note_rounded,title:'Informações públicas',text:'Estes dados aparecem no Nexauren Store. Confirma nomes, descrições e identificadores antes de guardar.'),
      const SizedBox(height:16),
      _formField(_name,'Nome da aplicação',requiredField:true,onChanged:(value){if(widget.app==null && !_slugManuallyEdited)_slug.text=_makeSlug(value);}),
      _formField(_slug,'Identificador URL (slug)',requiredField:true,hint:'ex.: image-tools',onChanged:(_)=>_slugManuallyEdited=true,validator:(value)=>value==null||!RegExp(r'^[a-z0-9]+(?:-[a-z0-9]+)*$').hasMatch(value)?'Usa letras minúsculas, números e hífen.':null),
      _formField(_summary,'Descrição curta',requiredField:true,maxLines:2),
      _formField(_description,'Descrição completa',maxLines:4),
      _formField(_package,'Package ID',requiredField:true,hint:'com.nexauren.nome'),
      _formField(_category,'Categoria',requiredField:true),
      _formField(_minimumAndroid,'Android mínimo',hint:'ex.: Android 10+'),
      SwitchListTile.adaptive(contentPadding:EdgeInsets.zero,title:const Text('Destacar no catálogo'),subtitle:const Text('A aplicação recebe prioridade na grelha pública.'),value:_featured,onChanged:(value)=>setState(()=>_featured=value)),
      const SizedBox(height:16),
      SizedBox(height:50,child:FilledButton.icon(onPressed:_busy?null:_save,icon:_busy?const SizedBox(width:17,height:17,child:CircularProgressIndicator(strokeWidth:2)):const Icon(Icons.save_rounded),label:Text(_busy?'A guardar…':'Guardar aplicação'))),
    ])),
  );

  Widget _formField(TextEditingController controller,String label,{bool requiredField=false,int maxLines=1,String? hint,TextInputType? keyboardType,String? Function(String?)? validator,void Function(String)? onChanged}) => Padding(
    padding:const EdgeInsets.only(bottom:13),
    child:TextFormField(controller:controller,maxLines:maxLines,keyboardType:keyboardType,onChanged:onChanged,decoration:InputDecoration(labelText:label,hintText:hint,alignLabelWithHint:maxLines>1),validator:validator??(requiredField?(value)=>value==null||value.trim().isEmpty?'Este campo é obrigatório.':null:null)),
  );

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(()=>_busy=true);
    try {
      final trimmedName=_name.text.trim();
      final id=await StoreRepository.instance.saveApp(id:widget.app?.id,values:{
        'name':trimmedName,'slug':_slug.text.trim(),'shortDescription':_summary.text.trim(),
        'description':_description.text.trim(),'packageId':_package.text.trim(),'category':_category.text.trim(),
        'minimumAndroid':_minimumAndroid.text.trim(),'featured':_featured,
        'iconText':widget.app?.text('iconText','N')??(trimmedName.isEmpty?'N':trimmedName.substring(0,1).toUpperCase()),
        'sortOrder':widget.app?.number('sortOrder')??99,'status':widget.app?.status??'draft',
        'downloadUrl':widget.app?.text('downloadUrl')??'','latestVersion':widget.app?.latestVersion??'',
      });
      if(mounted){ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text('Aplicação guardada: '+id)));Navigator.of(context).pop();}
    } catch(error) {
      if(mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text('Erro ao guardar aplicação: '+error.toString())));
    } finally { if(mounted)setState(()=>_busy=false); }
  }
}

class VersionEditorSheet extends StatefulWidget {
  const VersionEditorSheet({super.key, required this.appId});
  final String appId;

  @override
  State<VersionEditorSheet> createState() => _VersionEditorSheetState();
}

class _VersionEditorSheetState extends State<VersionEditorSheet> {
  static const int _maxApkBytes = 200 * 1024 * 1024;

  final _formKey = GlobalKey<FormState>();
  final _version = TextEditingController();
  final _code = TextEditingController();
  final _android = TextEditingController(text: 'Android 10+');
  final _apk = TextEditingController();
  final _release = TextEditingController();
  final _notes = TextEditingController();
  final _size = TextEditingController();
  final _sha = TextEditingController();

  bool _busy = false;
  bool _uploading = false;
  double _uploadProgress = 0;
  String? _uploadedFileName;
  String? _uploadError;
  UploadTask? _uploadTask;
  StreamSubscription<TaskSnapshot>? _uploadSubscription;

  @override
  void dispose() {
    _uploadSubscription?.cancel();
    _uploadTask?.cancel();
    for (final controller in [
      _version, _code, _android, _apk, _release, _notes, _size, _sha,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _pickAndUploadApk() async {
    try {
      final selected = await FilePicker.pickFile(
        type: FileType.custom,
        allowedExtensions: const ['apk'],
      );
      if (selected == null) return;
      final selectedSize = selected.lengthSync() ?? await selected.length() ?? 0;
      if (selected.extension?.toLowerCase() != 'apk') {
        throw StateError('Seleciona um ficheiro com extensão .apk.');
      }
      if (selectedSize <= 0 || selectedSize > _maxApkBytes) {
        throw StateError('O APK deve ter conteúdo e não pode ultrapassar 200 MB.');
      }
      final localPath = selected.path;
      if (localPath == null || localPath.isEmpty) {
        throw StateError('O gestor de ficheiros não disponibilizou um caminho local para este APK.');
      }
      if (!mounted) return;

      setState(() {
        _uploading = true;
        _uploadProgress = 0;
        _uploadError = null;
        _uploadedFileName = null;
      });

      final safeName = selected.name
          .replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_')
          .replaceAll(RegExp(r'\.apk
      final objectName = '${DateTime.now().millisecondsSinceEpoch}-$safeName';
      final reference = FirebaseStorage.instance
          .ref()
          .child('store-apks')
          .child(widget.appId)
          .child(objectName);

      final task = reference.putFile(
        File(localPath),
        SettableMetadata(
          contentType: 'application/vnd.android.package-archive',
          customMetadata: {
            'appId': widget.appId,
            'uploadedBy': FirebaseAuth.instance.currentUser?.uid ?? 'unknown',
          },
        ),
      );
      _uploadTask = task;
      _uploadSubscription = task.snapshotEvents.listen((snapshot) {
        if (!mounted) return;
        setState(() {
          _uploadProgress = snapshot.totalBytes == 0
              ? 0
              : snapshot.bytesTransferred / snapshot.totalBytes;
        });
      });

      final snapshot = await task;
      await _uploadSubscription?.cancel();
      _uploadSubscription = null;
      final downloadUrl = await snapshot.ref.getDownloadURL();

      if (!mounted) return;
      setState(() {
        _apk.text = downloadUrl;
        _size.text = '${(selectedSize / (1024 * 1024)).toStringAsFixed(1)} MB';
        _uploadedFileName = selected.name;
        _uploadProgress = 1;
        _uploading = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('APK enviado para o Firebase Storage.')),
      );
    } catch (error) {
      await _uploadSubscription?.cancel();
      _uploadSubscription = null;
      if (!mounted) return;
      setState(() {
        _uploading = false;
        _uploadError = error.toString();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Falha no envio do APK: $error')),
      );
    } finally {
      _uploadTask = null;
      if (mounted && _uploading) {
        setState(() => _uploading = false);
      }
    }
  }

  Future<void> _cancelUpload() async {
    await _uploadTask?.cancel();
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(
      left: 20,
      right: 20,
      top: 18,
      bottom: MediaQuery.viewInsetsOf(context).bottom + 22,
    ),
    child: SingleChildScrollView(
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.outlineVariant,
                  borderRadius: BorderRadius.circular(9),
                ),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Preparar nova versão',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Seleciona o APK no telemóvel e envia-o diretamente para o armazenamento da Nexauren. Também podes introduzir uma ligação HTTPS direta já alojada.',
            ),
            const SizedBox(height: 18),
            _field(_version, 'Nome da versão', hint: 'ex.: 1.22.0'),
            _field(
              _code,
              'Código interno (versionCode)',
              keyboardType: TextInputType.number,
              hint: 'ex.: 122',
            ),
            _field(_android, 'Android mínimo', hint: 'ex.: Android 10+'),
            OutlinedButton.icon(
              onPressed: _busy || _uploading ? null : _pickAndUploadApk,
              icon: _uploading
                  ? const SizedBox(
                      width: 17,
                      height: 17,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.cloud_upload_outlined),
              label: Text(
                _uploading ? 'A enviar APK…' : 'Escolher APK e enviar',
              ),
            ),
            if (_uploading) ...[
              const SizedBox(height: 9),
              LinearProgressIndicator(value: _uploadProgress),
              const SizedBox(height: 5),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Envio: ${(_uploadProgress * 100).toStringAsFixed(0)}%',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton(
                    onPressed: _cancelUpload,
                    child: const Text('Cancelar'),
                  ),
                ],
              ),
            ],
            if (_uploadedFileName != null && !_uploading) ...[
              const SizedBox(height: 7),
              Row(
                children: [
                  const Icon(
                    Icons.check_circle_rounded,
                    color: Color(0xFF12A86B),
                    size: 17,
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      'Enviado: $_uploadedFileName',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                ],
              ),
            ],
            if (_uploadError != null) ...[
              const SizedBox(height: 7),
              Text(
                _uploadError!,
                style: TextStyle(
                  color: Theme.of(context).colorScheme.error,
                  fontSize: 11,
                ),
              ),
            ],
            const SizedBox(height: 12),
            _field(
              _apk,
              'Ligação direta para o APK',
              keyboardType: TextInputType.url,
              hint: 'Preenchida automaticamente após o envio',
            ),
            _field(
              _release,
              'Página da GitHub Release (opcional)',
              keyboardType: TextInputType.url,
            ),
            _field(_notes, 'Notas da versão', maxLines: 3),
            _field(_size, 'Tamanho do APK (opcional)', hint: 'ex.: 18,4 MB'),
            _field(_sha, 'SHA-256 (opcional)'),
            const SizedBox(height: 8),
            SizedBox(
              height: 49,
              child: FilledButton.icon(
                onPressed: _busy || _uploading ? null : _save,
                icon: _busy
                    ? const SizedBox(
                        width: 17,
                        height: 17,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.save_rounded),
                label: Text(
                  _busy ? 'A guardar…' : 'Guardar como rascunho',
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );

  Widget _field(
    TextEditingController controller,
    String label, {
    String? hint,
    TextInputType? keyboardType,
    int maxLines = 1,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        alignLabelWithHint: maxLines > 1,
      ),
      validator: (value) {
        if ([_version, _code, _android, _apk].contains(controller) &&
            (value == null || value.trim().isEmpty)) {
          return 'Este campo é obrigatório.';
        }
        if (controller == _code && int.tryParse(value ?? '') == null) {
          return 'Introduz um número inteiro.';
        }
        if (controller == _apk && !_isFirstPartyApkUrl(value ?? '')) {
          return 'Usa um ficheiro .apk HTTPS alojado no domínio Nexauren, numa GitHub Release da conta nexauren1 ou no Firebase Storage.';
        }
        if (controller == _release && value != null && value.trim().isNotEmpty) {
          final uri = Uri.tryParse(value.trim());
          if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) {
            return 'Usa um endereço HTTPS válido.';
          }
        }
        return null;
      },
    ),
  );

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      await StoreRepository.instance.addVersion(widget.appId, {
        'versionName': _version.text.trim(),
        'versionCode': int.parse(_code.text.trim()),
        'minimumAndroid': _android.text.trim(),
        'apkUrl': _apk.text.trim(),
        'releasePageUrl': _release.text.trim(),
        'releaseNotes': _notes.text.trim(),
        'fileSizeLabel': _size.text.trim(),
        'sha256': _sha.text.trim(),
      });
      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Versão guardada como rascunho.')),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Não foi possível guardar a versão: $error')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}

class _HelpTab extends StatelessWidget {
  const _HelpTab();
  @override
  Widget build(BuildContext context)=>ListView(padding:const EdgeInsets.all(18),children:[
    Text('Publicar uma versão',style:Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight:FontWeight.w900)),
    const SizedBox(height:12),
    const _HintCard(icon:Icons.looks_one_rounded,title:'1. Compila e testa',text:'Gera o APK de release, instala-o num dispositivo e verifica o funcionamento antes de o distribuir.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_two_rounded,title:'2. Cria uma GitHub Release',text:'No detalhe da aplicação, escolhe Nova versão e usa Escolher APK e enviar. O ficheiro será carregado para o Firebase Storage da Nexauren.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_3_rounded,title:'3. Regista o APK',text:'O Admin preenche automaticamente a ligação segura do ficheiro e o respetivo tamanho. Também podes colar uma ligação HTTPS de uma GitHub Release própria.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_4_rounded,title:'4. Publica com cuidado',text:'Confirma o package ID, a versão, o código interno, os requisitos Android e testa o APK antes de publicar a versão.'),
    const SizedBox(height:18),const _ReleaseSafetyNote(),
  ]);
}

class _EmptyCatalog extends StatelessWidget {
  const _EmptyCatalog({required this.onSeed});
  final VoidCallback onSeed;
  @override
  Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(24),child:_HintCard(
    icon:Icons.inventory_2_outlined,title:'Catálogo ainda vazio',
    text:'Importa os cinco registos iniciais da Nexauren e depois atualiza cada aplicação.',
    action:FilledButton.icon(onPressed:onSeed,icon:const Icon(Icons.download_rounded),label:const Text('Importar catálogo inicial')),
  )));
}

class _HintCard extends StatelessWidget {
  const _HintCard({required this.icon,required this.title,required this.text,this.action});
  final IconData icon;final String title;final String text;final Widget? action;
  @override
  Widget build(BuildContext context)=>Card(child:Padding(padding:const EdgeInsets.all(17),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Icon(icon,color:Theme.of(context).colorScheme.primary,size:26),const SizedBox(height:10),
    Text(title,style:const TextStyle(fontWeight:FontWeight.w900)),const SizedBox(height:5),
    Text(text,style:Theme.of(context).textTheme.bodySmall?.copyWith(height:1.6,color:Theme.of(context).colorScheme.onSurfaceVariant)),
    if(action!=null)...[const SizedBox(height:13),action!],
  ])));
}

class _ErrorPanel extends StatelessWidget {
  const _ErrorPanel({required this.message});
  final String message;
  @override
  Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(25),child:Column(mainAxisSize:MainAxisSize.min,children:[const Icon(Icons.cloud_off_rounded,size:40),const SizedBox(height:10),Text(message,textAlign:TextAlign.center)])));
}

class _AppAvatar extends StatelessWidget {
  const _AppAvatar({required this.text,this.size=46});
  final String text;final double size;
  @override
  Widget build(BuildContext context)=>Container(
    width:size,height:size,alignment:Alignment.center,
    decoration:BoxDecoration(borderRadius:BorderRadius.circular(15),gradient:const LinearGradient(colors:[Color(0xFF00B8A9),Color(0xFF145BFF)]),boxShadow:[BoxShadow(color:const Color(0xFF145BFF).withValues(alpha:.18),blurRadius:16,offset:const Offset(0,7))]),
    child:Text(text,style:TextStyle(color:Colors.white,fontSize:size*.29,fontWeight:FontWeight.w900)),
  );
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});
  final String status;
  @override
  Widget build(BuildContext context){
    final (label,color)=switch(status){
      'published'=>('PUBLICADA',const Color(0xFF12A86B)),
      'archived'=>('ARQUIVADA',const Color(0xFFF5B900)),
      'superseded'=>('ANTERIOR',const Color(0xFF7F94B7)),
      _=>('RASCUNHO',const Color(0xFF145BFF)),
    };
    return Container(padding:const EdgeInsets.symmetric(horizontal:9,vertical:5),decoration:BoxDecoration(color:color.withValues(alpha:.12),borderRadius:BorderRadius.circular(999),border:Border.all(color:color.withValues(alpha:.3))),child:Text(label,style:TextStyle(color:color,fontSize:9,fontWeight:FontWeight.w900,letterSpacing:.6)));
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.label,required this.value,required this.icon,required this.color});
  final String label;final String value;final IconData icon;final Color color;
  @override
  Widget build(BuildContext context)=>Card(child:Padding(padding:const EdgeInsets.all(15),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Icon(icon,color:color,size:21),const Spacer(),
    Text(value,style:Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight:FontWeight.w900)),
    Text(label,style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant)),
  ])));
}

class _HeroMetric extends StatelessWidget {
  const _HeroMetric({required this.label,required this.value});
  final String label;final String value;
  @override
  Widget build(BuildContext context)=>Container(padding:const EdgeInsets.symmetric(horizontal:12,vertical:9),decoration:BoxDecoration(color:const Color(0xFFF5F8FF),borderRadius:BorderRadius.circular(12),border:Border.all(color:const Color(0xFFE1EAF8))),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Text(value,style:const TextStyle(color:Color(0xFF145BFF),fontSize:17,fontWeight:FontWeight.w900)),
    Text(label,style:const TextStyle(color:Color(0xFF718098),fontSize:9,letterSpacing:.8)),
  ]));
}

class _InfoLine extends StatelessWidget {
  const _InfoLine({required this.label,required this.value});
  final String label;final String value;
  @override
  Widget build(BuildContext context)=>Padding(padding:const EdgeInsets.symmetric(vertical:7),child:Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
    SizedBox(width:118,child:Text(label,style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant))),
    Expanded(child:Text(value.isEmpty?'—':value,style:const TextStyle(fontWeight:FontWeight.w700))),
  ]));
}

class _ReleaseSafetyNote extends StatelessWidget {
  const _ReleaseSafetyNote();
  @override
  Widget build(BuildContext context)=>Container(
    padding:const EdgeInsets.all(15),
    decoration:BoxDecoration(color:const Color(0xFFF5B900).withValues(alpha:.08),borderRadius:BorderRadius.circular(15),border:Border.all(color:const Color(0xFFF5B900).withValues(alpha:.25))),
    child:const Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Icon(Icons.shield_outlined,color:Color(0xFFF5B900)),SizedBox(width:10),
      Expanded(child:Text('Os APKs são enviados para o Firebase Storage da Nexauren. Apenas contas autorizadas podem carregar ficheiros; o endereço de download é associado à versão depois do envio.',style:TextStyle(fontSize:11,height:1.5))),
    ]),
  );
}

Future<void> _openUrl(String value)async{
  final uri=Uri.tryParse(value);
  if(uri==null||uri.scheme!='https')return;
  await launchUrl(uri,mode:LaunchMode.externalApplication);
}
, caseSensitive: false), '.apk');
      final objectName = '${DateTime.now().millisecondsSinceEpoch}-$safeName';
      final reference = FirebaseStorage.instance
          .ref()
          .child('store-apks')
          .child(widget.appId)
          .child(objectName);

      final task = reference.putFile(
        File(localPath),
        SettableMetadata(
          contentType: 'application/vnd.android.package-archive',
          customMetadata: {
            'appId': widget.appId,
            'uploadedBy': FirebaseAuth.instance.currentUser?.uid ?? 'unknown',
          },
        ),
      );
      _uploadTask = task;
      _uploadSubscription = task.snapshotEvents.listen((snapshot) {
        if (!mounted) return;
        setState(() {
          _uploadProgress = snapshot.totalBytes == 0
              ? 0
              : snapshot.bytesTransferred / snapshot.totalBytes;
        });
      });

      final snapshot = await task;
      await _uploadSubscription?.cancel();
      _uploadSubscription = null;
      final downloadUrl = await snapshot.ref.getDownloadURL();

      if (!mounted) return;
      setState(() {
        _apk.text = downloadUrl;
        _size.text = '${(selectedSize / (1024 * 1024)).toStringAsFixed(1)} MB';
        _uploadedFileName = selected.name;
        _uploadProgress = 1;
        _uploading = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('APK enviado para o Firebase Storage.')),
      );
    } catch (error) {
      await _uploadSubscription?.cancel();
      _uploadSubscription = null;
      if (!mounted) return;
      setState(() {
        _uploading = false;
        _uploadError = error.toString();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Falha no envio do APK: $error')),
      );
    } finally {
      _uploadTask = null;
      if (mounted && _uploading) {
        setState(() => _uploading = false);
      }
    }
  }

  Future<void> _cancelUpload() async {
    await _uploadTask?.cancel();
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.only(
      left: 20,
      right: 20,
      top: 18,
      bottom: MediaQuery.viewInsetsOf(context).bottom + 22,
    ),
    child: SingleChildScrollView(
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.outlineVariant,
                  borderRadius: BorderRadius.circular(9),
                ),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Preparar nova versão',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w900,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Seleciona o APK no telemóvel e envia-o diretamente para o armazenamento da Nexauren. Também podes introduzir uma ligação HTTPS direta já alojada.',
            ),
            const SizedBox(height: 18),
            _field(_version, 'Nome da versão', hint: 'ex.: 1.22.0'),
            _field(
              _code,
              'Código interno (versionCode)',
              keyboardType: TextInputType.number,
              hint: 'ex.: 122',
            ),
            _field(_android, 'Android mínimo', hint: 'ex.: Android 10+'),
            OutlinedButton.icon(
              onPressed: _busy || _uploading ? null : _pickAndUploadApk,
              icon: _uploading
                  ? const SizedBox(
                      width: 17,
                      height: 17,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.cloud_upload_outlined),
              label: Text(
                _uploading ? 'A enviar APK…' : 'Escolher APK e enviar',
              ),
            ),
            if (_uploading) ...[
              const SizedBox(height: 9),
              LinearProgressIndicator(value: _uploadProgress),
              const SizedBox(height: 5),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Envio: ${(_uploadProgress * 100).toStringAsFixed(0)}%',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                  TextButton(
                    onPressed: _cancelUpload,
                    child: const Text('Cancelar'),
                  ),
                ],
              ),
            ],
            if (_uploadedFileName != null && !_uploading) ...[
              const SizedBox(height: 7),
              Row(
                children: [
                  const Icon(
                    Icons.check_circle_rounded,
                    color: Color(0xFF12A86B),
                    size: 17,
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      'Enviado: $_uploadedFileName',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ),
                ],
              ),
            ],
            if (_uploadError != null) ...[
              const SizedBox(height: 7),
              Text(
                _uploadError!,
                style: TextStyle(
                  color: Theme.of(context).colorScheme.error,
                  fontSize: 11,
                ),
              ),
            ],
            const SizedBox(height: 12),
            _field(
              _apk,
              'Ligação direta para o APK',
              keyboardType: TextInputType.url,
              hint: 'Preenchida automaticamente após o envio',
            ),
            _field(
              _release,
              'Página da GitHub Release (opcional)',
              keyboardType: TextInputType.url,
            ),
            _field(_notes, 'Notas da versão', maxLines: 3),
            _field(_size, 'Tamanho do APK (opcional)', hint: 'ex.: 18,4 MB'),
            _field(_sha, 'SHA-256 (opcional)'),
            const SizedBox(height: 8),
            SizedBox(
              height: 49,
              child: FilledButton.icon(
                onPressed: _busy || _uploading ? null : _save,
                icon: _busy
                    ? const SizedBox(
                        width: 17,
                        height: 17,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.save_rounded),
                label: Text(
                  _busy ? 'A guardar…' : 'Guardar como rascunho',
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );

  Widget _field(
    TextEditingController controller,
    String label, {
    String? hint,
    TextInputType? keyboardType,
    int maxLines = 1,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        alignLabelWithHint: maxLines > 1,
      ),
      validator: (value) {
        if ([_version, _code, _android, _apk].contains(controller) &&
            (value == null || value.trim().isEmpty)) {
          return 'Este campo é obrigatório.';
        }
        if (controller == _code && int.tryParse(value ?? '') == null) {
          return 'Introduz um número inteiro.';
        }
        if (controller == _apk && !_isFirstPartyApkUrl(value ?? '')) {
          return 'Usa um ficheiro .apk HTTPS alojado no domínio Nexauren, numa GitHub Release da conta nexauren1 ou no Firebase Storage.';
        }
        if (controller == _release && value != null && value.trim().isNotEmpty) {
          final uri = Uri.tryParse(value.trim());
          if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) {
            return 'Usa um endereço HTTPS válido.';
          }
        }
        return null;
      },
    ),
  );

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _busy = true);
    try {
      await StoreRepository.instance.addVersion(widget.appId, {
        'versionName': _version.text.trim(),
        'versionCode': int.parse(_code.text.trim()),
        'minimumAndroid': _android.text.trim(),
        'apkUrl': _apk.text.trim(),
        'releasePageUrl': _release.text.trim(),
        'releaseNotes': _notes.text.trim(),
        'fileSizeLabel': _size.text.trim(),
        'sha256': _sha.text.trim(),
      });
      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Versão guardada como rascunho.')),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Não foi possível guardar a versão: $error')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}

class _HelpTab extends StatelessWidget {
  const _HelpTab();
  @override
  Widget build(BuildContext context)=>ListView(padding:const EdgeInsets.all(18),children:[
    Text('Publicar uma versão',style:Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight:FontWeight.w900)),
    const SizedBox(height:12),
    const _HintCard(icon:Icons.looks_one_rounded,title:'1. Compila e testa',text:'Gera o APK de release, instala-o num dispositivo e verifica o funcionamento antes de o distribuir.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_two_rounded,title:'2. Cria uma GitHub Release',text:'No detalhe da aplicação, escolhe Nova versão e usa Escolher APK e enviar. O ficheiro será carregado para o Firebase Storage da Nexauren.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_3_rounded,title:'3. Regista o APK',text:'O Admin preenche automaticamente a ligação segura do ficheiro e o respetivo tamanho. Também podes colar uma ligação HTTPS de uma GitHub Release própria.'),
    const SizedBox(height:10),
    const _HintCard(icon:Icons.looks_4_rounded,title:'4. Publica com cuidado',text:'Confirma o package ID, a versão, o código interno, os requisitos Android e testa o APK antes de publicar a versão.'),
    const SizedBox(height:18),const _ReleaseSafetyNote(),
  ]);
}

class _EmptyCatalog extends StatelessWidget {
  const _EmptyCatalog({required this.onSeed});
  final VoidCallback onSeed;
  @override
  Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(24),child:_HintCard(
    icon:Icons.inventory_2_outlined,title:'Catálogo ainda vazio',
    text:'Importa os cinco registos iniciais da Nexauren e depois atualiza cada aplicação.',
    action:FilledButton.icon(onPressed:onSeed,icon:const Icon(Icons.download_rounded),label:const Text('Importar catálogo inicial')),
  )));
}

class _HintCard extends StatelessWidget {
  const _HintCard({required this.icon,required this.title,required this.text,this.action});
  final IconData icon;final String title;final String text;final Widget? action;
  @override
  Widget build(BuildContext context)=>Card(child:Padding(padding:const EdgeInsets.all(17),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Icon(icon,color:Theme.of(context).colorScheme.primary,size:26),const SizedBox(height:10),
    Text(title,style:const TextStyle(fontWeight:FontWeight.w900)),const SizedBox(height:5),
    Text(text,style:Theme.of(context).textTheme.bodySmall?.copyWith(height:1.6,color:Theme.of(context).colorScheme.onSurfaceVariant)),
    if(action!=null)...[const SizedBox(height:13),action!],
  ])));
}

class _ErrorPanel extends StatelessWidget {
  const _ErrorPanel({required this.message});
  final String message;
  @override
  Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(25),child:Column(mainAxisSize:MainAxisSize.min,children:[const Icon(Icons.cloud_off_rounded,size:40),const SizedBox(height:10),Text(message,textAlign:TextAlign.center)])));
}

class _AppAvatar extends StatelessWidget {
  const _AppAvatar({required this.text,this.size=46});
  final String text;final double size;
  @override
  Widget build(BuildContext context)=>Container(
    width:size,height:size,alignment:Alignment.center,
    decoration:BoxDecoration(borderRadius:BorderRadius.circular(15),gradient:const LinearGradient(colors:[Color(0xFF00B8A9),Color(0xFF145BFF)]),boxShadow:[BoxShadow(color:const Color(0xFF145BFF).withValues(alpha:.18),blurRadius:16,offset:const Offset(0,7))]),
    child:Text(text,style:TextStyle(color:Colors.white,fontSize:size*.29,fontWeight:FontWeight.w900)),
  );
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});
  final String status;
  @override
  Widget build(BuildContext context){
    final (label,color)=switch(status){
      'published'=>('PUBLICADA',const Color(0xFF12A86B)),
      'archived'=>('ARQUIVADA',const Color(0xFFF5B900)),
      'superseded'=>('ANTERIOR',const Color(0xFF7F94B7)),
      _=>('RASCUNHO',const Color(0xFF145BFF)),
    };
    return Container(padding:const EdgeInsets.symmetric(horizontal:9,vertical:5),decoration:BoxDecoration(color:color.withValues(alpha:.12),borderRadius:BorderRadius.circular(999),border:Border.all(color:color.withValues(alpha:.3))),child:Text(label,style:TextStyle(color:color,fontSize:9,fontWeight:FontWeight.w900,letterSpacing:.6)));
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({required this.label,required this.value,required this.icon,required this.color});
  final String label;final String value;final IconData icon;final Color color;
  @override
  Widget build(BuildContext context)=>Card(child:Padding(padding:const EdgeInsets.all(15),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Icon(icon,color:color,size:21),const Spacer(),
    Text(value,style:Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight:FontWeight.w900)),
    Text(label,style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant)),
  ])));
}

class _HeroMetric extends StatelessWidget {
  const _HeroMetric({required this.label,required this.value});
  final String label;final String value;
  @override
  Widget build(BuildContext context)=>Container(padding:const EdgeInsets.symmetric(horizontal:12,vertical:9),decoration:BoxDecoration(color:const Color(0xFFF5F8FF),borderRadius:BorderRadius.circular(12),border:Border.all(color:const Color(0xFFE1EAF8))),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
    Text(value,style:const TextStyle(color:Color(0xFF145BFF),fontSize:17,fontWeight:FontWeight.w900)),
    Text(label,style:const TextStyle(color:Color(0xFF718098),fontSize:9,letterSpacing:.8)),
  ]));
}

class _InfoLine extends StatelessWidget {
  const _InfoLine({required this.label,required this.value});
  final String label;final String value;
  @override
  Widget build(BuildContext context)=>Padding(padding:const EdgeInsets.symmetric(vertical:7),child:Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
    SizedBox(width:118,child:Text(label,style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant))),
    Expanded(child:Text(value.isEmpty?'—':value,style:const TextStyle(fontWeight:FontWeight.w700))),
  ]));
}

class _ReleaseSafetyNote extends StatelessWidget {
  const _ReleaseSafetyNote();
  @override
  Widget build(BuildContext context)=>Container(
    padding:const EdgeInsets.all(15),
    decoration:BoxDecoration(color:const Color(0xFFF5B900).withValues(alpha:.08),borderRadius:BorderRadius.circular(15),border:Border.all(color:const Color(0xFFF5B900).withValues(alpha:.25))),
    child:const Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Icon(Icons.shield_outlined,color:Color(0xFFF5B900)),SizedBox(width:10),
      Expanded(child:Text('Os APKs são enviados para o Firebase Storage da Nexauren. Apenas contas autorizadas podem carregar ficheiros; o endereço de download é associado à versão depois do envio.',style:TextStyle(fontSize:11,height:1.5))),
    ]),
  );
}

Future<void> _openUrl(String value)async{
  final uri=Uri.tryParse(value);
  if(uri==null||uri.scheme!='https')return;
  await launchUrl(uri,mode:LaunchMode.externalApplication);
}
