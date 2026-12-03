package com.nexauren.discoveradmin.data

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Stores only the long-lived Firebase refresh token, encrypted with a key
 * held by Android Keystore. Short-lived ID tokens stay in process memory.
 */
class SecureTokenStore(context: Context) {
    private val preferences = context.getSharedPreferences("discover_admin_secure", Context.MODE_PRIVATE)
    private val alias = "nexauren.discover.admin.refresh.v1"

    @Synchronized
    fun saveRefreshToken(token: String) {
        require(token.isNotBlank()) { "Refresh token cannot be empty." }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val encrypted = cipher.doFinal(token.toByteArray(Charsets.UTF_8))
        val combined = cipher.iv + encrypted
        preferences.edit().putString(KEY_REFRESH, Base64.encodeToString(combined, Base64.NO_WRAP)).apply()
    }

    @Synchronized
    fun readRefreshToken(): String? {
        val encoded = preferences.getString(KEY_REFRESH, null) ?: return null
        return try {
            val combined = Base64.decode(encoded, Base64.NO_WRAP)
            if (combined.size <= IV_LENGTH + 16) return null
            val iv = combined.copyOfRange(0, IV_LENGTH)
            val cipherText = combined.copyOfRange(IV_LENGTH, combined.size)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(128, iv))
            cipher.doFinal(cipherText).toString(Charsets.UTF_8)
        } catch (_: Exception) {
            clear()
            null
        }
    }

    fun savePendingGoogleState(state: String) {
        require(state.isNotBlank()) { "O estado de autenticação não pode estar vazio." }
        preferences.edit()
            .putString(KEY_PENDING_GOOGLE_STATE, state)
            .putLong(KEY_PENDING_GOOGLE_STATE_TIME, System.currentTimeMillis())
            .apply()
    }

    /**
     * The OAuth state is single-use and expires after five minutes.
     * It prevents unrelated apps from injecting a Google callback.
     */
    @Synchronized
    fun consumePendingGoogleState(): String? {
        val state = preferences.getString(KEY_PENDING_GOOGLE_STATE, null)
        val savedAt = preferences.getLong(KEY_PENDING_GOOGLE_STATE_TIME, 0L)
        preferences.edit()
            .remove(KEY_PENDING_GOOGLE_STATE)
            .remove(KEY_PENDING_GOOGLE_STATE_TIME)
            .apply()

        if (state.isNullOrBlank() || savedAt <= 0L) return null
        if (System.currentTimeMillis() - savedAt > GOOGLE_STATE_TTL_MILLIS) return null
        return state
    }

    fun clear() {
        preferences.edit()
            .remove(KEY_REFRESH)
            .remove(KEY_PENDING_GOOGLE_STATE)
            .remove(KEY_PENDING_GOOGLE_STATE_TIME)
            .apply()
    }

    private fun secretKey(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }

        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build()
        )
        return generator.generateKey()
    }

    private companion object {
        const val KEY_REFRESH = "firebase_refresh_token"
        const val IV_LENGTH = 12
        const val KEY_PENDING_GOOGLE_STATE = "pending_google_state"
        const val KEY_PENDING_GOOGLE_STATE_TIME = "pending_google_state_time"
        const val GOOGLE_STATE_TTL_MILLIS = 5 * 60 * 1000L
    }
}
