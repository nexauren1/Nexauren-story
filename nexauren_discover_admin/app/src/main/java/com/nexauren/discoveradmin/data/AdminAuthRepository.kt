package com.nexauren.discoveradmin.data

import com.nexauren.discoveradmin.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class AdminSession(
    val idToken: String,
    val refreshToken: String,
    val email: String,
    val expiresAtMillis: Long
)

class AdminAuthRepository(private val tokenStore: SecureTokenStore) {
    suspend fun signIn(email: String, password: String): AdminSession = withContext(Dispatchers.IO) {
        require(email.contains("@")) { "Introduz um endereço de e-mail válido." }
        require(password.isNotBlank()) { "Introduz a palavra-passe." }

        val body = JSONObject()
            .put("email", email.trim())
            .put("password", password)
            .put("returnSecureToken", true)

        val result = postJson(
            "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${BuildConfig.FIREBASE_WEB_API_KEY}",
            body
        )
        val session = AdminSession(
            idToken = result.getString("idToken"),
            refreshToken = result.getString("refreshToken"),
            email = result.optString("email", email.trim()),
            expiresAtMillis = System.currentTimeMillis() + result.optString("expiresIn", "3600").toLong() * 1000L
        )
        tokenStore.saveRefreshToken(session.refreshToken)
        session
    }

    /**
     * Exchanges the Google ID token returned by the existing Nexauren Discover
     * Firebase web sign-in for a Firebase ID token and refresh token.
     */
    suspend fun signInWithGoogle(googleIdToken: String): AdminSession = withContext(Dispatchers.IO) {
        require(googleIdToken.isNotBlank()) { "O Google não devolveu um token de autenticação." }

        val providerPayload = "id_token=" + java.net.URLEncoder.encode(googleIdToken, "UTF-8") +
            "&providerId=google.com"
        val body = "postBody=" + java.net.URLEncoder.encode(providerPayload, "UTF-8") +
            "&requestUri=" + java.net.URLEncoder.encode("https://nexaurenstory.com", "UTF-8") +
            "&returnSecureToken=true"

        val result = postForm(
            "https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${BuildConfig.FIREBASE_WEB_API_KEY}",
            body
        )
        val session = AdminSession(
            idToken = result.getString("idToken"),
            refreshToken = result.getString("refreshToken"),
            email = result.optString("email"),
            expiresAtMillis = System.currentTimeMillis() +
                result.optString("expiresIn", "3600").toLong() * 1000L
        )
        tokenStore.saveRefreshToken(session.refreshToken)
        session
    }

    suspend fun restoreSession(): AdminSession? = withContext(Dispatchers.IO) {
        val stored = tokenStore.readRefreshToken() ?: return@withContext null
        try {
            val form = "grant_type=refresh_token&refresh_token=" + java.net.URLEncoder.encode(stored, "UTF-8")
            val result = postForm(
                "https://securetoken.googleapis.com/v1/token?key=${BuildConfig.FIREBASE_WEB_API_KEY}",
                form
            )
            val nextRefreshToken = result.optString("refresh_token", stored)
            tokenStore.saveRefreshToken(nextRefreshToken)
            AdminSession(
                idToken = result.getString("id_token"),
                refreshToken = nextRefreshToken,
                email = result.optString("user_email", ""),
                expiresAtMillis = System.currentTimeMillis() + result.optString("expires_in", "3600").toLong() * 1000L
            )
        } catch (_: Exception) {
            tokenStore.clear()
            null
        }
    }

    fun signOut() = tokenStore.clear()

    private fun postJson(url: String, body: JSONObject): JSONObject =
        request(url, body.toString(), "application/json; charset=utf-8")

    private fun postForm(url: String, body: String): JSONObject =
        request(url, body, "application/x-www-form-urlencoded; charset=utf-8")

    private fun request(url: String, body: String, contentType: String): JSONObject {
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 15_000
            connection.readTimeout = 20_000
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", contentType)
            connection.setRequestProperty("Accept", "application/json")
            connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }

            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
            if (code !in 200..299) {
                val message = json.optJSONObject("error")?.optString("message")
                    ?: json.optString("message").ifBlank { "O pedido de autenticação falhou ($code)." }
                throw IllegalStateException(message)
            }
            return json
        } finally {
            connection.disconnect()
        }
    }
}
