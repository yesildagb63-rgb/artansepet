package com.artansepet.web;

import com.artansepet.model.Location;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Istanbul'un 39 ilcesi ve yaklasik merkez koordinatlari.
 * Anahtar ASCII (Kadikoy), etiket Turkce (Kadıköy). Kayit formu listeyi /api/districts'ten alir,
 * boylece liste tek yerde tutulur.
 */
public final class IstanbulDistricts {

    public record District(String value, String label, Location location) { }

    /** Frontend'e giden hali: koordinat gondermeye gerek yok. */
    public record DistrictDto(String value, String label) { }

    private static final Map<String, District> ALL = new LinkedHashMap<>();

    static {
        add("Adalar", "Adalar", 40.874, 29.090);
        add("Arnavutkoy", "Arnavutköy", 41.185, 28.740);
        add("Atasehir", "Ataşehir", 40.984, 29.107);
        add("Avcilar", "Avcılar", 40.980, 28.720);
        add("Bagcilar", "Bağcılar", 41.039, 28.856);
        add("Bahcelievler", "Bahçelievler", 41.000, 28.862);
        add("Bakirkoy", "Bakırköy", 40.982, 28.872);
        add("Basaksehir", "Başakşehir", 41.093, 28.802);
        add("Bayrampasa", "Bayrampaşa", 41.046, 28.912);
        add("Besiktas", "Beşiktaş", 41.043, 29.007);
        add("Beykoz", "Beykoz", 41.134, 29.093);
        add("Beylikduzu", "Beylikdüzü", 40.982, 28.640);
        add("Beyoglu", "Beyoğlu", 41.037, 28.977);
        add("Buyukcekmece", "Büyükçekmece", 41.021, 28.585);
        add("Catalca", "Çatalca", 41.144, 28.461);
        add("Cekmekoy", "Çekmeköy", 41.035, 29.177);
        add("Esenler", "Esenler", 41.044, 28.876);
        add("Esenyurt", "Esenyurt", 41.034, 28.680);
        add("Eyupsultan", "Eyüpsultan", 41.048, 28.934);
        add("Fatih", "Fatih", 41.019, 28.940);
        add("Gaziosmanpasa", "Gaziosmanpaşa", 41.064, 28.912);
        add("Gungoren", "Güngören", 41.022, 28.873);
        add("Kadikoy", "Kadıköy", 40.990, 29.029);
        add("Kagithane", "Kağıthane", 41.081, 28.973);
        add("Kartal", "Kartal", 40.889, 29.186);
        add("Kucukcekmece", "Küçükçekmece", 41.000, 28.780);
        add("Maltepe", "Maltepe", 40.935, 29.131);
        add("Pendik", "Pendik", 40.877, 29.235);
        add("Sancaktepe", "Sancaktepe", 41.002, 29.231);
        add("Sariyer", "Sarıyer", 41.167, 29.050);
        add("Silivri", "Silivri", 41.074, 28.246);
        add("Sultanbeyli", "Sultanbeyli", 40.961, 29.262);
        add("Sultangazi", "Sultangazi", 41.107, 28.868);
        add("Sile", "Şile", 41.176, 29.613);
        add("Sisli", "Şişli", 41.060, 28.987);
        add("Tuzla", "Tuzla", 40.816, 29.300);
        add("Umraniye", "Ümraniye", 41.016, 29.124);
        add("Uskudar", "Üsküdar", 41.026, 29.015);
        add("Zeytinburnu", "Zeytinburnu", 40.994, 28.904);
    }

    private IstanbulDistricts() { }

    private static void add(String value, String label, double lat, double lon) {
        ALL.put(value, new District(value, label, new Location(lat, lon)));
    }

    /** Bilinmeyen ilce gelirse 400 donsun diye IllegalArgumentException firlatir. */
    public static District get(String value) {
        District d = value == null ? null : ALL.get(value);
        if (d == null) {
            throw new IllegalArgumentException("Lütfen listeden bir ilçe seçin");
        }
        return d;
    }

    public static List<DistrictDto> list() {
        return ALL.values().stream().map(d -> new DistrictDto(d.value(), d.label())).toList();
    }

    public static int count() {
        return ALL.size();
    }
}
