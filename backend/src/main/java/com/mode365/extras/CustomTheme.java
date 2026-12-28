package com.mode365.extras;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "custom_themes")
public class CustomTheme {
    @Id private UUID id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(nullable = false, length = 80) private String name;
    @Column(name = "appearance_mode", nullable = false, length = 16) private String appearanceMode = "DARK";
    @Column(name = "accent_color", nullable = false, length = 16) private String accentColor = "#3B82F6";
    @Column(name = "background_style", nullable = false, length = 32) private String backgroundStyle = "subtle-mesh";
    @Column(name = "card_style", nullable = false, length = 32) private String cardStyle = "elevated";
    @Column(name = "sidebar_style", nullable = false, length = 32) private String sidebarStyle = "default";
    @Column(name = "border_style", nullable = false, length = 32) private String borderStyle = "subtle";
    @Column(name = "interface_style", nullable = false, length = 40) private String interfaceStyle = "minimal";
    @Column(name = "config_json", columnDefinition = "TEXT") private String configJson;
    @Column(name = "is_default", nullable = false) private boolean isDefault = false;
    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @PrePersist void onCreate() { if (id == null) id = UUID.randomUUID(); Instant n = Instant.now(); createdAt = n; updatedAt = n; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getAppearanceMode() { return appearanceMode; }
    public void setAppearanceMode(String appearanceMode) { this.appearanceMode = appearanceMode; }
    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }
    public String getBackgroundStyle() { return backgroundStyle; }
    public void setBackgroundStyle(String backgroundStyle) { this.backgroundStyle = backgroundStyle; }
    public String getCardStyle() { return cardStyle; }
    public void setCardStyle(String cardStyle) { this.cardStyle = cardStyle; }
    public String getSidebarStyle() { return sidebarStyle; }
    public void setSidebarStyle(String sidebarStyle) { this.sidebarStyle = sidebarStyle; }
    public String getBorderStyle() { return borderStyle; }
    public void setBorderStyle(String borderStyle) { this.borderStyle = borderStyle; }
    public String getInterfaceStyle() { return interfaceStyle; }
    public void setInterfaceStyle(String interfaceStyle) { this.interfaceStyle = interfaceStyle; }
    public String getConfigJson() { return configJson; }
    public void setConfigJson(String configJson) { this.configJson = configJson; }
    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean aDefault) { isDefault = aDefault; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
