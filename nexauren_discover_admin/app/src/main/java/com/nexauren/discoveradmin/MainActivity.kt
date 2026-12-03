package com.nexauren.discoveradmin

import android.os.Bundle
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nexauren.discoveradmin.data.AdminAuthRepository
import com.nexauren.discoveradmin.data.AdminOverview
import com.nexauren.discoveradmin.data.AdminSession
import com.nexauren.discoveradmin.data.DiscoverAdminApi
import com.nexauren.discoveradmin.data.ReviewItem
import com.nexauren.discoveradmin.data.ReviewDetail
import com.nexauren.discoveradmin.data.ReviewVersion
import coil.compose.AsyncImage
import com.nexauren.discoveradmin.data.SecureTokenStore
import com.nexauren.discoveradmin.data.WorkspaceItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.collect
import java.util.UUID

private val Midnight = Color(0xFF09101D)
private val Panel = Color(0xFF121D30)
private val Ink = Color(0xFFEAF1FF)
private val Muted = Color(0xFF9BAEC9)
private val Blue = Color(0xFF7AA4FF)
private val Teal = Color(0xFF64D6D8)
private val Green = Color(0xFF72D7B0)
private val Red = Color(0xFFFF899B)

class MainActivity : ComponentActivity() {
    private val googleAuthEvents = MutableSharedFlow<Uri>(extraBufferCapacity = 1)
    val googleAuthCallbacks: Flow<Uri> = googleAuthEvents.asSharedFlow()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )
        setContent { NexaurenAdminApp(googleAuthCallbacks, intent.data) }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        intent.data?.let { googleAuthEvents.tryEmit(it) }
    }
}

@Composable
private fun NexaurenAdminApp(googleAuthCallbacks: Flow<Uri>, initialAuthUri: Uri?) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val tokenStore = remember { SecureTokenStore(context.applicationContext) }
    val authRepository = remember { AdminAuthRepository(tokenStore) }
    val api = remember { DiscoverAdminApi() }
    val scope = rememberCoroutineScope()

    var session by remember { mutableStateOf<AdminSession?>(null) }
    var overview by remember { mutableStateOf<AdminOverview?>(null) }
    var queue by remember { mutableStateOf<List<ReviewItem>>(emptyList()) }
    var workspaceItems by remember { mutableStateOf<List<WorkspaceItem>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }
    var isWorking by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    var selectedTab by remember { mutableStateOf("Overview") }
    var adminRole by remember { mutableStateOf("") }
    var decisionTarget by remember { mutableStateOf<ReviewItem?>(null) }
    var decisionType by remember { mutableStateOf("reject") }
    var decisionNote by remember { mutableStateOf("") }
    var previewTarget by remember { mutableStateOf<ReviewItem?>(null) }
    var previewDetail by remember { mutableStateOf<ReviewDetail?>(null) }
    var isLoadingPreview by remember { mutableStateOf(false) }
    var permanentDeleteTarget by remember { mutableStateOf<WorkspaceItem?>(null) }

    suspend fun refreshSection(token: String, section: String) {
        isLoading = true
        try {
            val verifiedRole = withContext(Dispatchers.IO) { api.getRole(token) }
            if (verifiedRole != "owner") {
                authRepository.signOut()
                session = null
                adminRole = ""
                overview = null
                queue = emptyList()
                workspaceItems = emptyList()
                error = "owner_access_required"
                isLoading = false
                return
            }
            adminRole = verifiedRole
            if (section == "Overview" || section == "Review") {
                val result = withContext(Dispatchers.IO) {
                    Pair(api.getOverview(token), api.getReviewQueue(token))
                }
                overview = result.first
                queue = result.second
            } else {
                workspaceItems = withContext(Dispatchers.IO) {
                    api.getWorkspaceItems(token, section)
                }
            }
            error = ""
        } catch (e: Exception) {
            error = readableError(e.message.orEmpty())
            workspaceItems = emptyList()
        } finally {
            isLoading = false
        }
    }

    LaunchedEffect(Unit) {
        val restored = authRepository.restoreSession()
        session = restored
        if (restored == null) isLoading = false
    }

    LaunchedEffect(session?.idToken, selectedTab) {
        session?.let { refreshSection(it.idToken, selectedTab) }
    }

    suspend fun completeGoogleSignIn(uri: Uri) {
        if (uri.scheme != "nexauren-discover-admin" || uri.host != "auth") return

        val returnedState = uri.getQueryParameter("state")
        val expectedState = tokenStore.consumePendingGoogleState()
        val googleIdToken = uri.getQueryParameter("google_id_token")
        if (expectedState.isNullOrBlank() || returnedState != expectedState || googleIdToken.isNullOrBlank()) {
            error = "A validação da autenticação expirou ou não corresponde a esta aplicação. Inicia sessão novamente."
            return
        }

        isWorking = true
        error = ""
        try {
            val authenticated = withContext(Dispatchers.IO) {
                authRepository.signInWithGoogle(googleIdToken)
            }
            val role = withContext(Dispatchers.IO) { api.getRole(authenticated.idToken) }
            if (role != "owner") {
                authRepository.signOut()
                throw IllegalStateException("owner_access_required")
            }
            adminRole = role
            session = authenticated
        } catch (e: Exception) {
            authRepository.signOut()
            session = null
            adminRole = ""
            error = readableError(e.message.orEmpty())
        } finally {
            isWorking = false
        }
    }

    LaunchedEffect(googleAuthCallbacks) {
        initialAuthUri?.let { completeGoogleSignIn(it) }
        googleAuthCallbacks.collect { uri -> completeGoogleSignIn(uri) }
    }

    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Blue,
            secondary = Teal,
            background = Midnight,
            surface = Panel,
            onPrimary = Midnight,
            onBackground = Ink,
            onSurface = Ink,
            error = Red
        )
    ) {
        Surface(modifier = Modifier.fillMaxSize(), color = Midnight) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Brush.linearGradient(listOf(Color(0xFF101D35), Midnight, Color(0xFF0A1725))))
            ) {
                when {
                    isLoading && session == null -> LoadingScreen()
                    session == null -> LoginScreen(
                        isWorking = isWorking,
                        error = error,
                        onGoogleSignIn = {
                            try {
                                val state = UUID.randomUUID().toString().replace("-", "") +
                                    UUID.randomUUID().toString().replace("-", "")
                                tokenStore.savePendingGoogleState(state)
                                val loginUri = Uri.parse("https://nexaurenstory.com/discover/native-login/")
                                    .buildUpon()
                                    .appendQueryParameter("state", state)
                                    .build()
                                context.startActivity(Intent(Intent.ACTION_VIEW, loginUri))
                            } catch (_: Exception) {
                                error = "Não foi possível abrir o navegador. Verifica se existe um navegador instalado."
                                tokenStore.consumePendingGoogleState()
                            }
                        }
                    )
                    else -> AdminDashboard(
                        email = session?.email.orEmpty(),
                        adminRole = adminRole,
                        overview = overview,
                        queue = queue,
                        workspaceItems = workspaceItems,
                        selectedTab = selectedTab,
                        isLoading = isLoading,
                        isWorking = isWorking,
                        error = error,
                        onTab = { selectedTab = it },
                        onRefresh = {
                            session?.let { current -> scope.launch { refreshSection(current.idToken, selectedTab) } }
                        },
                        onWorkspaceAction = { item ->
                            val current = session
                            if (current != null) {
                                scope.launch {
                                    isWorking = true
                                    try {
                                        withContext(Dispatchers.IO) {
                                            when (selectedTab) {
                                                "Discoveries" -> when (item.status) {
                                                    "approved" -> api.decide(current.idToken, item.id, "publish")
                                                    "published" -> api.setFeatured(current.idToken, item.id, !item.detail.contains("featured=true"))
                                                    else -> throw IllegalStateException("Só podes publicar descobertas aprovadas. As publicadas podem ser destacadas ou deixar de estar em destaque.")
                                                }
                                                "Creators" -> api.verifyCreator(current.idToken, item.id, if (item.status == "verified") "unverified" else "verified")
                                                "Users" -> api.setUserStatus(current.idToken, item.id, if (item.status == "suspended") "active" else "suspended")
                                                "Admins" -> api.deactivateAdmin(current.idToken, item.id)
                                                "Categories" -> api.setCategoryActive(current.idToken, item.id, item.status != "active")
                                                "Reports" -> api.updateReport(current.idToken, item.id, "resolved", "Resolvido através da Administração do Nexauren Discover.")
                                                "Rights" -> api.updateRightsRequest(current.idToken, item.id, "action_taken", "Analisado através da Administração do Nexauren Discover.")
                                            }
                                        }
                                        refreshSection(current.idToken, selectedTab)
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                    } finally {
                                        isWorking = false
                                    }
                                }
                            }
                        },
                        onChangeAdminRole = { item, role ->
                            val current = session
                            if (current != null) {
                                scope.launch {
                                    isWorking = true
                                    try {
                                        withContext(Dispatchers.IO) {
                                            api.setAdminMemberRole(current.idToken, item.id, role)
                                        }
                                        refreshSection(current.idToken, selectedTab)
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                    } finally {
                                        isWorking = false
                                    }
                                }
                            }
                        },
                        onUpdateSetting = { item, valueJson ->
                            val current = session
                            if (current != null) {
                                scope.launch {
                                    isWorking = true
                                    try {
                                        withContext(Dispatchers.IO) {
                                            api.updateSetting(current.idToken, item.id, valueJson)
                                        }
                                        refreshSection(current.idToken, selectedTab)
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                    } finally {
                                        isWorking = false
                                    }
                                }
                            }
                        },
                        onDiscoveryDecision = { item, decision ->
                            val current = session
                            if (current != null) {
                                scope.launch {
                                    isWorking = true
                                    try {
                                        withContext(Dispatchers.IO) {
                                            val creatorMessage = if (decision == "remove") {
                                                "Esta descoberta foi retirada da plataforma após uma análise administrativa."
                                            } else ""
                                            api.decide(current.idToken, item.id, decision, creatorMessage)
                                        }
                                        refreshSection(current.idToken, selectedTab)
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                    } finally {
                                        isWorking = false
                                    }
                                }
                            }
                        },
                        onPermanentDelete = { item -> permanentDeleteTarget = item },
                        onPreview = { item ->
                            val current = session
                            if (current != null) {
                                previewTarget = item
                                previewDetail = null
                                isLoadingPreview = true
                                scope.launch {
                                    try {
                                        previewDetail = withContext(Dispatchers.IO) {
                                            api.getReviewDetail(current.idToken, item.id, item.submissionType)
                                        }
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                        previewTarget = null
                                    } finally {
                                        isLoadingPreview = false
                                    }
                                }
                            }
                        },
                        previewTarget = previewTarget,
                        previewDetail = previewDetail,
                        isLoadingPreview = isLoadingPreview,
                        onClosePreview = { previewTarget = null; previewDetail = null },
                        onCreateCategory = { nameEn, namePt, slug, descriptionEn, descriptionPt ->
                            val current = session
                            if (current != null) {
                                scope.launch {
                                    isWorking = true
                                    try {
                                        withContext(Dispatchers.IO) {
                                            api.createCategory(current.idToken, nameEn, namePt, slug, descriptionEn, descriptionPt)
                                        }
                                        refreshSection(current.idToken, selectedTab)
                                    } catch (e: Exception) {
                                        error = readableError(e.message.orEmpty())
                                    } finally {
                                        isWorking = false
                                    }
                                }
                            }
                        },
                        onApprove = { item ->
                            scope.launch {
                                isWorking = true
                                try {
                                    withContext(Dispatchers.IO) { api.decide(session!!.idToken, item.id, "approve", submissionType = item.submissionType) }
                                    refreshSection(session!!.idToken, selectedTab)
                                } catch (e: Exception) {
                                    error = readableError(e.message.orEmpty())
                                } finally {
                                    isWorking = false
                                }
                            }
                        },
                        onRequestChanges = { item ->
                            decisionTarget = item
                            decisionType = "request_changes"
                            decisionNote = ""
                        },
                        onReject = { item ->
                            decisionTarget = item
                            decisionType = "reject"
                            decisionNote = ""
                        },
                        onSignOut = {
                            authRepository.signOut()
                            session = null
                            overview = null
                            adminRole = ""
                            queue = emptyList()
                            workspaceItems = emptyList()
                            error = ""
                            selectedTab = "Overview"
                            isLoading = false
                        }
                    )
                }
            }
        }
    }

    if (permanentDeleteTarget != null) {
        val target = permanentDeleteTarget!!
        AlertDialog(
            onDismissRequest = { if (!isWorking) permanentDeleteTarget = null },
            containerColor = Panel,
            title = { Text("Apagar definitivamente?", color = Red, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Text(target.title, color = Ink, fontWeight = FontWeight.SemiBold)
                    Text(
                        "Esta acção é irreversível. Serão apagados o projecto, fotografias e ficheiros do ImageKit, versões anteriores, propostas, comentários, críticas, avaliações, ligações, métricas e registos associados no D1. O sitemap será actualizado automaticamente.",
                        color = Muted,
                        fontSize = 12.sp,
                        lineHeight = 18.sp
                    )
                    Text("Só deves continuar se tiveres a certeza de que este conteúdo já não deve existir na plataforma.", color = Red, fontSize = 11.sp)
                }
            },
            confirmButton = {
                Button(
                    enabled = !isWorking,
                    onClick = {
                        val current = session
                        if (current != null) {
                            scope.launch {
                                isWorking = true
                                try {
                                    withContext(Dispatchers.IO) {
                                        api.deleteDiscoveryPermanently(current.idToken, target.id)
                                    }
                                    permanentDeleteTarget = null
                                    refreshSection(current.idToken, selectedTab)
                                } catch (e: Exception) {
                                    error = readableError(e.message.orEmpty())
                                } finally {
                                    isWorking = false
                                }
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Red)
                ) { Text(if (isWorking) "A apagar…" else "Apagar tudo definitivamente") }
            },
            dismissButton = {
                TextButton(onClick = { permanentDeleteTarget = null }, enabled = !isWorking) { Text("Cancelar", color = Muted) }
            }
        )
    }

    if (decisionTarget != null) {
        val target = decisionTarget!!
        val isReject = decisionType == "reject"
        AlertDialog(
            onDismissRequest = { decisionTarget = null },
            containerColor = Panel,
            title = {
                Text(if (isReject) "Rejeitar submissão" else "Pedir alterações", color = Ink, fontWeight = FontWeight.Bold)
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(target.title, color = Ink, fontWeight = FontWeight.SemiBold)
                    Text(
                        if (isReject) "Esta decisão irá rejeitar a submissão. Explica o motivo ao criador."
                        else "Descreve as alterações necessárias antes de o criador voltar a submeter.",
                        color = Muted,
                        fontSize = 13.sp
                    )
                    OutlinedTextField(
                        value = decisionNote,
                        onValueChange = { decisionNote = it },
                        modifier = Modifier.fillMaxWidth(),
                        minLines = 3,
                        placeholder = { Text("Mensagem que será enviada ao criador") },
                        colors = darkFieldColors()
                    )
                }
            },
            confirmButton = {
                Button(
                    enabled = decisionNote.trim().isNotEmpty() && !isWorking,
                    onClick = {
                        scope.launch {
                            isWorking = true
                            try {
                                withContext(Dispatchers.IO) {
                                    api.decide(session!!.idToken, target.id, decisionType, decisionNote.trim(), target.submissionType)
                                }
                                decisionTarget = null
                                refreshSection(session!!.idToken, selectedTab)
                            } catch (e: Exception) {
                                error = readableError(e.message.orEmpty())
                            } finally {
                                isWorking = false
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = if (isReject) Red else Blue)
                ) { Text(if (isReject) "Rejeitar" else "Enviar pedido") }
            },
            dismissButton = {
                TextButton(onClick = { decisionTarget = null }) { Text("Cancelar", color = Muted) }
            }
        )
    }
}

@Composable
private fun LoginScreen(
    isWorking: Boolean,
    error: String,
    onGoogleSignIn: () -> Unit
) {
    Box(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(28.dp),
            colors = CardDefaults.cardColors(containerColor = Panel),
            elevation = CardDefaults.cardElevation(defaultElevation = 16.dp)
        ) {
            Column(
                modifier = Modifier.padding(26.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BrandMark(size = 50)
                    Spacer(Modifier.width(14.dp))
                    Column {
                        Text("NEXAUREN", fontWeight = FontWeight.ExtraBold, letterSpacing = 2.sp, color = Ink)
                        Text("DISCOVER · ADMINISTRAÇÃO", fontSize = 10.sp, letterSpacing = 1.5.sp, color = Blue)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text("O teu centro de controlo.", fontSize = 28.sp, lineHeight = 34.sp, fontWeight = FontWeight.Bold, color = Ink)
                Text(
                    "Gere as descobertas, os criadores e as operações da plataforma num único lugar.",
                    color = Muted,
                    fontSize = 13.sp,
                    lineHeight = 20.sp
                )
                Spacer(Modifier.height(4.dp))
                Button(
                    onClick = onGoogleSignIn,
                    modifier = Modifier.fillMaxWidth().height(54.dp),
                    enabled = !isWorking,
                    shape = RoundedCornerShape(15.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF5F7FC), contentColor = Midnight)
                ) {
                    if (isWorking) {
                        CircularProgressIndicator(modifier = Modifier.size(19.dp), strokeWidth = 2.dp, color = Midnight)
                        Spacer(Modifier.width(10.dp))
                        Text("A validar acesso…", fontWeight = FontWeight.Bold)
                    } else {
                        Text("G", color = Color(0xFF4285F4), fontSize = 20.sp, fontWeight = FontWeight.Black)
                        Spacer(Modifier.width(12.dp))
                        Text("Continuar com Google", fontWeight = FontWeight.Bold)
                    }
                }
                if (error.isNotBlank()) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF3A1F2A)),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(error, color = Color(0xFFFFB3BE), fontSize = 12.sp, lineHeight = 18.sp, modifier = Modifier.padding(13.dp))
                    }
                }
                Text(
                    "Usa a mesma conta Google do Creator Studio. A palavra-passe é tratada pela Google e nunca é pedida nesta aplicação.",
                    color = Muted,
                    fontSize = 11.sp,
                    lineHeight = 17.sp
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(7.dp).background(Teal, CircleShape))
                    Spacer(Modifier.width(9.dp))
                    Text("ACESSO PRIVADO · APENAS PROPRIETÁRIO", color = Muted, fontSize = 9.sp, letterSpacing = 1.sp)
                }
            }
        }
    }
}
@Composable
private fun AdminDashboard(
    email: String,
    adminRole: String,
    overview: AdminOverview?,
    queue: List<ReviewItem>,
    workspaceItems: List<WorkspaceItem>,
    selectedTab: String,
    isLoading: Boolean,
    isWorking: Boolean,
    error: String,
    onTab: (String) -> Unit,
    onRefresh: () -> Unit,
    onWorkspaceAction: (WorkspaceItem) -> Unit,
    onChangeAdminRole: (WorkspaceItem, String) -> Unit,
    onUpdateSetting: (WorkspaceItem, String) -> Unit,
    onDiscoveryDecision: (WorkspaceItem, String) -> Unit,
    onPermanentDelete: (WorkspaceItem) -> Unit,
    onCreateCategory: (String, String, String, String, String) -> Unit,
    onApprove: (ReviewItem) -> Unit,
    onRequestChanges: (ReviewItem) -> Unit,
    onReject: (ReviewItem) -> Unit,
    onPreview: (ReviewItem) -> Unit,
    previewTarget: ReviewItem?,
    previewDetail: ReviewDetail?,
    isLoadingPreview: Boolean,
    onClosePreview: () -> Unit,
    onSignOut: () -> Unit
) {
    val tabs = listOf("Overview", "Review", "Discoveries", "Creators", "Users", "Categories", "Reports", "Rights", "Settings", "Analytics", "Audit", "Admins").filter { tab ->
        when (tab) {
            "Users" -> adminRole in listOf("owner", "administrator")
            "Admins" -> adminRole == "owner"
            "Reports", "Rights" -> adminRole in listOf("owner", "administrator", "moderator")
            else -> true
        }
    }
    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 18.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 20.dp, bottom = 15.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                BrandMark(size = 38)
                Spacer(Modifier.width(11.dp))
                Column {
                    Text("ADMINISTRAÇÃO DISCOVER", fontWeight = FontWeight.Bold, letterSpacing = 1.1.sp, color = Ink, fontSize = 12.sp)
                    Text(email, color = Muted, fontSize = 10.sp)
                }
            }
            TextButton(onClick = onSignOut) { Text("Terminar sessão", color = Muted, fontSize = 11.sp) }
        }

        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(7.dp),
            modifier = Modifier.fillMaxWidth().padding(bottom = 16.dp)
        ) {
            items(tabs, key = { it }) { tab ->
                TabPill(sectionLabel(tab), selectedTab == tab) { onTab(tab) }
            }
            item { TextButton(onClick = onRefresh) { Text("↻", color = Blue, fontSize = 18.sp) } }
        }

        if (error.isNotBlank()) {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF3A1F2A)),
                shape = RoundedCornerShape(13.dp),
                modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
            ) {
                Text(error, color = Color(0xFFFFB3BE), fontSize = 12.sp, modifier = Modifier.padding(13.dp))
            }
        }

        if (isLoading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Blue)
            }
        } else if (selectedTab == "Overview") {
            LazyColumn(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                item {
                    Text("Visão geral da plataforma", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                    Text("Resumo actualizado da área de administração do Discover.", color = Muted, fontSize = 12.sp)
                    Spacer(Modifier.height(17.dp))
                    overview?.let { StatsGrid(it) }
                }
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("A aguardar revisão", color = Ink, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        TextButton(onClick = { onTab("Review") }) { Text("Ver fila →", color = Blue, fontSize = 11.sp) }
                    }
                }
                if (queue.isEmpty()) item { EmptyPanel("Tudo em dia", "Não existem submissões à espera de revisão.") }
                else items(queue.take(4), key = { it.id }) { item ->
                    ReviewCard(
                        item = item,
                        adminRole = adminRole,
                        disabled = isWorking,
                        reviewLoaded = previewTarget?.id == item.id && previewDetail != null && !isLoadingPreview,
                        onApprove = onApprove,
                        onRequestChanges = onRequestChanges,
                        onReject = onReject,
                        onPreview = onPreview
                    )
                }
                item { Spacer(Modifier.height(24.dp)) }
            }
        } else if (selectedTab == "Review") {
            Column(modifier = Modifier.fillMaxSize()) {
                Text("Revisão de submissões", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("${queue.size} submissão(ões) na fila actual", color = Muted, fontSize = 12.sp)
                Spacer(Modifier.height(14.dp))
                if (queue.isEmpty()) EmptyPanel("Sem submissões pendentes", "As novas submissões dos criadores aparecerão aqui.")
                else LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(queue, key = { it.id }) { item ->
                        ReviewCard(
                        item = item,
                        adminRole = adminRole,
                        disabled = isWorking,
                        reviewLoaded = previewTarget?.id == item.id && previewDetail != null && !isLoadingPreview,
                        onApprove = onApprove,
                        onRequestChanges = onRequestChanges,
                        onReject = onReject,
                        onPreview = onPreview
                    )
                    }
                }
            }
        } else {
            WorkspaceList(
                section = selectedTab,
                items = workspaceItems,
                disabled = isWorking,
                onAction = onWorkspaceAction,
                onChangeAdminRole = onChangeAdminRole,
                onUpdateSetting = onUpdateSetting,
                onDiscoveryDecision = onDiscoveryDecision,
                onPermanentDelete = onPermanentDelete,
                onCreateCategory = onCreateCategory,
                adminRole = adminRole
            )
        }
    }

    if (previewTarget != null) {
        val item = previewTarget!!
        val detail = previewDetail
        if (isLoadingPreview || detail == null) {
            AlertDialog(
                onDismissRequest = onClosePreview,
                containerColor = Panel,
                title = { Text("A carregar a ficha completa", color = Ink) },
                text = { Row(verticalAlignment = Alignment.CenterVertically) {
                    CircularProgressIndicator(color = Blue, modifier = Modifier.size(24.dp))
                    Spacer(Modifier.width(12.dp))
                    Text("A preparar textos, imagens, ligações e detalhes…", color = Muted, fontSize = 12.sp)
                } },
                confirmButton = { TextButton(onClick = onClosePreview) { Text("Fechar", color = Muted) } }
            )
        } else {
            ReviewDetailDialog(
                item = item,
                detail = detail,
                adminRole = adminRole,
                isWorking = isWorking,
                onDismiss = onClosePreview,
                onApprove = { onApprove(item); onClosePreview() },
                onRequestChanges = { onRequestChanges(item); onClosePreview() },
                onReject = { onReject(item); onClosePreview() }
            )
        }
    }
}

@Composable
private fun WorkspaceList(
    section: String,
    items: List<WorkspaceItem>,
    disabled: Boolean,
    onAction: (WorkspaceItem) -> Unit,
    onChangeAdminRole: (WorkspaceItem, String) -> Unit,
    onUpdateSetting: (WorkspaceItem, String) -> Unit,
    onDiscoveryDecision: (WorkspaceItem, String) -> Unit,
    onPermanentDelete: (WorkspaceItem) -> Unit,
    onCreateCategory: (String, String, String, String, String) -> Unit,
    adminRole: String
) {
    var roleTarget by remember { mutableStateOf<WorkspaceItem?>(null) }
    var selectedRole by remember { mutableStateOf("editor") }
    var settingsTarget by remember { mutableStateOf<WorkspaceItem?>(null) }
    var settingsJson by remember { mutableStateOf("{}") }
    var categoryDialog by remember { mutableStateOf(false) }
    var categoryNameEn by remember { mutableStateOf("") }
    var categoryNamePt by remember { mutableStateOf("") }
    var categorySlug by remember { mutableStateOf("") }
    var categoryDescriptionEn by remember { mutableStateOf("") }
    var categoryDescriptionPt by remember { mutableStateOf("") }
    val adminRoles = listOf("administrator", "editor", "moderator", "analyst")
    val actionLabel = when (section) {
        "Discoveries" -> "Gerir estado de publicação"
        "Creators" -> "Verificar / retirar verificação"
        "Users" -> "Suspender / reactivar"
        "Categories" -> "Activar / desactivar"
        "Reports" -> "Resolver denúncia"
        "Rights" -> "Registar acção tomada"
        "Admins" -> "Desactivar acesso administrativo"
        else -> ""
    }
    Column(modifier = Modifier.fillMaxSize()) {
        Text(sectionLabel(section), color = Ink, fontSize = 25.sp, fontWeight = FontWeight.Bold)
        Text(
            when (section) {
                "Discoveries" -> "Gere as descobertas publicadas e não publicadas."
                "Creators" -> "Consulta os perfis públicos dos criadores e o estado de verificação."
                "Users" -> "Gere o acesso às contas e as permissões administrativas."
                "Categories" -> "Organiza o catálogo de descobertas e cria categorias em português e inglês."
                "Reports" -> "Analisa as denúncias enviadas pelos visitantes."
                "Rights" -> "Trata pedidos de direitos de autor, marcas e remoção de conteúdos."
                "Settings" -> "Altera a configuração da plataforma e as opções de optimização para pesquisa."
                "Analytics" -> "Consulta as métricas da plataforma e das publicações."
                "Audit" -> "Consulta as acções administrativas recentes."
                "Admins" -> "Controla os acessos da equipa administrativa. Área exclusiva do proprietário."
                else -> "Gestão geral da plataforma."
            },
            color = Muted,
            fontSize = 12.sp
        )
        Spacer(Modifier.height(14.dp))
        if (section == "Categories") {
            OutlinedButton(
                onClick = { categoryDialog = true },
                enabled = !disabled,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(10.dp)
            ) { Text("＋  Criar categoria", fontSize = 11.sp) }
            Spacer(Modifier.height(8.dp))
        }
        if (items.isEmpty()) {
            EmptyPanel("Sem registos", "Ainda não existem dados nesta área.")
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(items, key = { it.id }) { item ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(17.dp),
                        colors = CardDefaults.cardColors(containerColor = Panel)
                    ) {
                        Column(modifier = Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(if (section == "Analytics") metricLabel(item.title) else item.title, color = Ink, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                                if (item.status.isNotBlank()) {
                                    Text(statusLabel(item.status), color = Teal, fontSize = 9.sp)
                                }
                            }
                            if (item.subtitle.isNotBlank()) Text(item.subtitle, color = Muted, fontSize = 11.sp)
                            if (item.detail.isNotBlank()) Text(detailLabel(section, item.detail).take(260), color = Color(0xFFBDCAE0), fontSize = 10.sp, lineHeight = 15.sp)
                            if (section == "Discoveries") {
                                when (item.status) {
                                    "approved" -> OutlinedButton(
                                        onClick = { onAction(item) }, enabled = !disabled,
                                        modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(10.dp)
                                    ) { Text("Publicar descoberta aprovada", fontSize = 10.sp) }
                                    "published" -> {
                                        OutlinedButton(
                                            onClick = { onAction(item) }, enabled = !disabled,
                                            modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(10.dp)
                                        ) { Text(if (item.detail.contains("featured=true")) "Retirar destaque" else "Destacar descoberta", fontSize = 10.sp) }
                                        OutlinedButton(
                                            onClick = { onDiscoveryDecision(item, "archive") }, enabled = !disabled,
                                            modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(10.dp)
                                        ) { Text("Arquivar descoberta", fontSize = 10.sp) }
                                        if (adminRole == "owner" || adminRole == "administrator") {
                                            OutlinedButton(
                                                onClick = { onDiscoveryDecision(item, "remove") }, enabled = !disabled,
                                                modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(10.dp)
                                            ) { Text("Retirar da plataforma", fontSize = 10.sp) }
                                        }
                                    }
                                    "archived", "removed", "rejected" -> Unit
                                }
                                if (adminRole == "owner") {
                                    OutlinedButton(
                                        onClick = { onPermanentDelete(item) },
                                        enabled = !disabled,
                                        modifier = Modifier.fillMaxWidth(),
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Red)
                                    ) { Text("Apagar tudo definitivamente", fontSize = 10.sp) }
                                }
                            } else if (section == "Settings" &&
                                (adminRole == "owner" || adminRole == "administrator" || (adminRole == "editor" && item.id == "site.seo"))) {
                                OutlinedButton(
                                    onClick = {
                                        settingsTarget = item
                                        settingsJson = item.detail.ifBlank { "{}" }
                                    },
                                    enabled = !disabled,
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(10.dp)
                                ) { Text("Editar configuração", fontSize = 10.sp) }
                            } else if (actionLabel.isNotBlank() && !(section == "Admins" && item.status.startsWith("owner"))) {
                                OutlinedButton(
                                    onClick = { onAction(item) },
                                    enabled = !disabled,
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(10.dp)
                                ) { Text(actionLabel, fontSize = 10.sp) }
                            }
                            if (section == "Admins" && !item.status.startsWith("owner")) {
                                OutlinedButton(
                                    onClick = {
                                        roleTarget = item
                                        selectedRole = item.status.substringBefore(" ·").lowercase()
                                            .takeIf { it in adminRoles } ?: "analyst"
                                    },
                                    enabled = !disabled,
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(10.dp)
                                ) { Text("Alterar função / reactivar", fontSize = 10.sp) }
                            }
                            if (section == "Users" && item.status == "active" && adminRole == "owner") {
                                OutlinedButton(
                                    onClick = {
                                        roleTarget = item
                                        selectedRole = "analyst"
                                    },
                                    enabled = !disabled,
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(10.dp)
                                ) { Text("Conceder acesso administrativo", fontSize = 10.sp) }
                            }
                        }
                    }
                }
                item { Spacer(Modifier.height(25.dp)) }
            }
        }
    }

    settingsTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { settingsTarget = null },
            title = { Text("Editar configuração da plataforma", color = Ink) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(target.id, color = Muted, fontSize = 11.sp)
                    OutlinedTextField(
                        value = settingsJson,
                        onValueChange = { settingsJson = it },
                        modifier = Modifier.fillMaxWidth(),
                        minLines = 5,
                        maxLines = 12,
                        label = { Text("Valor em formato JSON") },
                        colors = darkFieldColors()
                    )
                    Text("Introduz um JSON válido. Exemplo: {\"public_indexing_enabled\":false}", color = Muted, fontSize = 10.sp)
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    onUpdateSetting(target, settingsJson)
                    settingsTarget = null
                }, enabled = !disabled) { Text("Guardar configuração", color = Blue) }
            },
            dismissButton = {
                TextButton(onClick = { settingsTarget = null }) { Text("Cancelar", color = Muted) }
            }
        )
    }

    if (categoryDialog) {
        AlertDialog(
            onDismissRequest = { categoryDialog = false },
            title = { Text("Criar categoria bilingue", color = Ink) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
                    OutlinedTextField(value = categoryNameEn, onValueChange = { categoryNameEn = it }, label = { Text("Nome em inglês") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryNamePt, onValueChange = { categoryNamePt = it }, label = { Text("Nome em português") }, colors = darkFieldColors())
                    OutlinedTextField(value = categorySlug, onValueChange = { categorySlug = it }, label = { Text("Identificador (minúsculas e hífenes)") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryDescriptionEn, onValueChange = { categoryDescriptionEn = it }, label = { Text("Descrição em inglês") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryDescriptionPt, onValueChange = { categoryDescriptionPt = it }, label = { Text("Descrição em português") }, colors = darkFieldColors())
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onCreateCategory(categoryNameEn, categoryNamePt, categorySlug, categoryDescriptionEn, categoryDescriptionPt)
                        categoryDialog = false
                        categoryNameEn = ""; categoryNamePt = ""; categorySlug = ""
                        categoryDescriptionEn = ""; categoryDescriptionPt = ""
                    },
                    enabled = !disabled && categoryNameEn.isNotBlank() && categoryNamePt.isNotBlank() && categorySlug.isNotBlank()
                ) { Text("Criar categoria", color = Blue) }
            },
            dismissButton = {
                TextButton(onClick = { categoryDialog = false }) { Text("Cancelar", color = Muted) }
            }
        )
    }

    roleTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { roleTarget = null },
            title = { Text(if (section == "Users") "Conceder acesso administrativo" else "Gerir função administrativa", color = Ink) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(target.title, color = Muted, fontSize = 12.sp)
                    adminRoles.forEach { role ->
                        TextButton(onClick = { selectedRole = role }) {
                            Text(
                                (if (selectedRole == role) "●  " else "○  ") + roleLabel(role),
                                color = if (selectedRole == role) Blue else Ink
                            )
                        }
                    }
                    Text("Só o proprietário pode atribuir funções. Guardar também reactiva uma conta administrativa inactiva.", color = Muted, fontSize = 10.sp)
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onChangeAdminRole(target, selectedRole)
                        roleTarget = null
                    },
                    enabled = !disabled
                ) { Text("Guardar função", color = Blue) }
            },
            dismissButton = {
                TextButton(onClick = { roleTarget = null }) { Text("Cancelar", color = Muted) }
            }
        )
    }

}

@Composable
private fun StatsGrid(data: AdminOverview) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatCard("Em revisão", data.pendingReview.toString(), Blue, Modifier.weight(1f))
            StatCard("Publicadas", data.publishedDiscoveries.toString(), Teal, Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatCard("Criadores", data.creators.toString(), Green, Modifier.weight(1f))
            StatCard("Denúncias abertas", data.openReports.toString(), Red, Modifier.weight(1f))
        }
        StatCard("Pedidos de direitos", data.openRightsRequests.toString(), Color(0xFFC1A0FF), Modifier.fillMaxWidth())
    }
}

@Composable
private fun StatCard(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = Panel)
    ) {
        Column(modifier = Modifier.padding(17.dp)) {
            Box(Modifier.size(7.dp).background(accent, CircleShape))
            Spacer(Modifier.height(13.dp))
            Text(value, color = Ink, fontSize = 29.sp, fontWeight = FontWeight.Bold)
            Text(label, color = Muted, fontSize = 11.sp)
        }
    }
}

@Composable
private fun ReviewDetailDialog(
    item: ReviewItem,
    detail: ReviewDetail,
    adminRole: String,
    isWorking: Boolean,
    onDismiss: () -> Unit,
    onApprove: () -> Unit,
    onRequestChanges: () -> Unit,
    onReject: () -> Unit
) {
    val uriHandler = LocalUriHandler.current
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Panel,
        title = {
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text(if (item.submissionType == "edit") "Revisão de alteração publicada" else "Revisão de nova publicação", color = Ink, fontWeight = FontWeight.Bold)
                Text("Por ${detail.creatorName} · @${detail.creatorHandle}", color = Muted, fontSize = 10.sp)
            }
        },
        text = {
            Column(
                modifier = Modifier.fillMaxWidth().heightIn(max = 540.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(13.dp)
            ) {
                if (detail.creatorEmail.isNotBlank()) Text("Conta do criador: ${detail.creatorEmail}", color = Muted, fontSize = 10.sp)
                if (detail.rightsConfirmedAt.isNotBlank()) {
                    Text("Direitos confirmados: ${detail.rightsConfirmedAt} · ${detail.rightsDeclarationVersion}", color = Teal, fontSize = 10.sp)
                }
                if (detail.currentVersion != null) {
                    ReviewVersionSection("VERSÃO ACTUAL PUBLICADA", detail.currentVersion, uriHandler)
                    Text("PROPOSTA DE ALTERAÇÃO", color = Teal, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
                ReviewVersionSection(if (detail.currentVersion != null) "NOVA VERSÃO PROPOSTA" else "CONTEÚDO SUBMETIDO", detail.proposedVersion, uriHandler)
                if (detail.currentVersion != null) {
                    Text("A versão actual continua visível até aprovares esta proposta.", color = Teal, fontSize = 11.sp)
                }
            }
        },
        confirmButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                if (adminRole in listOf("owner", "administrator", "editor", "moderator")) {
                    Button(onClick = onApprove, enabled = !isWorking, colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1C775F))) {
                        Text("Aprovar", fontSize = 11.sp)
                    }
                }
                if (adminRole in listOf("owner", "administrator", "moderator")) {
                    TextButton(onClick = onRequestChanges, enabled = !isWorking) { Text("Pedir alterações", color = Blue, fontSize = 10.sp) }
                    TextButton(onClick = onReject, enabled = !isWorking) { Text("Rejeitar", color = Red, fontSize = 10.sp) }
                }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Fechar", color = Muted) }
        }
    )
}

@Composable
private fun ReviewVersionSection(
    heading: String,
    version: ReviewVersion,
    uriHandler: androidx.compose.ui.platform.UriHandler
) {
    Column(verticalArrangement = Arrangement.spacedBy(7.dp)) {
        Text(heading, color = Blue, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
        Text(version.title, color = Ink, fontSize = 19.sp, fontWeight = FontWeight.Bold)
        Text(version.tagline, color = Ink, fontSize = 13.sp)
        Text(version.shortDescription, color = Muted, fontSize = 12.sp, lineHeight = 18.sp)
        if (version.fullDescription.isNotBlank()) {
            Text("Descrição completa", color = Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            Text(version.fullDescription, color = Muted, fontSize = 11.sp, lineHeight = 17.sp)
        }
        if (version.categories.isNotEmpty()) Text("Categorias: ${version.categories.joinToString()}", color = Muted, fontSize = 10.sp)
        if (version.tags.isNotEmpty()) Text("Etiquetas: ${version.tags.joinToString()}", color = Muted, fontSize = 10.sp)
        if (version.itemType.isNotBlank()) Text("Tipo: ${itemTypeLabel(version.itemType)}", color = Muted, fontSize = 10.sp)
        if (version.detailsJson.isNotBlank() && version.detailsJson != "{}") {
            Text("Detalhes e especificações", color = Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            Text(version.detailsJson, color = Muted, fontSize = 10.sp, lineHeight = 15.sp)
        }
        if (version.primaryUrl.isNotBlank()) {
            OutlinedButton(
                onClick = { runCatching { uriHandler.openUri(version.primaryUrl) } },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(10.dp)
            ) { Text("Abrir ligação principal ↗", fontSize = 10.sp) }
        }
        if (version.media.isNotEmpty()) {
            Text("Imagens e fotografias", color = Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            version.media.forEach { media ->
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    AsyncImage(
                        model = media.url,
                        contentDescription = media.altText.ifBlank { version.title },
                        modifier = Modifier.fillMaxWidth().height(160.dp).clickable {
                            runCatching { uriHandler.openUri(media.url) }
                        },
                        contentScale = ContentScale.Crop
                    )
                    Text("${media.role} · tocar para abrir", color = Muted, fontSize = 9.sp)
                }
            }
        }
        if (version.links.isNotEmpty()) {
            Text("Ligações adicionais", color = Ink, fontSize = 12.sp, fontWeight = FontWeight.Bold)
            version.links.forEach { link ->
                TextButton(onClick = { runCatching { uriHandler.openUri(link.url) } }) {
                    Text("${link.label} ↗", color = Blue, fontSize = 11.sp)
                }
            }
        }
    }
}

@Composable
private fun ReviewCard(
    item: ReviewItem,
    adminRole: String,
    disabled: Boolean,
    reviewLoaded: Boolean,
    onApprove: (ReviewItem) -> Unit,
    onRequestChanges: (ReviewItem) -> Unit,
    onReject: (ReviewItem) -> Unit,
    onPreview: (ReviewItem) -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(19.dp),
        colors = CardDefaults.cardColors(containerColor = Panel)
    ) {
        Column(modifier = Modifier.padding(17.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (item.submissionType == "edit") "ALTERAÇÃO" else "NOVA PUBLICAÇÃO", color = Blue, fontSize = 9.sp, letterSpacing = 1.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text("PENDENTE", color = Teal, fontSize = 9.sp, letterSpacing = 1.sp)
            }
            if (item.submissionType == "edit") {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("VERSÃO ACTUAL", color = Muted, fontSize = 9.sp, letterSpacing = 1.sp, fontWeight = FontWeight.Bold)
                    Text(item.previousTitle, color = Muted, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text(item.previousTagline, color = Muted, fontSize = 10.sp)
                    Text(item.previousShortDescription, color = Muted, fontSize = 10.sp, lineHeight = 15.sp)
                    Text("PROPOSTA DE ALTERAÇÃO", color = Teal, fontSize = 9.sp, letterSpacing = 1.sp, fontWeight = FontWeight.Bold)
                }
            }
            Text(item.title, color = Ink, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Text(item.tagline, color = Color(0xFFD1DDF1), fontSize = 12.sp)
            Text(item.shortDescription, color = Muted, fontSize = 11.sp, lineHeight = 17.sp)
            if (item.submissionType == "edit") {
                Text("A versão publicada continua visível até esta alteração ser aprovada.", color = Teal, fontSize = 10.sp, lineHeight = 15.sp)
            }
            Text("Por ${item.creatorName}  ·  @${item.creatorHandle}", color = Muted, fontSize = 10.sp)
            OutlinedButton(
                onClick = { onPreview(item) },
                enabled = !disabled,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(11.dp)
            ) { Text("Abrir ficha completa · textos, fotografias e ligações", fontSize = 10.sp) }
            if (!reviewLoaded) {
                Text("A aprovação fica disponível depois de abrir a ficha completa.", color = Muted, fontSize = 10.sp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (adminRole in listOf("owner", "administrator", "editor", "moderator")) {
                    Button(
                        onClick = { onApprove(item) },
                        enabled = !disabled && reviewLoaded,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(11.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1C775F))
                    ) { Text("Aprovar", fontSize = 11.sp) }
                }
                if (adminRole in listOf("owner", "administrator", "moderator")) {
                    OutlinedButton(
                        onClick = { onRequestChanges(item) },
                        enabled = !disabled && reviewLoaded,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(11.dp)
                    ) { Text("Alterações", fontSize = 11.sp) }
                    OutlinedButton(
                        onClick = { onReject(item) },
                        enabled = !disabled && reviewLoaded,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(11.dp),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Red)
                    ) { Text("Rejeitar", fontSize = 11.sp) }
                }
            }
        }
    }
}

@Composable
private fun EmptyPanel(title: String, body: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = Panel)
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(25.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text("✓", color = Green, fontSize = 28.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(8.dp))
            Text(title, color = Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            Text(body, color = Muted, fontSize = 11.sp)
        }
    }
}

@Composable
private fun TabPill(label: String, selected: Boolean, onClick: () -> Unit) {
    if (selected) {
        Button(onClick = onClick, shape = RoundedCornerShape(12.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 14.dp, vertical = 8.dp)) {
            Text(label, fontSize = 11.sp)
        }
    } else {
        OutlinedButton(onClick = onClick, shape = RoundedCornerShape(12.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 14.dp, vertical = 8.dp)) {
            Text(label, fontSize = 11.sp, color = Muted)
        }
    }
}

@Composable
private fun BrandMark(size: Int = 44) {
    Box(
        modifier = Modifier
            .size(size.dp)
            .background(
                Brush.linearGradient(listOf(Blue, Teal)),
                RoundedCornerShape(14.dp)
            ),
        contentAlignment = Alignment.Center
    ) {
        Text("N", color = Midnight, fontSize = (size * 0.55).sp, fontWeight = FontWeight.Black)
    }
}

@Composable
private fun darkFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = Blue,
    unfocusedBorderColor = Color(0xFF344660),
    focusedLabelColor = Blue,
    unfocusedLabelColor = Muted,
    focusedTextColor = Ink,
    unfocusedTextColor = Ink,
    cursorColor = Blue
)

@Composable
private fun LoadingScreen() {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            CircularProgressIndicator(color = Blue)
            Spacer(Modifier.height(14.dp))
            Text("A proteger a sessão de administração…", color = Muted, fontSize = 12.sp)
        }
    }
}

private fun sectionLabel(section: String): String = when (section) {
    "Overview" -> "Visão geral"
    "Review" -> "Revisão"
    "Discoveries" -> "Descobertas"
    "Creators" -> "Criadores"
    "Users" -> "Utilizadores"
    "Categories" -> "Categorias"
    "Reports" -> "Denúncias"
    "Rights" -> "Direitos"
    "Settings" -> "Configurações"
    "Analytics" -> "Estatísticas"
    "Audit" -> "Registo de actividades"
    "Admins" -> "Administradores"
    else -> section
}

private fun roleLabel(role: String): String = when (role.lowercase()) {
    "owner" -> "Proprietário"
    "administrator" -> "Administrador"
    "editor" -> "Editor"
    "moderator" -> "Moderador"
    "analyst" -> "Analista"
    else -> role
}

private fun statusLabel(status: String): String {
    val parts = status.split(" · ")
    val raw = parts.firstOrNull().orEmpty().lowercase()
    val label = when (raw) {
        "pending", "pending_review", "in_review" -> "Pendente"
        "approved" -> "Aprovada"
        "published" -> "Publicada"
        "archived" -> "Arquivada"
        "removed" -> "Removida"
        "rejected" -> "Rejeitada"
        "active" -> "Activo"
        "inactive" -> "Inactivo"
        "suspended" -> "Suspensa"
        "verified" -> "Verificado"
        "unverified" -> "Não verificado"
        "received" -> "Recebido"
        "reviewing" -> "Em análise"
        "resolved" -> "Resolvido"
        "action_taken" -> "Acção tomada"
        "metric" -> "Métrica"
        "status" -> "Estado"
        else -> roleLabel(raw).takeIf { it != raw } ?: raw.replace('_', ' ').replaceFirstChar { it.uppercase() }
    }
    if (parts.size < 2) return label
    val qualifier = when (parts[1].lowercase()) {
        "active" -> "Activo"
        "inactive" -> "Inactivo"
        else -> parts[1]
    }
    return "$label · $qualifier"
}

private fun itemTypeLabel(type: String): String = when (type.lowercase()) {
    "software", "app", "application" -> "Aplicação"
    "tool" -> "Ferramenta"
    "product" -> "Produto"
    "service" -> "Serviço"
    "project" -> "Projecto"
    "art", "artwork" -> "Arte"
    "music" -> "Música"
    "video" -> "Vídeo"
    "website" -> "Sítio Web"
    "other" -> "Outro"
    else -> type.replace('_', ' ').replaceFirstChar { it.uppercase() }
}

private fun detailLabel(section: String, detail: String): String {
    if (detail.isBlank()) return detail
    return when (section) {
        "Discoveries" -> {
            val parts = detail.split(" | ")
            val type = itemTypeLabel(parts.firstOrNull().orEmpty())
            val featured = parts.firstOrNull { it.startsWith("featured=") }
                ?.substringAfter("=")?.toBooleanStrictOrNull()
            if (featured == null) type
            else "$type · Em destaque: ${if (featured) "Sim" else "Não"}"
        }
        "Reports" -> detail
            .replace("content ·", "Conteúdo ·", ignoreCase = true)
            .replace("discovery", "descoberta", ignoreCase = true)
            .replace("creator", "criador", ignoreCase = true)
        "Rights" -> detail
            .replace("copyright", "direitos de autor", ignoreCase = true)
            .replace("trademark", "marca registada", ignoreCase = true)
            .replace("removal", "remoção", ignoreCase = true)
        "Audit" -> detail.replace('.', ' ').replace('_', ' ')
        else -> detail
    }
}

private fun metricLabel(metric: String): String = when (metric.lowercase()) {
    "total_discoveries" -> "Total de descobertas"
    "published_discoveries" -> "Descobertas publicadas"
    "pending_discoveries" -> "Descobertas pendentes"
    "total_creators" -> "Total de criadores"
    "verified_creators" -> "Criadores verificados"
    "total_users" -> "Total de utilizadores"
    "open_reports" -> "Denúncias abertas"
    "open_rights_requests" -> "Pedidos de direitos em aberto"
    "discoveries_by_status" -> "Descobertas por estado"
    else -> metric.replace('_', ' ').replaceFirstChar { it.uppercase() }
}

private fun readableError(raw: String): String = when {
    raw.contains("owner_access_required") ->
        "Esta aplicação está reservada à conta proprietária do Nexauren Discover."
    raw.contains("admin_access_required") ->
        "Esta conta não tem permissões administrativas no Nexauren Discover."
    raw.contains("verified_email_required") ->
        "Confirma o endereço de e-mail da tua conta Google para continuar."
    raw.contains("OPERATION_NOT_ALLOWED") ->
        "O início de sessão com Google não está activo no Firebase."
    raw.contains("INVALID_IDP_RESPONSE") || raw.contains("invalid_idp_response") ->
        "A Google não conseguiu validar a autenticação. Tenta novamente."
    raw.contains("USER_DISABLED") ->
        "Esta conta foi desactivada."
    raw.contains("TOO_MANY_ATTEMPTS") ->
        "Foram feitas demasiadas tentativas. Aguarda um pouco e tenta novamente."
    raw.contains("database_unavailable") ->
        "A base de dados do Discover está temporariamente indisponível."
    raw.contains("NetworkError") || raw.contains("network") ->
        "Falha de ligação. Verifica a Internet e tenta novamente."
    raw.isBlank() ->
        "Ocorreu um erro inesperado. Tenta novamente."
    else -> raw.replace('_', ' ').take(220)
}
