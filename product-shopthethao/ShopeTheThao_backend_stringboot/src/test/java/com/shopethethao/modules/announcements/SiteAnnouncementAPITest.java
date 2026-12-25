package com.shopethethao.modules.announcements;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

@ExtendWith(MockitoExtension.class)
class SiteAnnouncementAPITest {

    @Mock
    private SiteAnnouncementDAO announcementDAO;

    @InjectMocks
    private SiteAnnouncementAPI api;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void authenticateAs(String role) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "tester", null, List.of(new SimpleGrantedAuthority(role))));
    }

    @Test
    void sanitizeCustomHtmlAndJs_stripsDangerousEmbedsAndEscapesScriptClosing() {
        String dirty = "<div class=\"tet-card\">"
                + "<h1>Chuc Mung Nam Moi</h1>"
                + "<button onclick=\"openLiXi()\">Mo Li Xi</button>"
                + "<iframe src=\"https://evil.example\"></iframe>"
                + "<object data=\"x\"></object>"
                + "<script>inlineScript()</script>"
                + "</div>";

        String clean = SiteAnnouncementAPI.sanitizeCustomHtml(dirty);
        assertTrue(clean.contains("Chuc Mung Nam Moi"));
        assertTrue(clean.contains("openLiXi()"));
        assertFalse(clean.toLowerCase().contains("<iframe"));
        assertFalse(clean.toLowerCase().contains("<object"));
        assertFalse(clean.toLowerCase().contains("<script"));

        String escapedJs = SiteAnnouncementAPI.sanitizeCustomJs("console.log('</script><img/>');");
        assertFalse(escapedJs.toLowerCase().contains("</script>"));
    }

    @Test
    void create_validatesScheduleAndCustomCodeRequirements() {
        authenticateAs("ROLE_ADMIN");
        LocalDateTime now = SiteAnnouncementAPI.nowVn();

        SiteAnnouncement badDates = new SiteAnnouncement();
        badDates.setName("Tet 2026");
        badDates.setRenderMode("TEMPLATE");
        badDates.setTitle("Chuc Mung Nam Moi");
        badDates.setStartsAt(now.plusDays(5));
        badDates.setEndsAt(now.plusDays(1));
        assertEquals(HttpStatus.BAD_REQUEST, api.create(badDates).getStatusCode());

        SiteAnnouncement emptyCode = new SiteAnnouncement();
        emptyCode.setName("Custom Card");
        emptyCode.setRenderMode("CUSTOM_CODE");
        emptyCode.setCustomHtml("   <script>alert(1)</script>  ");
        assertEquals(HttpStatus.BAD_REQUEST, api.create(emptyCode).getStatusCode());

        SiteAnnouncement validCode = new SiteAnnouncement();
        validCode.setName("Thiep Tet Custom");
        validCode.setRenderMode("CUSTOM_CODE");
        validCode.setPopupSize("XLARGE");
        validCode.setCustomHtml("<section><h2>Xuan Binh Ngo</h2><button onclick=\"draw()\">Li Xi</button></section>");
        validCode.setCustomCss("section { color: gold; }");
        validCode.setCustomJs("function draw(){ return '</script>'; }");
        validCode.setIsActive(true);
        when(announcementDAO.save(any(SiteAnnouncement.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> res = api.create(validCode);
        assertEquals(HttpStatus.CREATED, res.getStatusCode());
        SiteAnnouncement saved = (SiteAnnouncement) res.getBody();
        assertNotNull(saved);
        assertEquals("CUSTOM_CODE", saved.getRenderMode());
        assertEquals("XLARGE", saved.getPopupSize());
        assertTrue(saved.getCustomHtml().contains("Xuan Binh Ngo"));
        assertFalse(saved.getCustomJs().toLowerCase().contains("</script>"));
    }

    @Test
    void getActiveAnnouncement_returnsTopPriorityOrNoContent() {
        when(announcementDAO.findActiveAnnouncements(any(LocalDateTime.class))).thenReturn(List.of());
        assertEquals(HttpStatus.NO_CONTENT, api.getActiveAnnouncement().getStatusCode());

        SiteAnnouncement top = new SiteAnnouncement();
        top.setId(7);
        top.setName("Tet 2026");
        top.setTitle("Chuc Mung Nam Moi");
        top.setIsActive(true);
        top.setPriority(99);
        when(announcementDAO.findActiveAnnouncements(any(LocalDateTime.class))).thenReturn(List.of(top));

        ResponseEntity<?> res = api.getActiveAnnouncement();
        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals(top, res.getBody());
    }

    @Test
    void toggleActive_flipsStateCleanly() {
        SiteAnnouncement existing = new SiteAnnouncement();
        existing.setId(3);
        existing.setName("Noel");
        existing.setIsActive(false);
        when(announcementDAO.findById(3)).thenReturn(Optional.of(existing));
        when(announcementDAO.save(any(SiteAnnouncement.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> res = api.toggleActive(3, null);
        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertTrue(((SiteAnnouncement) res.getBody()).getIsActive());
    }

    @Test
    void create_autoSplitsPastedFullHtmlDocumentIntoHtmlCssAndJs() {
        authenticateAs("ROLE_ADMIN");
        String fullHtmlDoc = "<!DOCTYPE html><html lang=\"vi\"><head><title>Tet 2027</title>"
                + "<style>:root { --gold: #f5d076; } .card { color: var(--gold); }</style>"
                + "</head><body><div class=\"card\"><button id=\"btn-close\">&times;</button><h1>Chuc Mung Nam Moi</h1></div>"
                + "<script>document.getElementById('btn-close').onclick = () => window.parent.postMessage({ type: 'SEASONAL_CLOSE' }, '*');</script>"
                + "</body></html>";

        SiteAnnouncement pasted = new SiteAnnouncement();
        pasted.setName("Thiep Tet Dan Full HTML");
        pasted.setRenderMode("CUSTOM_CODE");
        pasted.setPopupSize("XLARGE");
        pasted.setCustomHtml(fullHtmlDoc);
        // Simulate accidental paste of full HTML into CSS box as well
        pasted.setCustomCss(fullHtmlDoc);
        pasted.setCustomJs("");
        pasted.setIsActive(true);

        when(announcementDAO.save(any(SiteAnnouncement.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> res = api.create(pasted);
        assertEquals(HttpStatus.CREATED, res.getStatusCode());
        SiteAnnouncement saved = (SiteAnnouncement) res.getBody();
        assertNotNull(saved);
        assertFalse(saved.getCustomHtml().toLowerCase().contains("<!doctype"));
        assertFalse(saved.getCustomHtml().toLowerCase().contains("<style"));
        assertFalse(saved.getCustomHtml().toLowerCase().contains("<script"));
        assertTrue(saved.getCustomHtml().contains("btn-close"));
        assertTrue(saved.getCustomCss().startsWith(":root"));
        assertFalse(saved.getCustomCss().toLowerCase().contains("<!doctype"));
        assertTrue(saved.getCustomJs().contains("SEASONAL_CLOSE"));
    }

    @Test
    void createTopBar_validatesContentClampsSpeedAndSanitizesColors() {
        SiteAnnouncement invalid = new SiteAnnouncement();
        invalid.setName("Top Bar Missing Text");
        invalid.setDisplayType("TOP_BAR");
        invalid.setTitle("   ");
        assertEquals(HttpStatus.BAD_REQUEST, api.create(invalid).getStatusCode());

        SiteAnnouncement valid = new SiteAnnouncement();
        valid.setName("Flash Sale Top Bar");
        valid.setDisplayType("TOP_BAR");
        valid.setBadgeText("HOT SALE");
        valid.setTitle("Giam den 40% giay chay bo cuoi tuan");
        valid.setCtaLabel("San deal");
        valid.setCtaUrl("/products?sort=price-asc");
        valid.setTickerBgColor("#991b1b");
        valid.setTickerTextColor("javascript:alert(1)");
        valid.setTickerAccentColor("#fde047");
        valid.setTickerAnimation("marquee");
        valid.setTickerSpeedMs(500);
        valid.setIsActive(true);
        when(announcementDAO.save(any(SiteAnnouncement.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> res = api.create(valid);
        assertEquals(HttpStatus.CREATED, res.getStatusCode());
        SiteAnnouncement saved = (SiteAnnouncement) res.getBody();
        assertNotNull(saved);
        assertEquals("TOP_BAR", saved.getDisplayType());
        assertEquals("TEMPLATE", saved.getRenderMode());
        assertEquals("#991B1B", saved.getTickerBgColor());
        assertNull(saved.getTickerTextColor());
        assertEquals("#FDE047", saved.getTickerAccentColor());
        assertEquals("MARQUEE", saved.getTickerAnimation());
        assertEquals(2000, saved.getTickerSpeedMs());
    }

    @Test
    void getActiveTopBars_returnsOrderedList() {
        SiteAnnouncement a1 = new SiteAnnouncement();
        a1.setId(1);
        a1.setDisplayType("TOP_BAR");
        a1.setTitle("Freeship 500K");
        SiteAnnouncement a2 = new SiteAnnouncement();
        a2.setId(2);
        a2.setDisplayType("TOP_BAR");
        a2.setTitle("Doi size 30 ngay");
        when(announcementDAO.findActiveByDisplayType(eq("TOP_BAR"), any(LocalDateTime.class)))
                .thenReturn(List.of(a1, a2));

        ResponseEntity<List<SiteAnnouncement>> res = api.getActiveTopBars();
        assertEquals(HttpStatus.OK, res.getStatusCode());
        assertEquals(2, res.getBody().size());
    }
}
