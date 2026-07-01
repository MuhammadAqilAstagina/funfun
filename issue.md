# Rencana Implementasi: Sistem Manajemen Mahasiswa (Verifikasi Skill, Portofolio & Klaim Reward)

Dokumen ini berisi panduan spesifikasi teknis dan tahapan implementasi langkah-demi-langkah bagi junior programmer atau model AI untuk membangun API Backend menggunakan **Node.js, Express.js, dan Sequelize ORM**.

---

## 1. Arsitektur & Struktur Folder
Proyek harus menggunakan arsitektur folder yang rapi dengan memisahkan tanggung jawab (Separation of Concerns). Buat struktur folder berikut di dalam proyek:

```text
funfun/
├── config/
│   └── config.js                  # Konfigurasi database Sequelize (Sudah ada)
├── controllers/
│   ├── authController.js          # Logika login & logout
│   ├── adminController.js         # Logika fitur admin (dashboard, verifikasi, dsb.)
│   └── mahasiswaController.js     # Logika fitur mahasiswa (profile, submission, claim)
├── middlewares/
│   └── auth.js                    # Middleware verifikasi JWT & otorisasi role
├── migrations/                    # File-file migrasi database (UUID)
├── models/
│   ├── index.js                   # Loader otomatis model Sequelize (Sudah ada)
│   ├── User.js
│   ├── SkillSubmission.js
│   ├── PortfolioSubmission.js
│   ├── Reward.js
│   └── ClaimHistory.js
├── routes/
│   ├── authRoutes.js              # Routing /api/auth
│   ├── adminRoutes.js             # Routing /api/admin
│   └── mahasiswaRoutes.js         # Routing /api/mahasiswa
├── .env                           # Konfigurasi environment (DB credentials & JWT secret)
├── app.js                         # Entry point Express app (Sudah ada)
└── package.json
```

---

## 2. Instalasi Package Pendukung
Sebelum menulis kode, instal package tambahan yang diperlukan untuk enkripsi password dan token autentikasi:
```bash
npm install jsonwebtoken bcryptjs
```
*Catatan: Gunakan `bcryptjs` karena tidak memerlukan kompilasi C++ asli saat instalasi, menjadikannya lebih portabel.*

---

## 3. Konfigurasi Environment Variable (`.env`)
Tambahkan variabel baru di file [`.env`](file:///d:/Coding/project/funfun/.env) untuk mengamankan JWT secret:
```env
JWT_SECRET=super_secret_key_untuk_jwt_12345
JWT_EXPIRES_IN=24h
```

---

## 4. Spesifikasi Database: Migrasi & Model (Sequelize)
Gunakan **UUID v4** untuk primary key di semua tabel untuk meningkatkan keamanan data.

### A. Tabel & Model `User`
- **Tabel**: `Users`
- **File Model**: [`models/User.js`](file:///d:/Coding/project/funfun/models/User.js)
- **Atribut**:
  - `id`: UUID (Primary Key, Default: `UUIDV4`)
  - `name`: String (Not Null)
  - `email`: String (Unique, Not Null)
  - `password`: String (Hashed, Not Null)
  - `role`: Enum `['admin', 'mahasiswa']` (Default: `'mahasiswa'`)
  - `total_points`: Integer (Default: `0`)
- **Relasi**:
  - `hasMany(SkillSubmission, { foreignKey: 'user_id' })`
  - `hasMany(PortfolioSubmission, { foreignKey: 'user_id' })`
  - `hasMany(ClaimHistory, { foreignKey: 'user_id' })`
- **Ketentuan Tambahan**: Gunakan Sequelize hook `beforeCreate` dan `beforeUpdate` untuk melakukan hashing password menggunakan `bcryptjs` sebelum data disimpan.

### B. Tabel & Model `SkillSubmission`
- **Tabel**: `SkillSubmissions`
- **File Model**: [`models/SkillSubmission.js`](file:///d:/Coding/project/funfun/models/SkillSubmission.js)
- **Atribut**:
  - `id`: UUID (Primary Key, Default: `UUIDV4`)
  - `user_id`: UUID (Foreign Key -> `Users.id`, Not Null)
  - `skill_name`: String (Not Null)
  - `proof_link`: String (Not Null)
  - `status`: Enum `['pending', 'approved', 'rejected']` (Default: `'pending'`)
  - `points_awarded`: Integer (Default: `50`)
- **Relasi**:
  - `belongsTo(User, { foreignKey: 'user_id' })`

### C. Tabel & Model `PortfolioSubmission`
- **Tabel**: `PortfolioSubmissions`
- **File Model**: [`models/PortfolioSubmission.js`](file:///d:/Coding/project/funfun/models/PortfolioSubmission.js)
- **Atribut**:
  - `id`: UUID (Primary Key, Default: `UUIDV4`)
  - `user_id`: UUID (Foreign Key -> `Users.id`, Not Null)
  - `project_name`: String (Not Null)
  - `description`: Text
  - `proof_link`: String (Not Null)
  - `status`: Enum `['pending', 'approved', 'rejected']` (Default: `'pending'`)
  - `points_awarded`: Integer (Default: `100`)
- **Relasi**:
  - `belongsTo(User, { foreignKey: 'user_id' })`

### D. Tabel & Model `Reward`
- **Tabel**: `Rewards`
- **File Model**: [`models/Reward.js`](file:///d:/Coding/project/funfun/models/Reward.js)
- **Atribut**:
  - `id`: UUID (Primary Key, Default: `UUIDV4`)
  - `title`: String (Not Null)
  - `description`: Text
  - `image_url`: String (Nullable)
  - `point_cost`: Integer (Not Null)
- **Relasi**:
  - `hasMany(ClaimHistory, { foreignKey: 'reward_id' })`

### E. Tabel & Model `ClaimHistory`
- **Tabel**: `ClaimHistories`
- **File Model**: [`models/ClaimHistory.js`](file:///d:/Coding/project/funfun/models/ClaimHistory.js)
- **Atribut**:
  - `id`: UUID (Primary Key, Default: `UUIDV4`)
  - `user_id`: UUID (Foreign Key -> `Users.id`, Not Null)
  - `reward_id`: UUID (Foreign Key -> `Rewards.id`, Not Null)
  - `claimed_at`: Date (Default: `NOW`)
- **Relasi**:
  - `belongsTo(User, { foreignKey: 'user_id' })`
  - `belongsTo(Reward, { foreignKey: 'reward_id' })`

---

## 5. Implementasi Middleware Autentikasi & Otorisasi
Buat file [`middlewares/auth.js`](file:///d:/Coding/project/funfun/middlewares/auth.js) untuk menangani autentikasi JWT dan pengecekan hak akses role.

### Kerangka Kode Middleware:
```javascript
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Middleware untuk memverifikasi JWT Token
const authenticateJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token tidak disediakan atau format salah.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User tidak ditemukan.' });
    }

    req.user = user; // Simpan data user ke request object
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa.', error: error.message });
  }
};

// Middleware untuk pengecekan Role
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki hak akses untuk tindakan ini.' });
    }
    next();
  };
};

module.exports = { authenticateJWT, authorizeRole };
```

---

## 6. Detail Logika Controller & Database Transaction
Gunakan blok `try-catch` di seluruh controller untuk menangani error dengan baik dan kembalikan response dengan format JSON yang konsisten.

### A. Authentication (`controllers/authController.js`)
1. **Login (`POST /api/auth/login`)**:
   - Cari user berdasarkan email. Jika tidak ada, kembalikan response `401 Unauthorized` dengan pesan "Email atau password salah".
   - Verifikasi password input dengan password hash di database menggunakan `bcrypt.compare()`. Jika salah, kembalikan `401 Unauthorized`.
   - Buat token JWT yang berisi payload `{ id: user.id, role: user.role }` dengan expiry time sesuai `.env`.
   - Kembalikan token, nama, email, dan role user dalam response JSON.
2. **Logout (`POST /api/auth/logout`)**:
   - Karena JWT bersifat stateless, instruksikan client untuk menghapus token dari storage lokal (misalnya localStorage/cookie).
   - Kembalikan response sukses `200 OK` dengan pesan logout berhasil.

### B. Admin Features (`controllers/adminController.js`)
1. **Dashboard (`GET /api/admin/dashboard`)**:
   - Hitung total mahasiswa (`role = 'mahasiswa'`).
   - Hitung total submission terverifikasi (status `'approved'`) untuk skill dan portofolio.
   - Ambil reward terpopuler dengan melakukan agregasi `count` data klaim pada `ClaimHistory` di-group berdasarkan `reward_id` dan disortir DESC.
2. **Mahasiswa List (`GET /api/admin/mahasiswa`)**:
   - Menerima query parameter opsional: `search` (mencari berdasarkan nama skill yang pernah disubmit) atau `min_points` (filter total poin user >= nilai input).
   - Gunakan `Sequelize.Op.gte` untuk filter poin, dan lakukan `include` ke model `SkillSubmission` dengan filter `like` pada atribut `skill_name`.
3. **Verify Skill (`PUT /api/admin/verification/skill/:id`)**:
   - **Wajib menggunakan Database Transaction** (`sequelize.transaction`).
   - Cari data `SkillSubmission` berdasarkan ID. Jika tidak ada, kirim response `404 Not Found`.
   - Jika status saat ini bukan `'pending'`, kembalikan `400 Bad Request`.
   - Update status menjadi `'approved'` atau `'rejected'` berdasarkan body request.
   - Jika di-approve:
     - Cari `User` pemilik submission.
     - Tambahkan `total_points` user sebesar `points_awarded` dari submission.
     - Simpan perubahan user dan submission dalam transaksi yang sama.
   - Commit transaksi jika sukses, rollback jika terjadi error.
4. **Verify Portfolio (`PUT /api/admin/verification/portfolio/:id`)**:
   - Gunakan logika transaksi database yang sama seperti verifikasi skill. Jika status di-update menjadi `'approved'`, tambahkan `points_awarded` ke `total_points` User pemilik portofolio.
5. **Create Reward katalog (`POST /api/admin/rewards`)**:
   - Input: `title`, `description`, `image_url` (opsional), dan `point_cost`.
   - Buat item baru di tabel `Rewards`.

### C. Mahasiswa Features (`controllers/mahasiswaController.js`)
1. **Profile (`GET /api/mahasiswa/profile`)**:
   - Kembalikan data profile user yang sedang login (`req.user`) termasuk `total_points`.
   - Sertakan riwayat `SkillSubmissions` dan `PortfolioSubmissions` milik user tersebut (gunakan `include`).
2. **Submit Skill (`POST /api/mahasiswa/submissions/skill`)**:
   - Input: `skill_name`, `proof_link`.
   - Simpan ke tabel `SkillSubmissions` dengan `user_id = req.user.id`, `status = 'pending'`, dan `points_awarded = 50`.
3. **Submit Portfolio (`POST /api/mahasiswa/submissions/portfolio`)**:
   - Input: `project_name`, `description`, `proof_link`.
   - Simpan ke tabel `PortfolioSubmissions` dengan `user_id = req.user.id`, `status = 'pending'`, dan `points_awarded = 100`.
4. **Leaderboard (`GET /api/mahasiswa/leaderboard`)**:
   - Cari semua user dengan role `'mahasiswa'`.
   - Sortir berdasarkan `total_points` descending (`DESC`).
   - Kembalikan list user dengan nama, email, dan total poin saja (sembunyikan password hash!).
5. **View Catalog (`GET /api/mahasiswa/rewards`)**:
   - Tampilkan seluruh reward yang ada di tabel `Rewards`.
6. **Claim Reward (`POST /api/mahasiswa/rewards/claim/:id`)**:
   - **Wajib menggunakan Database Transaction** (`sequelize.transaction`).
   - Cari data `Reward` berdasarkan ID. Jika tidak ada, kembalikan `404 Not Found`.
   - Cari data `User` terbaru untuk mengecek poin.
   - Validasi: Cek apakah `total_points` user >= `point_cost` reward. Jika tidak cukup, kembalikan response `400 Bad Request` dengan pesan "Poin tidak mencukupi untuk mengklaim reward ini".
   - Kurangi `total_points` user sebesar `point_cost`.
   - Buat record baru di tabel `ClaimHistories` dengan `user_id = req.user.id`, `reward_id = reward.id`, dan `claimed_at = new Date()`.
   - Simpan perubahan user dan buat record log di dalam transaksi.
   - Commit jika sukses, rollback jika error.

---

## 7. Routing & Endpoint Mapping

### Auth Routes
File: [`routes/authRoutes.js`](file:///d:/Coding/project/funfun/routes/authRoutes.js)

| Method | Path | Access | Controller Method | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/login` | Public | `authController.login` | Autentikasi user & generate JWT token |
| **POST** | `/api/auth/logout` | Authenticated | `authController.logout` | Keluar dari sesi (invalidasi token di client) |

### Admin Routes
File: [`routes/adminRoutes.js`](file:///d:/Coding/project/funfun/routes/adminRoutes.js)
*(Semua route admin wajib melewati middleware `authenticateJWT` dan `authorizeRole('admin')`)*

| Method | Path | Access | Controller Method | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/admin/dashboard` | Admin Only | `adminController.getDashboard` | Statistik dashboard (agregasi Sequelize) |
| **GET** | `/api/admin/mahasiswa` | Admin Only | `adminController.getMahasiswaList` | Mendapatkan list mahasiswa dengan search/filter |
| **PUT** | `/api/admin/verification/skill/:id` | Admin Only | `adminController.verifySkill` | Approve/Reject pengajuan skill (Transaction) |
| **PUT** | `/api/admin/verification/portfolio/:id` | Admin Only | `adminController.verifyPortfolio` | Approve/Reject pengajuan portofolio (Transaction) |
| **POST** | `/api/admin/rewards` | Admin Only | `adminController.createReward` | Menambah item reward baru ke katalog |

### Mahasiswa Routes
File: [`routes/mahasiswaRoutes.js`](file:///d:/Coding/project/funfun/routes/mahasiswaRoutes.js)
*(Semua route mahasiswa wajib melewati middleware `authenticateJWT`)*

| Method | Path | Access | Controller Method | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/mahasiswa/profile` | Mahasiswa Only | `mahasiswaController.getProfile` | Detail profil & riwayat pengajuan milik sendiri (Role: mahasiswa) |
| **POST** | `/api/mahasiswa/submissions/skill` | Mahasiswa Only | `mahasiswaController.submitSkill` | Pengajuan verifikasi skill baru (Role: mahasiswa) |
| **POST** | `/api/mahasiswa/submissions/portfolio` | Mahasiswa Only | `mahasiswaController.submitPortfolio` | Pengajuan verifikasi portofolio baru (Role: mahasiswa) |
| **GET** | `/api/mahasiswa/leaderboard` | Authenticated | `mahasiswaController.getLeaderboard` | List ranking mahasiswa disortir berdasarkan poin tertinggi |
| **GET** | `/api/mahasiswa/rewards` | Authenticated | `mahasiswaController.getRewards` | Katalog reward yang tersedia untuk diklaim |
| **POST** | `/api/mahasiswa/rewards/claim/:id` | Mahasiswa Only | `mahasiswaController.claimReward` | Klaim reward dari katalog dengan potong poin (Transaction) |

*Catatan: Route dengan akses **Mahasiswa Only** harus dijaga oleh `authorizeRole('mahasiswa')`.*

---

## 8. Langkah-Langkah Pengerjaan Secara Urut (Roadmap)

1. **Step 1: Setup Dependensi & Environment**
   - Jalankan `npm install jsonwebtoken bcryptjs` di terminal.
   - Tambahkan `JWT_SECRET` di file `.env`.
   
2. **Step 2: Generate Migration & Model Sequelize**
   - Buat kelima model (`User`, `SkillSubmission`, `PortfolioSubmission`, `Reward`, `ClaimHistory`) dan migrasinya sesuai spesifikasi UUID.
   - Jalankan perintah migrasi:
     ```bash
     npx sequelize-cli db:migrate
     ```

3. **Step 3: Setup Relasi Model**
   - Definisikan metode `associate` di setiap file model Sequelize agar dapat melakukan join table (`include`) dengan lancar.
   - Pastikan database terisi dengan beberapa dummy user (admin dan mahasiswa) lewat seeder untuk memudahkan pengetesan.

4. **Step 4: Buat Auth Middleware**
   - Buat file [`middlewares/auth.js`](file:///d:/Coding/project/funfun/middlewares/auth.js) untuk menangani autentikasi JWT token dan pengecekan role `'admin'` / `'mahasiswa'`.

5. **Step 5: Hubungkan Router Utama di `app.js`**
   - Buat router-router kosong di direktori `routes/`.
   - Di file [`app.js`](file:///d:/Coding/project/funfun/app.js), daftarkan router-router tersebut:
     ```javascript
     app.use('/api/auth', require('./routes/authRoutes'));
     app.use('/api/admin', require('./routes/adminRoutes'));
     app.use('/api/mahasiswa', require('./routes/mahasiswaRoutes'));
     ```

6. **Step 6: Implementasi Auth Controller**
   - Buat logika login di [`controllers/authController.js`](file:///d:/Coding/project/funfun/controllers/authController.js) dengan bcrypt password compare dan jwt token sign.

7. **Step 7: Implementasi Mahasiswa Controller**
   - Implementasikan profile retrieval, submissions (skill/portfolio), leaderboard, rewards list, dan logika klaim reward menggunakan database transaction.

8. **Step 8: Implementasi Admin Controller**
   - Implementasikan dashboard analytics menggunakan agregasi Sequelize, pencarian mahasiswa dengan query filter, verifikasi submission dengan database transaction, dan input katalog reward baru.

---

## 9. Kriteria Pengujian (Verification Checklist)
* **Registrasi & Login**: Pastikan password tersimpan dalam bentuk terenkripsi (hash) di database. Pastikan login berhasil mengembalikan token JWT.
* **Autentikasi JWT**: Pastikan endpoint bertanda "Authenticated" atau "Admin Only/Mahasiswa Only" menolak request yang tidak menyertakan JWT token valid di header `Authorization`.
* **Proteksi Role**: Pastikan user dengan role `'mahasiswa'` mendapatkan error `403 Forbidden` saat mengakses endpoint `/api/admin/*`.
* **Database Transaction**:
  - Saat admin menyetujui skill/portofolio, total poin mahasiswa harus bertambah. Jika proses error di tengah jalan, status dan poin tidak boleh berubah.
  - Saat mahasiswa mengklaim reward, poin harus berkurang dan log tercatat di `ClaimHistories`. Jika poin tidak cukup, proses klaim harus ditolak (error `400`) dan poin tidak berkurang.
