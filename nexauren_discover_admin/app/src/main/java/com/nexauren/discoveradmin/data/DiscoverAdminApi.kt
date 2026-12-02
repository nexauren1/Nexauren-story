package com.nexauren.discoveradmin.data

import com.nexauren.discoveradmin.BuildConfig
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class AdminOverview(
    val pendingReview: Int,
    val publishedDiscoveries: Int,
    val creators: Int,
    val openReports: Int,
    val openRightsRequests: Int
)

data class ReviewItem(
    val id: String,
    val slug: String,
    val itemType: String,
    val title: String,
    val tagline: String,
    val shortDescription: String,
    val submittedAt: String,
    val creatorName: String,
    val creatorHandle: String,
    val coverUrl: String?
)

class DiscoverAdminApi {
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/')

    fun getOverview(idToken: String): AdminOverview {
        val json = request("/api/v1/discover/admin/overview", idToken, "GET", null)
            .getJSONObject("overview")
        return AdminOverview(
            pendingReview = json.optInt("pendingReview"),
            publishedDiscoveries = json.optInt("publishedDiscoveries"),
            creators = json.optInt("creators"),
            openReports = json.optInt("openReports"),
            openRightsRequests = json.optInt("openRightsRequests")
        )
    }

    fun getReviewQueue(idToken: String): List<ReviewItem> {
        val array = request("/api/v1/discover/admin/review-queue?limit=40", idToken, "GET", null)
            .optJSONArray("items") ?: return emptyList()
        return (0 until array.length()).map { index ->
            val item = array.getJSONObject(index)
            ReviewItem(
                id = item.optString("id"),
                slug = item.optString("slug"),
                itemType = item.optString("item_type"),
                title = item.optString("title"),
                tagline = item.optString("tagline"),
                shortDescription = item.optString("short_description"),
                submittedAt = item.optString("submitted_at"),
                creatorName = item.optString("creator_name"),
                creatorHandle = item.optString("creator_handle"),
                coverUrl = item.optString("cover_url").takeIf { it.isNotBlank() }
            )
        }
    }

    fun decide(idToken: String, itemId: String, decision: String, creatorMessage: String = "") {
        val body = JSONObject()
            .put("decision", decision)
            .put("creator_message", creatorMessage)
            .put("internal_note", "Processed in Nexauren Discover Admin.")
        request(
            "/api/v1/discover/admin/discoveries/$itemId/decision",
            idToken,
            "POST",
            body
        )
    }

    private fun request(path: String, token: String, method: String, body: JSONObject?): JSONObject {
        val connection = URL(baseUrl + path).openConnection() as HttpURLConnection
        try {
            connection.requestMethod = method
            connection.connectTimeout = 15_000
            connection.readTimeout = 20_000
            connection.setRequestProperty("Accept", "application/json")
            connection.setRequestProperty("Authorization", "Bearer $token")
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json; charset=utf-8")
                connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
            if (code !in 200..299) {
                val error = json.optString("error").ifBlank { "Request failed ($code)." }
                throw IllegalStateException(error)
            }
            return json
        } finally {
            connection.disconnect()
        }
    }
}
