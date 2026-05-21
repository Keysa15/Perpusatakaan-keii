import {
    getBooks,
    getBookById,
    addBook,
    updateBook,
    deleteBook,
    getMembers,
    getMemberById,
    addMember,
    updateMember,
    deleteMember,
    getTransactions,
    addTransaction,
    returnBook,
    getActiveBorrowsByMember,
    validateAdmin,
    validateMember,
    getStatistics
} from './database.js';

// Global state
let currentUser = null;
let currentRole = null;
let editingBookId = null;
let editingMemberId = null;

// Page navigation
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

window.showLanding = function() {
    showPage('landingPage');
};

window.showLogin = function(role) {
    currentRole = role;
    showPage('loginPage');
    
    const title = document.getElementById('loginTitle');
    const registerLink = document.getElementById('registerLink');
    
    if (role === 'admin') {
        title.textContent = 'Login Admin';
        registerLink.style.display = 'none';
    } else {
        title.textContent = 'Login User';
        registerLink.style.display = 'block';
    }
    
    document.getElementById('loginForm').reset();
};

window.showRegister = function() {
    showPage('registerPage');
    document.getElementById('registerForm').reset();
};

// Authentication
window.handleLogin = function(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (currentRole === 'admin') {
        if (validateAdmin(email, password)) {
            currentUser = { email, role: 'admin' };
            showAdminDashboard();
            showToast('Login berhasil! Selamat datang Admin', 'success');
        } else {
            showToast('Email atau password admin salah!', 'error');
        }
    } else {
        const member = validateMember(email, password);
        if (member) {
            currentUser = { ...member, role: 'user' };
            showUserDashboard();
            showToast(`Selamat datang, ${member.name}!`, 'success');
        } else {
            showToast('Email atau password salah!', 'error');
        }
    }
};

window.handleRegister = function(event) {
    event.preventDefault();
    
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const phone = document.getElementById('regPhone').value;
    const address = document.getElementById('regAddress').value;
    
    // Check if email already exists
    const members = getMembers();
    if (members.find(m => m.email === email)) {
        showToast('Email sudah terdaftar!', 'error');
        return;
    }
    
    const newMember = {
        name,
        email,
        password,
        phone,
        address
    };
    
    addMember(newMember);
    showToast('Registrasi berhasil! Silakan login', 'success');
    showLogin('user');
};

window.logout = function() {
    currentUser = null;
    currentRole = null;
    showLanding();
    showToast('Logout berhasil', 'success');
};

// Admin Dashboard
function showAdminDashboard() {
    showPage('adminPage');
    document.getElementById('adminName').textContent = currentUser.email;
    updateAdminStats();
    loadBooksTable();
    showAdminTab('books');
}

function updateAdminStats() {
    const stats = getStatistics();
    document.getElementById('totalBooks').textContent = stats.totalBooks;
    document.getElementById('totalMembers').textContent = stats.totalMembers;
    document.getElementById('activeBorrows').textContent = stats.activeBorrows;
}

window.showAdminTab = function(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    if (tabName === 'books') {
        document.getElementById('booksTab').classList.add('active');
        loadBooksTable();
    } else if (tabName === 'members') {
        document.getElementById('membersTab').classList.add('active');
        loadMembersTable();
    } else if (tabName === 'transactions') {
        document.getElementById('transactionsTab').classList.add('active');
        loadTransactionsTable();
    }
};

// Books Management
function loadBooksTable() {
    const books = getBooks();
    const tbody = document.getElementById('booksTableBody');
    
    if (books.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;">Belum ada buku</td></tr>';
        return;
    }
    
    tbody.innerHTML = books.map(book => `
        <tr>
            <td><img src="${book.cover}" alt="${book.title}" class="book-cover-small"></td>
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td>${book.genre}</td>
            <td>${book.isbn}</td>
            <td>${book.stock}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="editBook('${book.id}')" class="btn btn-primary btn-small">Edit</button>
                    <button onclick="confirmDeleteBook('${book.id}')" class="btn btn-danger btn-small">Hapus</button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.searchAdminBooks = function() {
    const searchTerm = document.getElementById('adminBookSearch').value.toLowerCase();
    const books = getBooks();
    const filtered = books.filter(book => 
        book.title.toLowerCase().includes(searchTerm) ||
        book.genre.toLowerCase().includes(searchTerm)
    );
    
    const tbody = document.getElementById('booksTableBody');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;">Tidak ada buku ditemukan</td></tr>';
        return;
    }
    
    tbody.innerHTML = filtered.map(book => `
        <tr>
            <td><img src="${book.cover}" alt="${book.title}" class="book-cover-small"></td>
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td>${book.genre}</td>
            <td>${book.isbn}</td>
            <td>${book.stock}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="editBook('${book.id}')" class="btn btn-primary btn-small">Edit</button>
                    <button onclick="confirmDeleteBook('${book.id}')" class="btn btn-danger btn-small">Hapus</button>
                </div>
            </td>
        </tr>
    `).join('');
};

window.showAddBookModal = function() {
    editingBookId = null;
    document.getElementById('bookModalTitle').textContent = 'Tambah Buku';
    document.getElementById('bookForm').reset();
    document.getElementById('coverPreview').innerHTML = '';
    document.getElementById('bookModal').classList.add('active');
};

window.editBook = function(bookId) {
    editingBookId = bookId;
    const book = getBookById(bookId);
    
    document.getElementById('bookModalTitle').textContent = 'Edit Buku';
    document.getElementById('bookId').value = book.id;
    document.getElementById('bookTitle').value = book.title;
    document.getElementById('bookAuthor').value = book.author;
    document.getElementById('bookGenre').value = book.genre;
    document.getElementById('bookISBN').value = book.isbn;
    document.getElementById('bookStock').value = book.stock;
    document.getElementById('bookDescription').value = book.description || '';

    
    if (book.cover) {
        document.getElementById('coverPreview').innerHTML = `<img src="${book.cover}" alt="Cover">`;
    }
    
    document.getElementById('bookModal').classList.add('active');
};

window.closeBookModal = function() {
    document.getElementById('bookModal').classList.remove('active');
    editingBookId = null;
};

window.previewCover = function(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('coverPreview').innerHTML = `<img src="${e.target.result}" alt="Cover Preview">`;
        };
        reader.readAsDataURL(file);
    }
};

window.handleBookSubmit = function(event) {
    event.preventDefault();
    
    const bookData = {
        title: document.getElementById('bookTitle').value,
        author: document.getElementById('bookAuthor').value,
        genre: document.getElementById('bookGenre').value,
        isbn: document.getElementById('bookISBN').value,
        stock: parseInt(document.getElementById('bookStock').value),
        description: document.getElementById('bookDescription').value,
        cover: 'https://mgx-backend-cdn.metadl.com/generate/images/962196/2026-02-09/3868a3af-e99c-4d11-92b1-b485c75c0eb8.png'
    };
    
    // Handle cover upload
    const coverInput = document.getElementById('bookCover');
    if (coverInput.files.length > 0) {
        const reader = new FileReader();
        reader.onload = function(e) {
            bookData.cover = e.target.result;
            saveBook(bookData);
        };
        reader.readAsDataURL(coverInput.files[0]);
    } else {
        if (editingBookId) {
            const existingBook = getBookById(editingBookId);
            bookData.cover = existingBook.cover;
        }
        saveBook(bookData);
    }
};

function saveBook(bookData) {
    if (editingBookId) {
        updateBook(editingBookId, bookData);
        showToast('Buku berhasil diupdate!', 'success');
    } else {
        addBook(bookData);
        showToast('Buku berhasil ditambahkan!', 'success');
    }
    
    closeBookModal();
    loadBooksTable();
    updateAdminStats();
}

window.confirmDeleteBook = function(bookId) {
    if (confirm('Apakah Anda yakin ingin menghapus buku ini?')) {
        deleteBook(bookId);
        showToast('Buku berhasil dihapus!', 'success');
        loadBooksTable();
        updateAdminStats();
    }
};

// Members Management
function loadMembersTable() {
    const members = getMembers();
    const tbody = document.getElementById('membersTableBody');
    
    if (members.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;">Belum ada anggota</td></tr>';
        return;
    }
    
    tbody.innerHTML = members.map(member => `
        <tr>
            <td>${member.name}</td>
            <td>${member.email}</td>
            <td>${member.phone}</td>
            <td>${member.address}</td>
            <td>${member.joinDate}</td>
            <td>${member.borrowedBooks ? member.borrowedBooks.length : 0}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="editMember('${member.id}')" class="btn btn-primary btn-small">Edit</button>
                    <button onclick="confirmDeleteMember('${member.id}')" class="btn btn-danger btn-small">Hapus</button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.searchMembers = function() {
    const searchTerm = document.getElementById('memberSearch').value.toLowerCase();
    const members = getMembers();
    const filtered = members.filter(member => 
        member.name.toLowerCase().includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm)
    );
    
    const tbody = document.getElementById('membersTableBody');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px;">Tidak ada anggota ditemukan</td></tr>';
        return;
    }
    
    tbody.innerHTML = filtered.map(member => `
        <tr>
            <td>${member.name}</td>
            <td>${member.email}</td>
            <td>${member.phone}</td>
            <td>${member.address}</td>
            <td>${member.joinDate}</td>
            <td>${member.borrowedBooks ? member.borrowedBooks.length : 0}</td>
            <td>
                <div class="action-buttons">
                    <button onclick="editMember('${member.id}')" class="btn btn-primary btn-small">Edit</button>
                    <button onclick="confirmDeleteMember('${member.id}')" class="btn btn-danger btn-small">Hapus</button>
                </div>
            </td>
        </tr>
    `).join('');
};

window.showAddMemberModal = function() {
    editingMemberId = null;
    document.getElementById('memberModalTitle').textContent = 'Tambah Anggota';
    document.getElementById('memberForm').reset();
    document.getElementById('memberModal').classList.add('active');
};

window.editMember = function(memberId) {
    editingMemberId = memberId;
    const member = getMemberById(memberId);
    
    document.getElementById('memberModalTitle').textContent = 'Edit Anggota';
    document.getElementById('memberId').value = member.id;
    document.getElementById('memberName').value = member.name;
    document.getElementById('memberEmail').value = member.email;
    document.getElementById('memberPassword').value = member.password;
    document.getElementById('memberPhone').value = member.phone;
    document.getElementById('memberAddress').value = member.address;
    
    document.getElementById('memberModal').classList.add('active');
};

window.closeMemberModal = function() {
    document.getElementById('memberModal').classList.remove('active');
    editingMemberId = null;
};

window.handleMemberSubmit = function(event) {
    event.preventDefault();
    
    const memberData = {
        name: document.getElementById('memberName').value,
        email: document.getElementById('memberEmail').value,
        password: document.getElementById('memberPassword').value,
        phone: document.getElementById('memberPhone').value,
        address: document.getElementById('memberAddress').value
    };
    
    if (editingMemberId) {
        updateMember(editingMemberId, memberData);
        showToast('Anggota berhasil diupdate!', 'success');
    } else {
        // Check if email already exists
        const members = getMembers();
        if (members.find(m => m.email === memberData.email)) {
            showToast('Email sudah terdaftar!', 'error');
            return;
        }
        addMember(memberData);
        showToast('Anggota berhasil ditambahkan!', 'success');
    }
    
    closeMemberModal();
    loadMembersTable();
    updateAdminStats();
};

window.confirmDeleteMember = function(memberId) {
    const member = getMemberById(memberId);
    if (member.borrowedBooks && member.borrowedBooks.length > 0) {
        showToast('Tidak dapat menghapus anggota yang masih meminjam buku!', 'error');
        return;
    }
    
    if (confirm('Apakah Anda yakin ingin menghapus anggota ini?')) {
        deleteMember(memberId);
        showToast('Anggota berhasil dihapus!', 'success');
        loadMembersTable();
        updateAdminStats();
    }
};

// Transactions Management
function loadTransactionsTable() {
    const transactions = getTransactions();
    const tbody = document.getElementById('transactionsTableBody');
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px;">Belum ada transaksi</td></tr>';
        return;
    }
    
    tbody.innerHTML = transactions.map(transaction => {
        const member = getMemberById(transaction.memberId);
        const book = getBookById(transaction.bookId);
        const statusClass = transaction.status === 'borrowed' ? 'badge-warning' : 'badge-success';
        const statusText = transaction.status === 'borrowed' ? 'Dipinjam' : 'Dikembalikan';
        
        return `
            <tr>
                <td>${transaction.id}</td>
                <td>${member ? member.name : 'Unknown'}</td>
                <td>${book ? book.title : 'Unknown'}</td>
                <td>${transaction.borrowDate}</td>
                <td>${transaction.returnDate || '-'}</td>
                <td><span class="badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    }).join('');
}

// User Dashboard
function showUserDashboard() {
    showPage('userPage');
    document.getElementById('userName').textContent = currentUser.name;
    showUserTab('catalog');
}

window.showUserTab = function(tabName) {
    // Update tab buttons
    document.querySelectorAll('.user-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Update tab content
    if (tabName === 'catalog') {
        document.getElementById('catalogTab').classList.add('active');
        document.getElementById('mybooksTab').classList.remove('active');
        loadBooksGrid();
    } else if (tabName === 'mybooks') {
        document.getElementById('catalogTab').classList.remove('active');
        document.getElementById('mybooksTab').classList.add('active');
        loadMyBooks();
    }
};

function loadBooksGrid() {
    const books = getBooks();
    const grid = document.getElementById('booksGrid');
    
    if (books.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><p>Belum ada buku tersedia</p></div>';
        return;
    }
    
    grid.innerHTML = books.map(book => `
        <div class="book-card">
            <img src="${book.cover}" alt="${book.title}" class="book-cover">
            <div class="book-info">
                <h3 class="book-title">${book.title}</h3>
                <p class="book-author">oleh ${book.author}</p>
                <span class="book-genre">${book.genre}</span>
                <p class="book-stock">Stok tersedia: ${book.stock}</p>
                <div class="book-actions">
                    <button onclick="borrowBook('${book.id}')" class="btn btn-primary btn-small" ${book.stock === 0 ? 'disabled' : ''}>
                        ${book.stock === 0 ? 'Stok Habis' : 'Pinjam'}
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

window.searchUserBooks = function() {
    const searchTerm = document.getElementById('userBookSearch').value.toLowerCase();
    const genreFilter = document.getElementById('genreFilter').value;
    
    let books = getBooks();
    
    if (searchTerm) {
        books = books.filter(book => book.title.toLowerCase().includes(searchTerm));
    }
    
    if (genreFilter) {
        books = books.filter(book => book.genre === genreFilter);
    }
    
    const grid = document.getElementById('booksGrid');
    if (books.length === 0) {
        grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔍</div><p>Tidak ada buku ditemukan</p></div>';
        return;
    }
    
    grid.innerHTML = books.map(book => `
        <div class="book-card">
            <img src="${book.cover}" alt="${book.title}" class="book-cover">
            <div class="book-info">
                <h3 class="book-title">${book.title}</h3>
                <p class="book-author">oleh ${book.author}</p>
                <span class="book-genre">${book.genre}</span>
                <p class="book-stock">Stok tersedia: ${book.stock}</p>
                <div class="book-actions">
                    <button onclick="borrowBook('${book.id}')" class="btn btn-primary btn-small" ${book.stock === 0 ? 'disabled' : ''}>
                        ${book.stock === 0 ? 'Stok Habis' : 'Pinjam'}
                    </button>
                </div>
            </div>
        </div>
    `).join('');
};

window.filterByGenre = function() {
    searchUserBooks();
};

window.borrowBook = function(bookId) {
    const book = getBookById(bookId);
    
    if (book.stock === 0) {
        showToast('Maaf, stok buku habis!', 'error');
        return;
    }
    
    // Check if user already borrowed 3 books
    const activeBorrows = getActiveBorrowsByMember(currentUser.id);
    if (activeBorrows.length >= 3) {
        showToast('Anda sudah meminjam 3 buku. Kembalikan buku terlebih dahulu!', 'error');
        return;
    }
    
    // Check if user already borrowed this book
    if (activeBorrows.find(t => t.bookId === bookId)) {
        showToast('Anda sudah meminjam buku ini!', 'error');
        return;
    }
    
    const transaction = {
        memberId: currentUser.id,
        bookId: bookId
    };
    
    addTransaction(transaction);
    showToast(`Berhasil meminjam "${book.title}"!`, 'success');
    loadBooksGrid();
    
    // Update current user data
    currentUser.borrowedBooks = currentUser.borrowedBooks || [];
    currentUser.borrowedBooks.push(bookId);
};

function loadMyBooks() {
    const container = document.getElementById('myBooksContainer');
    const activeBorrows = getActiveBorrowsByMember(currentUser.id);
    
    if (activeBorrows.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📖</div><p>Anda belum meminjam buku</p></div>';
        return;
    }
    
    container.innerHTML = activeBorrows.map(transaction => {
        const book = getBookById(transaction.bookId);
        return `
            <div class="borrowed-book-card">
                <div class="borrowed-book-info">
                    <h3>${book.title}</h3>
                    <p><strong>Penulis:</strong> ${book.author}</p>
                    <p><strong>Genre:</strong> ${book.genre}</p>
                    <p><strong>Tanggal Pinjam:</strong> ${transaction.borrowDate}</p>
                </div>
                <button onclick="returnBookUser('${transaction.id}')" class="btn btn-success btn-block">
                    Kembalikan Buku
                </button>
            </div>
        `;
    }).join('');
}

window.returnBookUser = function(transactionId) {
    if (confirm('Apakah Anda yakin ingin mengembalikan buku ini?')) {
        const transaction = returnBook(transactionId);
        if (transaction) {
            const book = getBookById(transaction.bookId);
            showToast(`Berhasil mengembalikan "${book.title}"!`, 'success');
            loadMyBooks();
            
            // Update current user data
            if (currentUser.borrowedBooks) {
                currentUser.borrowedBooks = currentUser.borrowedBooks.filter(id => id !== transaction.bookId);
            }
        }
    }
};

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    showLanding();
});