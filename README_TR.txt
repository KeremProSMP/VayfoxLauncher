VAYFOX LAUNCHER - WINDOWS KURULUM EXE'Sİ OLUŞTURMA

Bu klasör, Windows x64 için Vayfox Launcher kurulum EXE'sini üretir.
Kurulum sihirbazı: İleri / kurulum konumu seç / Kur / Bitir.
Masaüstü ve Başlat menüsü kısayolları otomatik eklenir.

GEREKENLER:
- Windows 10 veya 11 x64
- Node.js LTS: https://nodejs.org/

ADIMLAR:
1) ZIP'i Windows bilgisayarında bir klasöre çıkar.
2) Klasörün içine gir. Boş alana Shift + sağ tık yapıp "Terminalde aç" seç.
3) Şu komutları sırayla çalıştır:
   npm install
   npm run dist
4) EXE şu klasörde oluşur:
   dist\\Vayfox Launcher Setup 1.0.0.exe

NOTLAR:
- Bu paket gerçek Electron masaüstü uygulamasıdır ve NSIS kurulum sihirbazı üretir.
- Minecraft hesap girişi, oyun dosyalarını indirme, Java sürüm yönetimi,
  bulut duyuru/yönetici sistemi ve otomatik güncelleme henüz dahil değildir.
- Oyun düğmeleri Windows minecraft:// protokolünü çağırır; Minecraft kurulu olmalıdır.
- Resmî oyun lisansını atlatmaz veya oyun dosyalarını içermez.
- EXE üretimi Windows üzerinde yapılmalıdır; bu ZIP tek başına EXE değildir.
