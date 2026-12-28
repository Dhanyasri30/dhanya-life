package com.mode365;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365Phase1Tests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name,
                "email", email,
                "password", password
        ));
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token", not(emptyString())))
                .andExpect(jsonPath("$.settings.general.timeZone").value("Asia/Kolkata"))
                .andExpect(jsonPath("$.settings.general.currencyCode").value("INR"))
                .andExpect(jsonPath("$.settings.targets.waterTargetMl").value(4000))
                .andExpect(jsonPath("$.settings.targets.monthlySavingsTarget").value(500.0))
                .andExpect(jsonPath("$.settings.theme.appearanceMode").value("DARK"))
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void healthEndpointIsPublicAndReportsUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application").value("365 MODE"))
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"));
    }

    @Test
    void protectedEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/settings")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/theme")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/export/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void fullAuthThemeSettingsIsolationAndLifecycle() throws Exception {
        String tokenA = registerAndGetToken("Alice 2027", "alice@example.com", "StrongPass#2027");
        String tokenB = registerAndGetToken("Bob 2027", "bob@example.com", "StrongPass#2028");

        // Duplicate registration rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Alice Dup\",\"email\":\"ALICE@example.com\",\"password\":\"StrongPass#2027\"}"))
                .andExpect(status().isConflict());

        // Invalid password rejected on login
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alice@example.com\",\"password\":\"WrongPass\"}"))
                .andExpect(status().isUnauthorized());

        // Alice updates theme to LIGHT + custom hex
        String themePayload = """
                {
                  "appearanceMode": "LIGHT",
                  "accentPalette": "custom",
                  "customAccentHex": "#7c3aed",
                  "sidebarStyle": "glass",
                  "backgroundStyle": "grid",
                  "cardStyle": "glass",
                  "borderStyle": "defined",
                  "interfaceDensity": "compact",
                  "sidebarCollapsed": true,
                  "reducedMotion": true
                }
                """;
        mockMvc.perform(put("/api/theme")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(themePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appearanceMode").value("LIGHT"))
                .andExpect(jsonPath("$.customAccentHex").value("#7C3AED"))
                .andExpect(jsonPath("$.interfaceDensity").value("compact"));

        // Bob's theme remains completely isolated (DARK / electric-blue)
        mockMvc.perform(get("/api/theme")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appearanceMode").value("DARK"))
                .andExpect(jsonPath("$.accentPalette").value("electric-blue"));

        // Invalid custom hex fails validation
        mockMvc.perform(put("/api/theme")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(themePayload.replace("#7c3aed", "not-a-color")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.customAccentHex", not(emptyString())));

        // Alice updates profile
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Alice Updated\",\"email\":\"alice@example.com\",\"bio\":\"Building 2027\",\"mission2027\":\"Master Java\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Alice Updated"))
                .andExpect(jsonPath("$.mission2027").value("Master Java"));

        // Export returns Alice's own data
        mockMvc.perform(get("/api/export/me")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.email").value("alice@example.com"))
                .andExpect(jsonPath("$.settings.theme.appearanceMode").value("LIGHT"));

        // Password change
        mockMvc.perform(put("/api/users/me/password")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"StrongPass#2027\",\"newPassword\":\"NewStrongPass#99\"}"))
                .andExpect(status().isOk());

        // Login with new password succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alice@example.com\",\"password\":\"NewStrongPass#99\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", not(emptyString())));

        // Delete Bob's account requires matching password
        mockMvc.perform(delete("/api/users/me")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"WrongPassword\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/users/me")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"StrongPass#2028\"}"))
                .andExpect(status().isOk());

        // Deleted token is rejected
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isUnauthorized());
    }
}
