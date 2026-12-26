package id.laci.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.provider.OpenableColumns;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.view.WindowManager;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Bagian yang tidak bisa dilakukan dari halaman web: sensor cahaya dan tekanan, kecerahan layar, berkas dari menu Bagikan, sidik jari, dan layanan layar mati. */
@CapacitorPlugin(name = "Hp", permissions = {
    @Permission(alias = "lokasi", strings = { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }),
    @Permission(alias = "mikrofon", strings = { Manifest.permission.RECORD_AUDIO }),
    @Permission(alias = "notifikasi", strings = { "android.permission.POST_NOTIFICATIONS" })
})
public class PluginHp extends Plugin implements SensorEventListener {

    private static PluginHp aku;
    private final ExecutorService kerja = Executors.newSingleThreadExecutor();
    private SensorManager sm;

    @Override
    public void load() {
        aku = this;
        sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        kerja.execute(() -> hapusIsi(new File(getContext().getCacheDir(), "masuk"), System.currentTimeMillis() - 864e5));
    }
    @Override protected void handleOnDestroy() { sm.unregisterListener(this); if (aku == this) aku = null; kerja.shutdown(); }

    static void kabarBerhenti() {
        PluginHp p = aku;
        if (p != null) p.notifyListeners("berhenti", new JSObject().put("galat", Layanan.galat));
    }

    @PluginMethod
    public void info(PluginCall c) {
        JSObject o = new JSObject();
        o.put("cahaya", sm.getDefaultSensor(Sensor.TYPE_LIGHT) != null);
        o.put("tekanan", sm.getDefaultSensor(Sensor.TYPE_PRESSURE) != null);
        o.put("magnet", sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) != null);
        o.put("sidikJari", bisaBio());
        c.resolve(o);
    }

    /* ---- Sensor ---- */
    private static int tipe(String j) { return "cahaya".equals(j) ? Sensor.TYPE_LIGHT : "tekanan".equals(j) ? Sensor.TYPE_PRESSURE : Sensor.TYPE_MAGNETIC_FIELD; }
    @PluginMethod
    public void sensorMulai(PluginCall c) {
        Sensor s = sm.getDefaultSensor(tipe(c.getString("jenis", "")));
        if (s == null) { c.reject("HP ini tidak punya sensornya."); return; }
        sm.unregisterListener(this, s);
        sm.registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
        c.resolve();
    }
    @PluginMethod public void sensorHenti(PluginCall c) { sm.unregisterListener(this); c.resolve(); }
    @Override
    public void onSensorChanged(SensorEvent e) {
        int t = e.sensor.getType(); float[] v = e.values;
        double n = t == Sensor.TYPE_MAGNETIC_FIELD ? Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) : v[0];
        notifyListeners("sensor", new JSObject().put("jenis", t == Sensor.TYPE_LIGHT ? "cahaya" : t == Sensor.TYPE_PRESSURE ? "tekanan" : "magnet").put("nilai", n));
    }
    @Override public void onAccuracyChanged(Sensor s, int i) {}

    /** 0 sampai 1, atau -1 untuk kembali mengikuti HP. Hanya berlaku selama Laci terbuka. */
    @PluginMethod
    public void kecerahan(PluginCall c) {
        float n = c.getFloat("nilai", -1f);
        getActivity().runOnUiThread(() -> { WindowManager.LayoutParams p = getActivity().getWindow().getAttributes(); p.screenBrightness = n < 0 ? -1f : Math.max(.01f, Math.min(1f, n)); getActivity().getWindow().setAttributes(p); c.resolve(); });
    }

    /* ---- Senter ---- */
    @PluginMethod
    public void senter(PluginCall c) {
        CameraManager cm = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
        try {
            for (String id : cm.getCameraIdList()) {
                CameraCharacteristics k = cm.getCameraCharacteristics(id);
                Integer arah = k.get(CameraCharacteristics.LENS_FACING);
                if (Boolean.TRUE.equals(k.get(CameraCharacteristics.FLASH_INFO_AVAILABLE)) && arah != null && arah == CameraCharacteristics.LENS_FACING_BACK) { cm.setTorchMode(id, Boolean.TRUE.equals(c.getBoolean("on", false))); c.resolve(); return; }
            }
            c.reject("HP ini tidak punya lampu kamera.");
        } catch (Exception e) { c.reject("Lampu sedang dipakai aplikasi lain."); }
    }

    /* ---- Layanan layar mati ---- */
    @PluginMethod
    public void layananMulai(PluginCall c) {
        String j = c.getString("jenis", "");
        List<String> perlu = new ArrayList<>();
        if (Layanan.LOKASI.equals(j) && getContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != 0) perlu.add("lokasi");
        if (Layanan.REKAM.equals(j) && getPermissionState("mikrofon") != PermissionState.GRANTED) perlu.add("mikrofon");
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifikasi") != PermissionState.GRANTED && getPermissionState("notifikasi") != PermissionState.DENIED) perlu.add("notifikasi");
        if (perlu.isEmpty()) jalankan(c); else requestPermissionForAliases(perlu.toArray(new String[0]), c, "setelahIzin");
    }
    @PermissionCallback private void setelahIzin(PluginCall c) { jalankan(c); }
    private void jalankan(PluginCall c) {
        String j = c.getString("jenis", "");
        if (Layanan.LOKASI.equals(j) && getContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != 0) { c.reject("Izinkan lokasi tepat dulu. Lokasi perkiraan meleset sampai beberapa kilometer."); return; }
        if (Layanan.REKAM.equals(j) && getPermissionState("mikrofon") != PermissionState.GRANTED) { c.reject("Mikrofon belum diizinkan."); return; }
        if (Layanan.jenis != null && !Layanan.jenis.equals(j)) {
            if (!Layanan.PUTAR.equals(Layanan.jenis)) { if (Layanan.PUTAR.equals(j)) { c.resolve(); return; } c.reject(Layanan.LOKASI.equals(Layanan.jenis) ? "Rekaman rute masih jalan. Hentikan dulu." : "Rekaman suara masih jalan. Hentikan dulu."); return; }
        }
        try {
            if (Layanan.LOKASI.equals(j) && !c.getBoolean("lanjut", false)) Layanan.berkasRute(getContext()).delete(); // Titik lama jangan terbaca sebagai titik baru.
            getContext().startForegroundService(new Intent(getContext(), Layanan.class).setAction(j).putExtra("judul", c.getString("judul")).putExtra("lanjut", c.getBoolean("lanjut", false)));
            c.resolve();
        } catch (Exception e) { c.reject("Android menolak menjalankannya: " + e.getMessage()); }
    }
    @PluginMethod
    public void layananHenti(PluginCall c) {
        String j = c.getString("jenis");
        if (Layanan.jenis != null && (j == null || j.equals(Layanan.jenis))) getContext().startService(new Intent(getContext(), Layanan.class).setAction(Layanan.BERHENTI));
        c.resolve();
    }
    @PluginMethod
    public void layananStatus(PluginCall c) { c.resolve(new JSObject().put("jenis", Layanan.jenis).put("mulai", Layanan.mulai).put("galat", Layanan.galat)); }

    /** Baris ke-dari dan seterusnya. Dipakai untuk titik rute dan bentuk gelombang rekaman. */
    @PluginMethod
    public void layananBaris(PluginCall c) {
        int dari = c.getInt("dari", 0); boolean rute = !Layanan.REKAM.equals(c.getString("jenis"));
        kerja.execute(() -> {
            JSArray a = new JSArray(); int n = 0;
            try (BufferedReader r = new BufferedReader(new FileReader(rute ? Layanan.berkasRute(getContext()) : Layanan.berkasBentuk(getContext())))) { String s; while ((s = r.readLine()) != null) if (n++ >= dari) a.put(s); } catch (Exception e) { /* belum ada isinya */ }
            c.resolve(new JSObject().put("baris", a));
        });
    }
    @PluginMethod
    public void rekamanBerkas(PluginCall c) {
        File f = Layanan.berkasRekam(getContext());
        c.resolve(new JSObject().put("ada", f.exists() && f.length() > 0).put("path", Uri.fromFile(f).toString()));
    }
    @PluginMethod
    public void layananBuang(PluginCall c) {
        if (Layanan.jenis == null) { if (Layanan.REKAM.equals(c.getString("jenis"))) { Layanan.berkasRekam(getContext()).delete(); Layanan.berkasBentuk(getContext()).delete(); } else Layanan.berkasRute(getContext()).delete(); }
        c.resolve();
    }

    /* ---- Berkas dari menu Bagikan aplikasi lain ---- */
    @Override
    @SuppressWarnings("deprecation")
    protected void handleOnNewIntent(Intent i) {
        super.handleOnNewIntent(i);
        if (i == null) return;
        String a = i.getAction();
        if (i.hasExtra("buka")) { notifyListeners("pintasan", new JSObject().put("alat", i.getStringExtra("buka")), true); i.removeExtra("buka"); return; }
        if (!Intent.ACTION_SEND.equals(a) && !Intent.ACTION_SEND_MULTIPLE.equals(a) || i.getBooleanExtra("laci", false)) return;
        i.putExtra("laci", true); // Intent yang sama dikirim ulang saat layar dibuat ulang.
        List<Uri> us = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(a)) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) us.add(u); }
        else { ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) us.addAll(l); }
        String teks = i.getStringExtra(Intent.EXTRA_TEXT);
        kerja.execute(() -> {
            JSArray f = new JSArray(); int gagal = 0;
            for (Uri u : us.size() > 60 ? us.subList(0, 60) : us) { JSObject o = salin(u); if (o != null) f.put(o); else gagal++; }
            notifyListeners("bagikan", new JSObject().put("berkas", f).put("gagal", gagal + Math.max(0, us.size() - 60)).put("teks", us.isEmpty() ? teks : null), true);
        });
    }
    private JSObject salin(Uri u) {
        // Hanya content://. Alamat file:// bisa dipakai aplikasi jahat untuk menyuruh Laci membuka berkas privatnya sendiri.
        if (!ContentResolver.SCHEME_CONTENT.equals(u.getScheme()) || (getContext().getPackageName() + ".fileprovider").equals(u.getAuthority())) return null;
        ContentResolver r = getContext().getContentResolver(); String nama = null;
        try (Cursor q = r.query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (q != null && q.moveToFirst()) nama = q.getString(0); } catch (Exception e) { /* pakai nama bawaan */ }
        String tipe = r.getType(u);
        nama = (nama == null || nama.isEmpty() ? "berkas" : nama).replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]+", "-");
        File d = new File(getContext().getCacheDir(), "masuk/" + System.nanoTime());
        if (!d.mkdirs()) return null;
        File f = new File(d, nama.length() > 120 ? nama.substring(nama.length() - 120) : nama);
        try {
            if (!f.getCanonicalPath().startsWith(d.getCanonicalPath() + File.separator)) return null;
            try (InputStream in = r.openInputStream(u); OutputStream out = new FileOutputStream(f)) { if (in == null) return null; byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) out.write(b, 0, n); }
        } catch (Exception e) { f.delete(); return null; }
        return new JSObject().put("path", Uri.fromFile(f).toString()).put("nama", nama).put("tipe", tipe == null ? "" : tipe);
    }
    private static void hapusIsi(File d, double sebelum) { File[] l = d.listFiles(); if (l == null) return; for (File f : l) { if (f.lastModified() > sebelum) continue; if (f.isDirectory()) hapusIsi(f, Double.MAX_VALUE); f.delete(); } }

    /* ---- Sidik jari: rahasia dikunci dengan kunci di chip pengaman HP yang hanya terbuka setelah sidik jari atau wajah dikenali.
       Kuncinya hangus sendiri kalau ada sidik jari baru didaftarkan. ---- */
    private static final String ALIAS = "laci-bio";
    private SharedPreferences simpanan() { return getContext().getSharedPreferences("bio", Context.MODE_PRIVATE); }
    private boolean bisaBio() {
        if (Build.VERSION.SDK_INT < 29) return false;
        BiometricManager m = getContext().getSystemService(BiometricManager.class);
        return m != null && (Build.VERSION.SDK_INT >= 30 ? m.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) : m.canAuthenticate()) == BiometricManager.BIOMETRIC_SUCCESS;
    }
    @PluginMethod public void bioAda(PluginCall c) { c.resolve(new JSObject().put("bisa", bisaBio()).put("ada", simpanan().contains(c.getString("nama", "")))); }
    @PluginMethod public void bioHapus(PluginCall c) { simpanan().edit().remove(c.getString("nama", "")).apply(); c.resolve(); }

    @PluginMethod
    public void bioSimpan(PluginCall c) {
        if (!bisaBio()) { c.reject("Sidik jari belum diatur di HP ini."); return; }
        try {
            KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setUserAuthenticationRequired(true).setInvalidatedByBiometricEnrollment(true).build());
            Cipher s = Cipher.getInstance("AES/GCM/NoPadding"); s.init(Cipher.ENCRYPT_MODE, g.generateKey());
            minta(c, s, x -> {
                byte[] ct = x.doFinal(c.getString("data", "").getBytes(StandardCharsets.UTF_8));
                simpanan().edit().putString(c.getString("nama", ""), Base64.encodeToString(x.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP)).apply();
                c.resolve();
            });
        } catch (Exception e) { c.reject("Sidik jari tidak bisa dipakai: " + e.getMessage()); }
    }
    @PluginMethod
    public void bioBuka(PluginCall c) {
        String nama = c.getString("nama", ""), v = simpanan().getString(nama, null);
        if (v == null || !bisaBio()) { c.reject("Sidik jari belum diaktifkan.", "KOSONG"); return; }
        try {
            KeyStore k = KeyStore.getInstance("AndroidKeyStore"); k.load(null);
            SecretKey kunci = (SecretKey) k.getKey(ALIAS, null);
            if (kunci == null) throw new KeyPermanentlyInvalidatedException();
            String[] p = v.split(":"); Cipher s = Cipher.getInstance("AES/GCM/NoPadding");
            s.init(Cipher.DECRYPT_MODE, kunci, new GCMParameterSpec(128, Base64.decode(p[0], Base64.NO_WRAP)));
            minta(c, s, x -> c.resolve(new JSObject().put("data", new String(x.doFinal(Base64.decode(p[1], Base64.NO_WRAP)), StandardCharsets.UTF_8))));
        } catch (KeyPermanentlyInvalidatedException e) { simpanan().edit().remove(nama).apply(); c.reject("Sidik jari di HP ini berubah. Masuk dengan kata sandi, lalu aktifkan lagi.", "HANGUS"); }
        catch (Exception e) { c.reject("Sidik jari tidak bisa dipakai: " + e.getMessage()); }
    }
    private interface Pakai { void jalan(Cipher c) throws Exception; }
    @RequiresApi(29)
    private void tampilkan(PluginCall c, Cipher s, Pakai p) {
        BiometricPrompt b = new BiometricPrompt.Builder(getContext()).setTitle(c.getString("judul", "Buka Laci")).setNegativeButton("Pakai kata sandi", getContext().getMainExecutor(), (d, w) -> c.reject("Dibatalkan", "BATAL")).build();
        b.authenticate(new BiometricPrompt.CryptoObject(s), new CancellationSignal(), getContext().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { try { p.jalan(r.getCryptoObject().getCipher()); } catch (Exception e) { c.reject("Sidik jari dikenali, tetapi kuncinya gagal dibuka."); } }
            @Override public void onAuthenticationError(int k, CharSequence t) { c.reject(String.valueOf(t), k == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED || k == BiometricPrompt.BIOMETRIC_ERROR_CANCELED ? "BATAL" : "GAGAL"); }
        });
    }
    private void minta(PluginCall c, Cipher s, Pakai p) { Activity a = getActivity(); if (Build.VERSION.SDK_INT >= 29) a.runOnUiThread(() -> tampilkan(c, s, p)); }
}
