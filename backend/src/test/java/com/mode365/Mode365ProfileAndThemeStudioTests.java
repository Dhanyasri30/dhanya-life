package com.mode365;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365ProfileAndThemeStudioTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private static final byte[] VALID_PNG = new byte[] {
            (byte)0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte)0xC4, (byte)0x89,
            0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41, 0x54,
            0x78, (byte)0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
            0x0D, 0x0A, 0x2D, (byte)0xB4,
            0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
            (byte)0xAE, 0x42, 0x60, (byte)0x82
    };

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "displayName", name, "email", email, "password", "ThemeStudio#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void profilePhotoAvatarPresetAndThemeStudioCrudWork() throws Exception {
        String tokenA = register("Zara TS", "zara.ts@example.com");
        String tokenB = register("Kabir TS", "kabir.ts@example.com");

        // 1. Upload profile picture + private auth retrieval
        MockMultipartFile png = new MockMultipartFile("file", "avatar.png", "image/png", VALID_PNG);
        mockMvc.perform(multipart("/api/profile/photo").file(png).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl", startsWith("/api/profile/photo/content")));

        mockMvc.perform(get("/api/profile/photo/content").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));

        mockMvc.perform(get("/api/profile/photo/content"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/profile/photo/content").header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 2. Remove profile picture & choose default avatar preset
        mockMvc.perform(post("/api/profile/photo/remove").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profilePictureUrl").doesNotExist());

        mockMvc.perform(put("/api/profile/avatar-preset")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"avatarPreset\":\"violet\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarPreset").value("violet"));

        // 3. Apply Theme Studio coordinated theme + interface style
        String themePayload = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("appearanceMode", "DARK"),
                Map.entry("selectedTheme", "neon-cyber"),
                Map.entry("accentPalette", "custom"),
                Map.entry("customAccentHex", "#00D4FF"),
                Map.entry("sidebarStyle", "glass"),
                Map.entry("backgroundStyle", "subtle-mesh"),
                Map.entry("cardStyle", "glass"),
                Map.entry("borderStyle", "subtle"),
                Map.entry("interfaceStyle", "neon-futuristic"),
                Map.entry("interfaceDensity", "comfortable"),
                Map.entry("sidebarCollapsed", false),
                Map.entry("reducedMotion", false)
        ));
        mockMvc.perform(put("/api/settings/theme")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON).content(themePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedTheme").value("neon-cyber"))
                .andExpect(jsonPath("$.interfaceStyle").value("neon-futuristic"));

        // 4. Custom theme create, set default, rename, cross-user isolation, delete
        MvcResult ctRes = mockMvc.perform(post("/api/themes/custom")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"My Cyber Gold\",\"appearanceMode\":\"DARK\",\"accentColor\":\"#EAB308\",\"interfaceStyle\":\"premium-dark\",\"configJson\":\"{\\\"background\\\":\\\"#0A0907\\\"}\"}"))
                .andExpect(status().isCreated()).andReturn();
        String ctId = objectMapper.readTree(ctRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/themes/" + ctId + "/default").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.default").value(true));

        mockMvc.perform(get("/api/themes").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active.defaultThemeId").value(ctId))
                .andExpect(jsonPath("$.customThemes", hasSize(1)));

        mockMvc.perform(delete("/api/themes/" + ctId).header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/themes/" + ctId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());
    }
}
