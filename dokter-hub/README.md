# Dokter Hub: Jadwal Jaga

https://ariefhusein.github.io/dokter-hub/

Aplikasi web jadwal jaga dokter untuk satu departemen (maksimal 7 dokter, pola 1 atau 2 shift).

- Admin menyusun jadwal di HP-nya, lalu membagikan link lewat WhatsApp.
- Dokter membuka link itu dan hanya bisa melihat. Tidak perlu akun.
- Tidak ada server: data tersimpan di browser dan ikut di bagian `#` pada link. Perubahan baru terlihat setelah admin mengirim link baru.
- Libur nasional dan cuti bersama 2027 ada di `LIBUR` dalam `app.js`. Perbarui setiap ada SKB baru.
