package id.laci.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.File;
import java.io.FileWriter;
import java.util.Locale;

/**
 * Pekerjaan yang harus tetap jalan saat layar mati: merekam rute, merekam suara, dan memutar suara latar.
 * Selalu dimulai pengguna dari layar aplikasi, selalu tampak sebagai notifikasi, dan bisa dihentikan dari sana.
 * Titik lokasi dan rekaman ditulis langsung ke berkas supaya selamat walau proses aplikasi dimatikan sistem.
 */
public class Layanan extends Service implements LocationListener {

    static final String LOKASI = "lokasi", REKAM = "rekam", PUTAR = "putar", BERHENTI = "berhenti";
    /** Pekerjaan yang sedang jalan, atau null. Dibaca plugin dari proses yang sama. */
    static volatile String jenis = null;
    static volatile long mulai = 0;
    static volatile String galat = null;

    private static final int ID = 4201;
    private static final String KANAL = "kerja";
    private MediaRecorder perekam;
    private FileWriter rute, bentuk;
    private PowerManager.WakeLock kunci;
    private final Handler jam = new Handler(Looper.getMainLooper());

    static File berkasRute(Context c) { return new File(c.getFilesDir(), "rute.csv"); }
    static File berkasRekam(Context c) { return new File(c.getFilesDir(), "rekaman.aac"); }
    static File berkasBentuk(Context c) { return new File(c.getFilesDir(), "rekaman.amp"); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        String aksi = i == null ? null : i.getAction();
        if (aksi == null || BERHENTI.equals(aksi)) { selesai(); return START_NOT_STICKY; }
        if (jenis != null && !jenis.equals(aksi)) lepas();
        boolean baru = !aksi.equals(jenis);
        try {
            String judul = i.getStringExtra("judul");
            Notification n = notifikasi(judul == null ? "Laci" : judul);
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, tipe(aksi)); else startForeground(ID, n);
            if (!baru) return START_NOT_STICKY;
            galat = null; mulai = System.currentTimeMillis(); jenis = aksi;
            if (LOKASI.equals(aksi)) mulaiLokasi(i.getBooleanExtra("lanjut", false));
            if (REKAM.equals(aksi)) mulaiRekam();
        } catch (Exception e) {
            galat = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            selesai();
        }
        return START_NOT_STICKY;
    }

    private static int tipe(String a) {
        if (LOKASI.equals(a)) return ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
        if (REKAM.equals(a)) return Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : ServiceInfo.FOREGROUND_SERVICE_TYPE_MANIFEST;
        return ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
    }

    private Notification notifikasi(String judul) {
        NotificationManager m = getSystemService(NotificationManager.class);
        NotificationChannel k = new NotificationChannel(KANAL, "Sedang berjalan", NotificationManager.IMPORTANCE_LOW);
        k.setDescription("Muncul selama Laci merekam rute, merekam suara, atau memutar suara latar.");
        m.createNotificationChannel(k);
        PendingIntent buka = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent henti = PendingIntent.getService(this, 2, new Intent(this, Layanan.class).setAction(BERHENTI), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(this, KANAL).setSmallIcon(R.drawable.ic_stat_laci).setContentTitle(judul).setContentText("Ketuk untuk membuka Laci").setContentIntent(buka).setOngoing(true).setUsesChronometer(true).setWhen(System.currentTimeMillis()).addAction(new Notification.Action.Builder(null, "Berhenti", henti).build());
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    private void tahanCpu() {
        kunci = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "laci:kerja");
        kunci.setReferenceCounted(false);
        kunci.acquire(12 * 3600 * 1000L);
    }

    /* ---- Rute: satu baris per titik: waktu,lat,lon,akurasi,ketinggian,kecepatan ---- */
    @SuppressLint("MissingPermission")
    private void mulaiLokasi(boolean lanjut) throws Exception {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) throw new Exception("Izin lokasi tepat belum diberikan");
        LocationManager l = getSystemService(LocationManager.class);
        if (!l.isProviderEnabled(LocationManager.GPS_PROVIDER)) throw new Exception("GPS sedang mati");
        rute = new FileWriter(berkasRute(this), lanjut);
        tahanCpu();
        l.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
    }

    @Override
    public void onLocationChanged(Location p) {
        if (rute == null) return;
        try {
            rute.write(String.format(Locale.US, "%d,%.7f,%.7f,%.1f,%s,%s\n", p.getTime(), p.getLatitude(), p.getLongitude(), p.hasAccuracy() ? p.getAccuracy() : 999f,
                p.hasAltitude() ? String.format(Locale.US, "%.1f", p.getAltitude()) : "", p.hasSpeed() ? String.format(Locale.US, "%.2f", p.getSpeed()) : ""));
            rute.flush();
        } catch (Exception e) { galat = "Penyimpanan penuh"; selesai(); }
    }
    @Override public void onStatusChanged(String s, int i, Bundle b) {}
    @Override public void onProviderEnabled(String s) {}
    @Override public void onProviderDisabled(String s) {}

    /* ---- Rekam suara ---- */
    @SuppressWarnings("deprecation")
    private void mulaiRekam() throws Exception {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) throw new Exception("Izin mikrofon belum diberikan");
        berkasRekam(this).delete();
        bentuk = new FileWriter(berkasBentuk(this), false);
        perekam = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder();
        perekam.setAudioSource(MediaRecorder.AudioSource.MIC);
        perekam.setOutputFormat(MediaRecorder.OutputFormat.AAC_ADTS); // MP4 baru bisa dibuka setelah stop(); ADTS tetap terbaca walau prosesnya dimatikan. Dibungkus ulang jadi M4A di aplikasi.
        perekam.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
        perekam.setAudioChannels(1);
        perekam.setAudioSamplingRate(44100);
        perekam.setAudioEncodingBitRate(80000);
        perekam.setOutputFile(berkasRekam(this).getAbsolutePath());
        perekam.setOnErrorListener((r, a, b) -> { galat = "Perekam berhenti (" + a + ")"; selesai(); });
        perekam.prepare();
        perekam.start();
        tahanCpu();
        jam.postDelayed(new Runnable() {
            @Override public void run() {
                if (perekam == null || bentuk == null) return;
                try { bentuk.write(perekam.getMaxAmplitude() + "\n"); bentuk.flush(); } catch (Exception e) { /* bentuk gelombang hanya hiasan */ }
                jam.postDelayed(this, 200);
            }
        }, 200);
    }

    private void lepas() {
        jam.removeCallbacksAndMessages(null);
        if (perekam != null) { try { perekam.stop(); } catch (Exception e) { /* terlalu singkat */ } perekam.release(); perekam = null; }
        getSystemService(LocationManager.class).removeUpdates(this);
        try { if (rute != null) rute.close(); if (bentuk != null) bentuk.close(); } catch (Exception e) { /* sudah tertutup */ }
        rute = null; bentuk = null;
        if (kunci != null && kunci.isHeld()) kunci.release();
        kunci = null;
        jenis = null;
    }

    private void selesai() {
        lepas();
        stopForeground(true);
        stopSelf();
        PluginHp.kabarBerhenti();
    }

    @Override public void onDestroy() { if (jenis != null) { lepas(); PluginHp.kabarBerhenti(); } super.onDestroy(); }

    /** Suara latar diputar di dalam jendela aplikasi; kalau aplikasinya digeser hilang, layanannya ikut selesai. Rute dan rekaman tetap jalan. */
    @Override public void onTaskRemoved(Intent i) { if (PUTAR.equals(jenis)) selesai(); }
}
