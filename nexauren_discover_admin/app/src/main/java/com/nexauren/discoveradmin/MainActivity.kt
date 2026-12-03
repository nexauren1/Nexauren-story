package com.nexauren.discoveradmin

import android.os.Bundle
import android.view.WindowManager
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nexauren.discoveradmin.data.AdminAuthRepository
import com.nexauren.discoveradmin.data.AdminOverview
import com.nexauren.discoveradmin.data.AdminSession
import com.nexauren.discoveradmin.data.DiscoverAdminApi
import com.nexauren.discoveradmin.data.ReviewItem
import com.nexauren.discoveradmin.data.SecureTokenStore
import com.nexauren.discoveradmin.data.WorkspaceItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private val Midnight = Color(0xFF09101D)
private val Panel = Color(0xFF121D30)
private val Ink = Color(0xFFEAF1FF)
private val Muted = Color(0xFF9BAEC9)
private val Blue = Color(0xFF7AA4FF)
private val Teal = Color(0xFF64D6D8)
private val Green = Color(0xFF72D7B0)
private val Red = Color(0xFFFF899B)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )
        setContent { NexaurenAdminApp() }
    }
}

@Composable
private fun NexaurenAdminApp() {
    val context = androidx.compose.ui.platform.LocalContext.current
    val tokenStore = remember { SecureTokenStore(context.applicationContext) }
    val authRepository = remember { AdminAuthRepository(tokenStore) }
    val credentialManager = remember(context) { CredentialManager.create(context) }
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

    suspend fun refreshSection(token: String, section: String) {
        isLoading = true
        try {
            adminRole = withContext(Dispatchers.IO) { api.getRole(token) }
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
            val rawError = e.message.orEmpty()
            error = readableError(rawError)
            workspaceItems = emptyList()
            if (rawError.contains("admin_access_required") || rawError.contains("verified_email_required")) {
                // Do not leave an unauthorised account inside the admin dashboard.
                authRepository.signOut()
                session = null
                adminRole = ""
                overview = null
                queue = emptyList()
            }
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
                        googleConfigured = BuildConfig.GOOGLE_WEB_CLIENT_ID.isNotBlank(),
                        onGoogleSignIn = {
                            scope.launch {
                                isWorking = true
                                error = ""
                                try {
                                    val webClientId = BuildConfig.GOOGLE_WEB_CLIENT_ID
                                    check(webClientId.isNotBlank()) {
                                        "A autenticação Google ainda não foi configurada nesta versão."
                                    }
                                    val googleOption = GetGoogleIdOption.Builder()
                                        .setFilterByAuthorizedAccounts(false)
                                        .setServerClientId(webClientId)
                                        .setAutoSelectEnabled(false)
                                        .build()
                                    val request = GetCredentialRequest.Builder()
                                        .addCredentialOption(googleOption)
                                        .build()
                                    val result = credentialManager.getCredential(context, request)
                                    val credential = result.credential as? CustomCredential
                                        ?: throw IllegalStateException("O Google não devolveu uma credencial compatível.")
                                    check(credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                                        "O tipo de credencial Google recebido não é válido."
                                    }
                                    val googleToken = GoogleIdTokenCredential.createFrom(credential.data).idToken
                                    session = authRepository.signInWithGoogle(googleToken)
                                } catch (e: GetCredentialException) {
                                    error = if (e.message.orEmpty().contains("cancel", ignoreCase = true)) {
                                        "Início de sessão cancelado."
                                    } else readableError(e.message.orEmpty())
                                } catch (e: Exception) {
                                    error = readableError(e.message.orEmpty())
                                } finally {
                                    isWorking = false
                                }
                            }
                        },
                        onSignIn = { email, password ->
                            scope.launch {
                                isWorking = true
                                error = ""
                                try {
                                    session = authRepository.signIn(email, password)
                                } catch (e: Exception) {
                                    error = readableError(e.message.orEmpty())
                                } finally {
                                    isWorking = false
                                }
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
                                                    else -> throw IllegalStateException("Só é possível publicar descobertas aprovadas. As publicadas podem ser destacadas ou deixar de estar em destaque.")
                                                }
                                                "Creators" -> api.verifyCreator(current.idToken, item.id, if (item.status == "verified") "unverified" else "verified")
                                                "Users" -> api.setUserStatus(current.idToken, item.id, if (item.status == "suspended") "active" else "suspended")
                                                "Admins" -> api.deactivateAdmin(current.idToken, item.id)
                                                "Categories" -> api.setCategoryActive(current.idToken, item.id, item.status != "active")
                                                "Reports" -> api.updateReport(current.idToken, item.id, "resolved", "Resolvido na aplicação de administração Nexauren Discover.")
                                                "Rights" -> api.updateRightsRequest(current.idToken, item.id, "action_taken", "Pedido analisado na aplicação de administração Nexauren Discover.")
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
                                                "Esta descoberta foi removida após uma análise das regras da plataforma."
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
                                    withContext(Dispatchers.IO) { api.decide(session!!.idToken, item.id, "approve") }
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
                        if (isReject) "Esta decisão vai rejeitar a submissão. Explica o motivo ao criador."
                        else "Descreve as alterações que o criador deve fazer antes de voltar a submeter.",
                        color = Muted,
                        fontSize = 13.sp
                    )
                    OutlinedTextField(
                        value = decisionNote,
                        onValueChange = { decisionNote = it },
                        modifier = Modifier.fillMaxWidth(),
                        minLines = 3,
                        placeholder = { Text("Mensagem visível para o criador") },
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
                                    api.decide(session!!.idToken, target.id, decisionType, decisionNote.trim())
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
    googleConfigured: Boolean,
    onGoogleSignIn: () -> Unit,
    onSignIn: (String, String) -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    Box(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(28.dp),
            colors = CardDefaults.cardColors(containerColor = Panel),
            elevation = CardDefaults.cardElevation(defaultElevation = 12.dp)
        ) {
            Column(
                modifier = Modifier.padding(26.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    BrandMark()
                    Spacer(Modifier.width(13.dp))
                    Column {
                        Text("NEXAUREN", fontWeight = FontWeight.ExtraBold, letterSpacing = 2.sp, color = Ink)
                        Text("DISCOVER  ·  ADMINISTRAÇÃO", fontSize = 10.sp, letterSpacing = 2.sp, color = Blue)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text("Gere a plataforma de descobertas.", fontSize = 27.sp, lineHeight = 33.sp, fontWeight = FontWeight.Bold, color = Ink)
                Text(
                    "Gestão segura de submissões, criadores e operações da plataforma.",
                    color = Muted,
                    fontSize = 13.sp,
                    lineHeight = 20.sp
                )
                OutlinedButton(
                    onClick = onGoogleSignIn,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    enabled = !isWorking && googleConfigured,
                    shape = RoundedCornerShape(14.dp)
                ) {
                    if (isWorking) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                            Text("G", color = Color(0xFF4285F4), fontSize = 20.sp, fontWeight = FontWeight.Black)
                            Spacer(Modifier.width(12.dp))
                            Text("Continuar com Google", color = Ink, fontWeight = FontWeight.Bold)
                        }
                    }
                }
                if (!googleConfigured) {
                    Text(
                        "O acesso Google está preparado, mas falta configurar o ID de cliente Web do Firebase nesta compilação.",
                        color = Muted,
                        fontSize = 10.sp,
                        lineHeight = 15.sp
                    )
                }
                Text("OU ENTRA COM E-MAIL", color = Blue, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.2.sp)
                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("E-mail de administrador") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    colors = darkFieldColors()
                )
                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Palavra-passe") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    colors = darkFieldColors()
                )
                if (error.isNotBlank()) Text(error, color = Red, fontSize = 12.sp, lineHeight = 18.sp)
                Button(
                    onClick = { onSignIn(email, password) },
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    enabled = !isWorking && email.isNotBlank() && password.isNotBlank(),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    if (isWorking) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                    else Text("Entrar com e-mail", fontWeight = FontWeight.Bold)
                }
                Text(
                    "O acesso está limitado à conta autorizada pelo proprietário da plataforma.",
                    color = Muted,
                    fontSize = 10.sp,
                    lineHeight = 16.sp
                )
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
    onCreateCategory: (String, String, String, String, String) -> Unit,
    onApprove: (ReviewItem) -> Unit,
    onRequestChanges: (ReviewItem) -> Unit,
    onReject: (ReviewItem) -> Unit,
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
                    Text("ADMINISTRAÇÃO DISCOVER", fontWeight = FontWeight.Bold, letterSpacing = 1.3.sp, color = Ink, fontSize = 12.sp)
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
                    Text("Resumo actualizado da área de administração Discover.", color = Muted, fontSize = 12.sp)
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
                if (queue.isEmpty()) item { EmptyPanel("Tudo em ordem", "Não existem submissões à espera de revisão.") }
                else items(queue.take(4), key = { it.id }) { item ->
                    ReviewCard(item, adminRole, isWorking, onApprove, onRequestChanges, onReject)
                }
                item { Spacer(Modifier.height(24.dp)) }
            }
        } else if (selectedTab == "Review") {
            Column(modifier = Modifier.fillMaxSize()) {
                Text("Revisão de submissões", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("${queue.size} elemento(s) na fila actual", color = Muted, fontSize = 12.sp)
                Spacer(Modifier.height(14.dp))
                if (queue.isEmpty()) EmptyPanel("Sem submissões pendentes", "As novas submissões dos criadores aparecerão aqui.")
                else LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(queue, key = { it.id }) { item ->
                        ReviewCard(item, adminRole, isWorking, onApprove, onRequestChanges, onReject)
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
                onCreateCategory = onCreateCategory,
                adminRole = adminRole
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
        "Discoveries" -> "Gerir publicação"
        "Creators" -> "Verificar / retirar verificação"
        "Users" -> "Suspender / reactivar"
        "Categories" -> "Activar / desactivar"
        "Reports" -> "Resolver denúncia"
        "Rights" -> "Marcar como tratado"
        "Admins" -> "Desactivar acesso de administrador"
        else -> ""
    }
    Column(modifier = Modifier.fillMaxSize()) {
        Text(sectionLabel(section), color = Ink, fontSize = 25.sp, fontWeight = FontWeight.Bold)
        Text(
            when (section) {
                "Discoveries" -> "Gere as descobertas publicadas e não publicadas."
                "Creators" -> "Analisa os perfis públicos dos criadores e o estado de verificação."
                "Users" -> "Gere o acesso às contas. Reservado ao proprietário e aos administradores."
                "Categories" -> "Organiza o catálogo de descobertas e adiciona categorias em dois idiomas."
                "Reports" -> "Analisa as denúncias enviadas pelos visitantes."
                "Rights" -> "Trata pedidos relacionados com direitos de autor, marcas e remoções."
                "Settings" -> "Edita a configuração da plataforma e as opções de SEO."
                "Analytics" -> "Indicadores da plataforma e das publicações."
                "Audit" -> "Acções administrativas recentes."
                "Admins" -> "Gestão de acessos da equipa, exclusiva do proprietário."
                else -> "Gestão da plataforma."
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
            EmptyPanel("Sem registos para apresentar", "Ainda não existem dados nesta secção ou o teu nível de acesso não permite consultá-la.")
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
                                Text(item.title, color = Ink, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                                if (item.status.isNotBlank()) {
                                    Text(statusLabel(item.status), color = Teal, fontSize = 9.sp)
                                }
                            }
                            if (item.subtitle.isNotBlank()) Text(item.subtitle, color = Muted, fontSize = 11.sp)
                            if (item.detail.isNotBlank()) Text(item.detail.take(260), color = Color(0xFFBDCAE0), fontSize = 10.sp, lineHeight = 15.sp)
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
                                            ) { Text("Remover descoberta", fontSize = 10.sp) }
                                        }
                                    }
                                    "archived", "removed", "rejected" -> Unit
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
                                ) { Text("Editar configuração (JSON)", fontSize = 10.sp) }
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
                                ) { Text("Conceder acesso de administrador", fontSize = 10.sp) }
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
                        label = { Text("Valor JSON") },
                        colors = darkFieldColors()
                    )
                    Text("Introduz JSON válido. Exemplo: {\"public_indexing_enabled\":false}", color = Muted, fontSize = 10.sp)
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
                    OutlinedTextField(value = categoryNameEn, onValueChange = { categoryNameEn = it }, label = { Text("Nome (inglês)") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryNamePt, onValueChange = { categoryNamePt = it }, label = { Text("Nome (português)") }, colors = darkFieldColors())
                    OutlinedTextField(value = categorySlug, onValueChange = { categorySlug = it }, label = { Text("Identificador (minúsculas-com-hífens)") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryDescriptionEn, onValueChange = { categoryDescriptionEn = it }, label = { Text("Descrição (inglês)") }, colors = darkFieldColors())
                    OutlinedTextField(value = categoryDescriptionPt, onValueChange = { categoryDescriptionPt = it }, label = { Text("Descrição (português)") }, colors = darkFieldColors())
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
            title = { Text(if (section == "Users") "Conceder acesso de administrador" else "Gerir função de administrador", color = Ink) },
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
                    Text("Só o proprietário pode atribuir funções. Guardar também reactivará um membro inactivo.", color = Muted, fontSize = 10.sp)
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
private fun ReviewCard(
    item: ReviewItem,
    adminRole: String,
    disabled: Boolean,
    onApprove: (ReviewItem) -> Unit,
    onRequestChanges: (ReviewItem) -> Unit,
    onReject: (ReviewItem) -> Unit
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(19.dp),
        colors = CardDefaults.cardColors(containerColor = Panel)
    ) {
        Column(modifier = Modifier.padding(17.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(itemTypeLabel(item.itemType), color = Blue, fontSize = 9.sp, letterSpacing = 1.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text("PENDENTE", color = Teal, fontSize = 9.sp, letterSpacing = 1.sp)
            }
            Text(item.title, color = Ink, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            Text(item.tagline, color = Color(0xFFD1DDF1), fontSize = 12.sp)
            Text(item.shortDescription, color = Muted, fontSize = 11.sp, lineHeight = 17.sp)
            Text("Por ${item.creatorName}  ·  @${item.creatorHandle}", color = Muted, fontSize = 10.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (adminRole in listOf("owner", "administrator", "editor", "moderator")) {
                    Button(
                        onClick = { onApprove(item) },
                        enabled = !disabled,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(11.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1C775F))
                    ) { Text("Aprovar", fontSize = 11.sp) }
                }
                if (adminRole in listOf("owner", "administrator", "moderator")) {
                    OutlinedButton(
                        onClick = { onRequestChanges(item) },
                        enabled = !disabled,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(11.dp)
                    ) { Text("Alterações", fontSize = 11.sp) }
                    OutlinedButton(
                        onClick = { onReject(item) },
                        enabled = !disabled,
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
    "Analytics" -> "Análises"
    "Audit" -> "Registo"
    "Admins" -> "Administradores"
    else -> section
}

private fun statusLabel(raw: String): String {
    fun one(value: String): String = when (value.lowercase()) {
        "pending" -> "Pendente"
        "pending_review" -> "Em revisão"
        "published" -> "Publicado"
        "approved" -> "Aprovado"
        "archived" -> "Arquivado"
        "removed" -> "Removido"
        "rejected" -> "Rejeitado"
        "verified" -> "Verificado"
        "unverified" -> "Não verificado"
        "suspended" -> "Suspenso"
        "active" -> "Activo"
        "inactive" -> "Inactivo"
        "resolved" -> "Resolvido"
        "open" -> "Aberto"
        "draft" -> "Rascunho"
        "draft" -> "Rascunho"
        "action_taken" -> "Acção tomada"
        "owner" -> "Proprietário"
        "administrator" -> "Administrador"
        "editor" -> "Editor"
        "moderator" -> "Moderador"
        "analyst" -> "Analista"
        else -> value.replace('_', ' ').replaceFirstChar { it.uppercase() }
    }
    return raw.split(" · ").joinToString(" · ") { one(it) }
}

private fun roleLabel(role: String): String = when (role.lowercase()) {
    "owner" -> "Proprietário"
    "administrator" -> "Administrador"
    "editor" -> "Editor"
    "moderator" -> "Moderador"
    "analyst" -> "Analista"
    else -> role.replace('_', ' ').replaceFirstChar { it.uppercase() }
}

private fun itemTypeLabel(type: String): String = when (type.lowercase()) {
    "software" -> "APLICAÇÃO"
    "app" -> "APLICAÇÃO"
    "service" -> "SERVIÇO"
    "website" -> "SÍTIO WEB"
    "creative_work" -> "TRABALHO CRIATIVO"
    "other" -> "OUTRO"
    else -> type.replace('_', ' ').uppercase()
}

private fun metricLabel(metric: String): String {
    when (metric.lowercase()) {
        "pending_review" -> return "A aguardar revisão"
        "published_discoveries" -> return "Descobertas publicadas"
        "open_reports" -> return "Denúncias abertas"
        "open_rights_requests" -> return "Pedidos de direitos em aberto"
        "total_discoveries" -> return "Total de descobertas"
        "total_creators" -> return "Total de criadores"
        "total_users" -> return "Total de utilizadores"
        "unique_visitors" -> return "Visitantes únicos"
        "daily_visitors" -> return "Visitantes diários"
        "weekly_visitors" -> return "Visitantes semanais"
        "monthly_visitors" -> return "Visitantes mensais"
    }
    val words = metric.replace('-', '_').split('_').filter { it.isNotBlank() }
    val translated = words.map { word ->
        when (word.lowercase()) {
            "total" -> "total"
            "count" -> "registos"
            "discovery", "discoveries" -> "descobertas"
            "published" -> "publicadas"
            "pending" -> "pendentes"
            "review" -> "revisão"
            "creator", "creators" -> "criadores"
            "verified" -> "verificados"
            "user", "users" -> "utilizadores"
            "report", "reports" -> "denúncias"
            "open" -> "abertas"
            "rights" -> "direitos"
            "request", "requests" -> "pedidos"
            "view", "views" -> "visualizações"
            "click", "clicks" -> "cliques"
            "visitor", "visitors" -> "visitantes"
            "download", "downloads" -> "transferências"
            "comment", "comments" -> "comentários"
            "like", "likes" -> "gostos"
            "favorite", "favorites" -> "favoritos"
            "active" -> "activos"
            "inactive" -> "inactivos"
            "status" -> "estado"
            "by" -> "por"
            "daily" -> "diários"
            "weekly" -> "semanais"
            "monthly" -> "mensais"
            "unique" -> "únicos"
            "account", "accounts" -> "contas"
            else -> word
        }
    }
    return translated.joinToString(" ").replaceFirstChar { it.uppercase() }
}

private fun readableError(raw: String): String = when {
    raw.contains("INVALID_LOGIN_CREDENTIALS") || raw.contains("EMAIL_NOT_FOUND") || raw.contains("INVALID_PASSWORD") ->
        "O e-mail ou a palavra-passe estão incorrectos."
    raw.contains("admin_access_required") -> "Esta conta não está autorizada a aceder à administração Discover."
    raw.contains("verified_email_required") -> "Confirma o endereço de e-mail desta conta antes de iniciar sessão."
    raw.contains("USER_DISABLED") -> "Esta conta foi desactivada."
    raw.contains("TOO_MANY_ATTEMPTS") -> "Demasiadas tentativas. Aguarda um pouco e tenta novamente."
    raw.contains("database_unavailable") -> "A base de dados Discover está temporariamente indisponível."
    raw.contains("OPERATION_NOT_ALLOWED") -> "O início de sessão com Google não está activo no projecto Firebase."
    raw.contains("INVALID_IDP_RESPONSE") || raw.contains("INVALID_ID_TOKEN") -> "Não foi possível validar a conta Google. Confirma a configuração de autenticação."
    raw.contains("GetCredential") || raw.contains("credential") -> "Não foi possível obter a conta Google neste dispositivo."
    raw.isBlank() -> "Ocorreu um erro. Tenta novamente."
    else -> "Não foi possível concluir a operação. Verifica a ligação e tenta novamente."
}
