const express = require('express');
const router = express.Router();
const db = require('../db'); // Mundur 1 folder (..) untuk memanggil jembatan database

// ==========================================
// 1. ENDPOINT GET: MENGAMBIL SEMUA BUKU
// ==========================================
router.get('/', async (req, res) => {
    try {
        // Ini yang bikin data gak dobel lagi (ON tabel_book.category_id = tabel_categories.id)
        const query = `
            SELECT tabel_book.*, tabel_categories.name AS category_name 
            FROM tabel_book 
            JOIN tabel_categories ON tabel_book.category_id = tabel_categories.id;
        `;
        const [rows] = await db.query(query);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server Error: " + error.message });
    }
});

// ==========================================
// 2. ENDPOINT POST: MENAMBAH BUKU BARU
// ==========================================
router.post('/', async (req, res) => {
    try {
        // 1. Tangkap data dari Postman / Frontend
        const { title, author, summary, cover, category_id } = req.body;

        // 2. Validasi sederhana
        if (!title || !author || !summary || category_id === undefined) {
            return res.status(400).json({ success: false, message: "Data judul, penulis, dan ringkasan tidak boleh kosong!" });
        }

        // 3. Query SQL (Pastikan nama tabel 'tabel_book' dan ada 5 buah tanda tanya yang dipisah koma)
        const query = `INSERT INTO tabel_book (title, author, summary, cover, category_id) VALUES (?, ?, ?, ?, ?)`;
        
        // 4. Eksekusi ke Database (Urutan array di bawah INI WAJIB sama dengan urutan kolom di query atas)
        const [result] = await db.query(query, [title, author, summary, cover || 'default.jpg', category_id]);

        // 5. Beri respon sukses
        res.status(201).json({ success: true, message: "Mantap, Buku berhasil ditambahkan ke database!" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Server Error: " + error.message });
    }
});

// ==========================================
// 3. ENDPOINT DELETE: MENGHAPUS BUKU
// ==========================================
router.delete('/:id', async (req, res) => {
    try {
        const articleId = req.params.id;

        // PERBAIKAN: Gunakan nama tabel yang benar yaitu 'tabel_book' (sebelumnya cuma 'book')
        const query = `DELETE FROM tabel_book WHERE id = ?`;
        const [result] = await db.query(query, [articleId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Gagal dihapus! Buku dengan ID tersebut tidak ditemukan."
            });
        }

        res.status(200).json({
            success: true,
            message: `Mantap! Buku dengan ID ${articleId} telah hangus tak tersisa.`
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Server Error: " + error.message });
    }
});
// ==========================================
// 4. ENDPOINT PUT: MENGEDIT/MENGUBAH BUKU (ANTI-ERROR)
// ==========================================
router.put('/:id', async (req, res) => {
    try {
        const articleId = req.params.id;
        
        // 1. Ambil semua kemungkinan nama data dari frontend
        const { title, author, summary, content, image, cover, category_id } = req.body; 

        // 2. LOGIKA CADANGAN: Jika salah satu nama field berbeda, kita satukan di sini
        const fixTitle = title;
        const fixAuthor = author || 'Penulis';          // Jika frontend lupa kirim author, kita isi 'Penulis'
        const fixSummary = summary || content;          // Jika frontend kirim 'content', otomatis masuk ke 'summary'
        const fixCover = cover || image || 'default.jpg'; // Jika frontend kirim 'image' atau 'cover'
        const fixCategoryId = category_id;

        // 3. Validasi dasar agar data krusial tidak kosong
        if (!fixTitle || !fixSummary) {
            return res.status(400).json({ success: false, message: "Judul dan Isi/Ringkasan tidak boleh kosong!" });
        }

        // 4. Jalankan Query SQL
        const query = `
            UPDATE tabel_book 
            SET title = ?, author = ?, summary = ?, cover = ?, category_id = ? 
            WHERE id = ?
        `;
        
        const [result] = await db.query(query, [fixTitle, fixAuthor, fixSummary, fixCover, fixCategoryId, articleId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: "Buku tidak ditemukan!" });
        }

        res.status(200).json({ success: true, message: `Mantap! Buku nomor ${articleId} berhasil diperbarui.` });
        
    } catch (error) {
        console.error("Detail Error PUT:", error);
        res.status(500).json({ success: false, message: "Server Error: " + error.message });
    }
});


module.exports = router; // Wajib diekspor agar bisa dipakai oleh server.js

