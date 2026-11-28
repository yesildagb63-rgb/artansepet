package com.artansepet.web;

import com.artansepet.model.Business;
import com.artansepet.model.BusinessType;
import com.artansepet.ui.AppContext;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RegisterApiTest {

    private static AppContext ctx;
    private static ApiServer server;
    private static final HttpClient CLIENT = HttpClient.newHttpClient();

    @BeforeAll
    static void start() throws Exception {
        ctx = new AppContext();
        server = new ApiServer(ctx);
        server.start(0); // 0 = bos bir port sec
    }

    @AfterAll
    static void stop() {
        server.stop();
    }

    private static HttpResponse<String> send(String method, String path, String json) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + server.port() + path))
                .header("Content-Type", "application/json");
        b = json == null ? b.method(method, HttpRequest.BodyPublishers.noBody())
                : b.method(method, HttpRequest.BodyPublishers.ofString(json));
        return CLIENT.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String uniqueEmail() {
        return "test-" + UUID.randomUUID() + "@ornek.com";
    }

    @Test
    void istanbulun39IlcesiVar() {
        assertEquals(39, IstanbulDistricts.count());
        assertEquals("Kadıköy", IstanbulDistricts.get("Kadikoy").label());
        assertThrows(IllegalArgumentException.class, () -> IstanbulDistricts.get("Taksim"));
    }

    @Test
    void ilceListesiApidenGelir() throws Exception {
        HttpResponse<String> res = send("GET", "/api/districts", null);
        assertEquals(200, res.statusCode());
        assertTrue(res.body().contains("\"label\":\"Üsküdar\""));
    }

    @Test
    void isletmeKaydiOlur() throws Exception {
        String email = uniqueEmail();
        HttpResponse<String> res = send("POST", "/api/register", """
                {"role":"business","name":"Test Fırını","email":"%s","password":"123456",
                 "district":"Besiktas","businessType":"BAKERY","address":"Çarşı Cd. No:5"}
                """.formatted(email));
        assertEquals(201, res.statusCode(), res.body());
        assertTrue(res.body().contains("\"role\":\"business\""));

        Business b = assertInstanceOf(Business.class, ctx.users.findByEmail(email).orElseThrow());
        assertEquals(BusinessType.BAKERY, b.getType());
        assertEquals("Çarşı Cd. No:5, Beşiktaş/İstanbul", b.getAddress());
    }

    @Test
    void musteriKaydiOlur() throws Exception {
        HttpResponse<String> res = send("POST", "/api/register", """
                {"role":"customer","name":"Ali","email":"%s","password":"123456","district":"Sile"}
                """.formatted(uniqueEmail()));
        assertEquals(201, res.statusCode(), res.body());
        assertTrue(res.body().contains("\"role\":\"customer\""));
    }

    @Test
    void isletmeTuruVeAdresZorunlu() throws Exception {
        HttpResponse<String> turYok = send("POST", "/api/register", """
                {"role":"business","name":"X","email":"%s","password":"123456",
                 "district":"Fatih","address":"Bir sokak"}
                """.formatted(uniqueEmail()));
        assertEquals(400, turYok.statusCode());

        HttpResponse<String> adresYok = send("POST", "/api/register", """
                {"role":"business","name":"X","email":"%s","password":"123456",
                 "district":"Fatih","businessType":"CAFE","address":"  "}
                """.formatted(uniqueEmail()));
        assertEquals(400, adresYok.statusCode());
    }

    @Test
    void bilinmeyenIlceReddedilir() throws Exception {
        HttpResponse<String> res = send("POST", "/api/register", """
                {"name":"Ali","email":"%s","password":"123456","district":"Ankara"}
                """.formatted(uniqueEmail()));
        assertEquals(400, res.statusCode());
    }
}
