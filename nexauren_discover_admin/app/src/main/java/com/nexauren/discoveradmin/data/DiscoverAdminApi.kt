package com.nexauren.discoveradmin.data

import com.nexauren.discoveradmin.BuildConfig
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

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
    val coverUrl: String?,
    val submissionType: String = "new",
    val previousTitle: String = "",
    val previousTagline: String = "",
    val previousShortDescription: String = ""
)

data class WorkspaceItem(
    val id: String,
    val title: String,
    val subtitle: String,
    val status: String,
    val detail: String = ""
)

data class ReviewMedia(
    val role: String,
    val url: String,
    val altText: String
)

data class ReviewLink(
    val label: String,
    val url: String,
    val type: String
)

data class ReviewVersion(
    val title: String,
    val tagline: String,
    val shortDescription: String,
    val fullDescription: String,
    val primaryUrl: String,
    val itemType: String,
    val categories: List<String>,
    val tags: List<String>,
    val detailsJson: String,
    val media: List<ReviewMedia>,
    val links: List<ReviewLink>
)

data class ReviewDetail(
    val creatorName: String,
    val creatorHandle: String,
    val creatorEmail: String,
    val creatorAvatarUrl: String?,
    val submittedAt: String,
    val rightsConfirmedAt: String,
    val rightsDeclarationVersion: String,
    val currentVersion: ReviewVersion?,
    val proposedVersion: ReviewVersion
)

class DiscoverAdminApi {
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/')

    fun getRole(idToken: String): String {
        return request("/api/v1/discover/admin/role", idToken, "GET", null)
            .optString("role")
    }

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
                coverUrl = item.optString("cover_url").takeIf { it.isNotBlank() },
                submissionType = item.optString("submission_type", "new"),
                previousTitle = item.optString("previous_title"),
                previousTagline = item.optString("previous_tagline"),
                previousShortDescription = item.optString("previous_short_description")
            )
        }
    }

    fun getReviewDetail(idToken: String, itemId: String, submissionType: String): ReviewDetail {
        val discovery = request("/api/v1/discover/admin/discoveries/${encode(itemId)}", idToken, "GET", null)
            .getJSONObject("discovery")
        val pending = discovery.optJSONObject("pending_edit")
        val snapshot = if (submissionType == "edit") pending?.optJSONObject("snapshot") else null
        val proposedFields = snapshot?.optJSONObject("fields") ?: discovery
        val proposed = parseReviewVersion(
            proposedFields,
            snapshot?.optJSONArray("categories") ?: discovery.optJSONArray("categories"),
            snapshot?.optJSONArray("tags") ?: discovery.optJSONArray("tags"),
            snapshot?.optJSONArray("media") ?: discovery.optJSONArray("media"),
            snapshot?.optJSONArray("links") ?: discovery.optJSONArray("links")
        )
        val current = if (submissionType == "edit") {
            parseReviewVersion(
                discovery,
                discovery.optJSONArray("categories"),
                discovery.optJSONArray("tags"),
                discovery.optJSONArray("media"),
                discovery.optJSONArray("links")
            )
        } else null
        return ReviewDetail(
            creatorName = discovery.optString("creator_name"),
            creatorHandle = discovery.optString("creator_handle"),
            creatorEmail = discovery.optString("creator_email"),
            creatorAvatarUrl = discovery.optString("creator_avatar").takeIf { it.isNotBlank() },
            submittedAt = pending?.optString("submitted_at").takeIf { !it.isNullOrBlank() }
                ?: discovery.optString("submitted_at"),
            rightsConfirmedAt = pending?.optString("rights_confirmed_at").orEmpty(),
            rightsDeclarationVersion = pending?.optString("rights_declaration_version").orEmpty(),
            currentVersion = current,
            proposedVersion = proposed
        )
    }

    private fun parseReviewVersion(
        fields: JSONObject,
        categories: JSONArray?,
        tags: JSONArray?,
        media: JSONArray?,
        links: JSONArray?
    ): ReviewVersion {
        val categoryNames = (0 until (categories?.length() ?: 0)).map { index ->
            val item = categories!!.optJSONObject(index) ?: JSONObject()
            item.optString("name_pt").ifBlank { item.optString("name_en") }
                .ifBlank { item.optString("id") }
        }
        val tagNames = (0 until (tags?.length() ?: 0)).map { index ->
            val item = tags!!.optJSONObject(index) ?: JSONObject()
            item.optString("name_pt").ifBlank { item.optString("name_en") }
                .ifBlank { item.optString("slug") }
        }
        val mediaItems = (0 until (media?.length() ?: 0)).mapNotNull { index ->
            val item = media!!.optJSONObject(index) ?: return@mapNotNull null
            val url = item.optString("url").ifBlank { item.optString("asset_url") }
            if (url.isBlank()) return@mapNotNull null
            ReviewMedia(
                role = item.optString("role").ifBlank { item.optString("media_role") },
                url = url,
                altText = item.optString("alt_text")
            )
        }
        val linkItems = (0 until (links?.length() ?: 0)).mapNotNull { index ->
            val item = links!!.optJSONObject(index) ?: return@mapNotNull null
            val url = item.optString("url")
            if (url.isBlank()) return@mapNotNull null
            ReviewLink(
                label = item.optString("label").ifBlank { "Abrir ligação" },
                url = url,
                type = item.optString("type").ifBlank { item.optString("link_type") }
            )
        }
        val details = fields.optJSONObject("details") ?: JSONObject()
        return ReviewVersion(
            title = fields.optString("title"),
            tagline = fields.optString("tagline"),
            shortDescription = fields.optString("short_description"),
            fullDescription = fields.optString("description_markdown"),
            primaryUrl = fields.optString("primary_url"),
            itemType = fields.optString("item_type"),
            categories = categoryNames,
            tags = tagNames,
            detailsJson = runCatching { details.toString(2) }.getOrDefault("{}"),
            media = mediaItems,
            links = linkItems
        )
    }

    fun deleteDiscoveryPermanently(idToken: String, discoveryId: String) {
        request(
            "/api/v1/discover/admin/discoveries/${encode(discoveryId)}/permanent",
            idToken,
            "DELETE",
            null
        )
    }

    fun getWorkspaceItems(idToken: String, section: String): List<WorkspaceItem> {
        val (path, key) = when (section) {
            "Discoveries" -> "/api/v1/discover/admin/discoveries?status=all&limit=50" to "items"
            "Creators" -> "/api/v1/discover/admin/creators" to "creators"
            "Users" -> "/api/v1/discover/admin/users" to "users"
            "Categories" -> "/api/v1/discover/admin/categories" to "categories"
            "Reports" -> "/api/v1/discover/admin/reports?status=all" to "reports"
            "Rights" -> "/api/v1/discover/admin/rights-requests?status=all" to "requests"
            "Settings" -> "/api/v1/discover/admin/settings" to "settings"
            "Audit" -> "/api/v1/discover/admin/audit?page=1" to "items"
            "Analytics" -> "/api/v1/discover/admin/analytics" to "analytics"
            "Admins" -> "/api/v1/discover/admin/members" to "members"
            else -> "/api/v1/discover/admin/discoveries?status=all&limit=50" to "items"
        }
        val result = request(path, idToken, "GET", null)
        if (section == "Analytics") {
            val analytics = result.optJSONObject("analytics") ?: JSONObject()
            val totals = analytics.optJSONObject("totals") ?: JSONObject()
            val metricItems = mutableListOf<WorkspaceItem>()
            val totalKeys = totals.keys()
            while (totalKeys.hasNext()) {
                val metric = totalKeys.next()
                metricItems += WorkspaceItem(metric, metric.replace('_', ' ').replaceFirstChar { it.uppercase() }, totals.optString(metric), "metric")
            }
            val byStatus = analytics.optJSONArray("discoveries_by_status") ?: JSONArray()
            for (index in 0 until byStatus.length()) {
                val row = byStatus.getJSONObject(index)
                metricItems += WorkspaceItem("status-${index}", row.optString("status"), row.optString("total"), "status")
            }
            return metricItems
        }
        val array = result.optJSONArray(key) ?: JSONArray()
        return (0 until array.length()).map { index ->
            val item = array.getJSONObject(index)
            val id = item.optString("id").ifBlank {
                item.optString("key").ifBlank { item.optString("setting_key").ifBlank { item.optString("user_id") } }
            }
            val title = item.optString("title").ifBlank {
                item.optString("public_name").ifBlank {
                    item.optString("name_en").ifBlank {
                        item.optString("claimant_name").ifBlank {
                            item.optString("action").ifBlank { item.optString("key", "Item") }
                        }
                    }
                }
            }
            val subtitle = listOf(
                item.optString("email"),
                item.optString("creator_name"),
                item.optString("short_description"),
                item.optString("reason"),
                item.optString("target_url")
            ).firstOrNull { it.isNotBlank() }.orEmpty()
            val status = when (section) {
                "Users" -> item.optString("account_status")
                "Creators" -> item.optString("verification_status")
                "Categories" -> if (item.optInt("is_active") == 1) "active" else "inactive"
                "Discoveries" -> item.optString("status")
                "Admins" -> item.optString("role") + if (item.optInt("is_active") == 1) " · active" else " · inactive"
                else -> item.optString("status")
            }
            WorkspaceItem(
                id = id,
                title = title,
                subtitle = subtitle,
                status = status,
                detail = when (section) {
                    "Discoveries" -> item.optString("item_type") + " | featured=" + (item.optInt("is_featured") == 1)
                    "Categories" -> item.optString("slug")
                    "Creators" -> item.optString("handle")
                    "Reports" -> item.optString("target_type") + " · " + item.optString("reason")
                    "Rights" -> item.optString("claim_type") + " · " + item.optString("target_url")
                    "Audit" -> item.optString("target_type") + " · " + item.optString("outcome")
                    "Settings" -> item.optJSONObject("value")?.toString() ?: item.optString("value_json")
                    else -> item.optString("display_name")
                }
            )
        }
    }

    fun decide(
        idToken: String,
        itemId: String,
        decision: String,
        creatorMessage: String = "",
        submissionType: String = "new"
    ) {
        val resolvedDecision = if (submissionType == "edit") {
            when (decision) {
                "approve" -> "approve_edit"
                "request_changes" -> "request_edit_changes"
                "reject" -> "reject_edit"
                else -> decision
            }
        } else decision
        val body = JSONObject()
            .put("decision", resolvedDecision)
            .put("submission_type", submissionType)
            .put("creator_message", creatorMessage)
            .put("internal_note", "Processed in Nexauren Discover Admin.")
        request(
            "/api/v1/discover/admin/discoveries/$itemId/decision",
            idToken,
            "POST",
            body
        )
    }

    fun setAdminMemberRole(idToken: String, userId: String, role: String) {
        request(
            "/api/v1/discover/admin/members/${encode(userId)}",
            idToken,
            "PUT",
            JSONObject().put("role", role)
        )
    }

    fun updateSetting(idToken: String, key: String, valueJson: String) {
        val value = JSONTokener(valueJson).nextValue()
        request(
            "/api/v1/discover/admin/settings/${encode(key)}",
            idToken,
            "PUT",
            JSONObject().put("value", value)
        )
    }

    fun createCategory(
        idToken: String,
        nameEn: String,
        namePt: String,
        slug: String,
        descriptionEn: String,
        descriptionPt: String
    ) {
        request(
            "/api/v1/discover/admin/categories",
            idToken,
            "POST",
            JSONObject()
                .put("name_en", nameEn)
                .put("name_pt", namePt)
                .put("slug", slug)
                .put("description_en", descriptionEn)
                .put("description_pt", descriptionPt)
        )
    }

    fun deactivateAdmin(idToken: String, userId: String) {
        request("/api/v1/discover/admin/members/${encode(userId)}", idToken, "DELETE", null)
    }

    fun setUserStatus(idToken: String, userId: String, status: String) {
        request(
            "/api/v1/discover/admin/users/${encode(userId)}/status",
            idToken,
            "POST",
            JSONObject().put("status", status)
        )
    }

    fun setCategoryActive(idToken: String, categoryId: String, active: Boolean) {
        request(
            "/api/v1/discover/admin/categories/${encode(categoryId)}",
            idToken,
            "PATCH",
            JSONObject().put("is_active", active)
        )
    }

    fun verifyCreator(idToken: String, creatorId: String, status: String) {
        request(
            "/api/v1/discover/admin/creators/${encode(creatorId)}/verification",
            idToken,
            "POST",
            JSONObject().put("status", status)
        )
    }

    fun updateReport(idToken: String, reportId: String, status: String, note: String = "") {
        request(
            "/api/v1/discover/admin/reports/${encode(reportId)}/decision",
            idToken,
            "POST",
            JSONObject().put("status", status).put("resolution_note", note)
        )
    }

    fun updateRightsRequest(idToken: String, requestId: String, status: String, note: String = "") {
        request(
            "/api/v1/discover/admin/rights-requests/${encode(requestId)}/decision",
            idToken,
            "POST",
            JSONObject().put("status", status).put("resolution_note", note)
        )
    }

    fun setFeatured(idToken: String, discoveryId: String, featured: Boolean) {
        request(
            "/api/v1/discover/admin/discoveries/${encode(discoveryId)}/featured",
            idToken,
            "POST",
            JSONObject().put("is_featured", featured)
        )
    }

    private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")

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
