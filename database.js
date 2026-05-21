// Database Management using localStorage

// Initialize default data
export function initializeDatabase() {
    // Initialize books if not exists
    if (!localStorage.getItem('books')) {
        const defaultBooks = [
          
        ];
        localStorage.setItem('books', JSON.stringify(defaultBooks));
    }

    // Initialize members if not exists
    if (!localStorage.getItem('members')) {
        localStorage.setItem('members', JSON.stringify([]));
    }

    // Initialize transactions if not exists
    if (!localStorage.getItem('transactions')) {
        localStorage.setItem('transactions', JSON.stringify([]));
    }

    // Initialize admin credentials
    if (!localStorage.getItem('admin')) {
        const admin = {
            username: 'admin',
            password: 'admin123',
            email: 'admin@perpustakaan.com'
        };
        localStorage.setItem('admin', JSON.stringify(admin));
    }
}

// Books CRUD
export function getBooks() {
    return JSON.parse(localStorage.getItem('books') || '[]');
}

export function getBookById(id) {
    const books = getBooks();
    return books.find(book => book.id === id);
}

export function addBook(book) {
    const books = getBooks();
    book.id = Date.now().toString();
    books.push(book);
    localStorage.setItem('books', JSON.stringify(books));
    return book;
}

export function updateBook(id, updatedBook) {
    const books = getBooks();
    const index = books.findIndex(book => book.id === id);
    if (index !== -1) {
        books[index] = { ...books[index], ...updatedBook };
        localStorage.setItem('books', JSON.stringify(books));
        return books[index];
    }
    return null;
}

export function deleteBook(id) {
    const books = getBooks();
    const filteredBooks = books.filter(book => book.id !== id);
    localStorage.setItem('books', JSON.stringify(filteredBooks));
}

// Members CRUD
export function getMembers() {
    return JSON.parse(localStorage.getItem('members') || '[]');
}

export function getMemberById(id) {
    const members = getMembers();
    return members.find(member => member.id === id);
}

export function getMemberByEmail(email) {
    const members = getMembers();
    return members.find(member => member.email === email);
}

export function addMember(member) {
    const members = getMembers();
    member.id = Date.now().toString();
    member.joinDate = new Date().toISOString().split('T')[0];
    member.borrowedBooks = [];
    members.push(member);
    localStorage.setItem('members', JSON.stringify(members));
    return member;
}

export function updateMember(id, updatedMember) {
    const members = getMembers();
    const index = members.findIndex(member => member.id === id);
    if (index !== -1) {
        members[index] = { ...members[index], ...updatedMember };
        localStorage.setItem('members', JSON.stringify(members));
        return members[index];
    }
    return null;
}

export function deleteMember(id) {
    const members = getMembers();
    const filteredMembers = members.filter(member => member.id !== id);
    localStorage.setItem('members', JSON.stringify(filteredMembers));
}

// Transactions CRUD
export function getTransactions() {
    return JSON.parse(localStorage.getItem('transactions') || '[]');
}

export function addTransaction(transaction) {
    const transactions = getTransactions();
    transaction.id = Date.now().toString();
    transaction.borrowDate = new Date().toISOString().split('T')[0];
    transaction.returnDate = null;
    transaction.status = 'borrowed';
    transactions.push(transaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));

    // Update member's borrowed books
    const member = getMemberById(transaction.memberId);
    if (member) {
        if (!member.borrowedBooks) {
            member.borrowedBooks = [];
        }
        member.borrowedBooks.push(transaction.bookId);
        updateMember(member.id, member);
    }

    // Decrease book stock
    const book = getBookById(transaction.bookId);
    if (book) {
        book.stock -= 1;
        updateBook(book.id, book);
    }

    return transaction;
}

export function returnBook(transactionId) {
    const transactions = getTransactions();
    const index = transactions.findIndex(t => t.id === transactionId);
    if (index !== -1) {
        transactions[index].returnDate = new Date().toISOString().split('T')[0];
        transactions[index].status = 'returned';
        localStorage.setItem('transactions', JSON.stringify(transactions));

        // Update member's borrowed books
        const transaction = transactions[index];
        const member = getMemberById(transaction.memberId);
        if (member && member.borrowedBooks) {
            member.borrowedBooks = member.borrowedBooks.filter(bookId => bookId !== transaction.bookId);
            updateMember(member.id, member);
        }

        // Increase book stock
        const book = getBookById(transaction.bookId);
        if (book) {
            book.stock += 1;
            updateBook(book.id, book);
        }

        return transactions[index];
    }
    return null;
}

export function getActiveBorrowsByMember(memberId) {
    const transactions = getTransactions();
    return transactions.filter(t => t.memberId === memberId && t.status === 'borrowed');
}

// Admin authentication
export function validateAdmin(email, password) {
    const admin = JSON.parse(localStorage.getItem('admin'));
    return admin && (admin.email === email || admin.username === email) && admin.password === password;
}

// Member authentication
export function validateMember(email, password) {
    const member = getMemberByEmail(email);
    return member && member.password === password ? member : null;
}

// Statistics
export function getStatistics() {
    const books = getBooks();
    const members = getMembers();
    const transactions = getTransactions();
    const activeBorrows = transactions.filter(t => t.status === 'borrowed');

    return {
        totalBooks: books.length,
        totalMembers: members.length,
        activeBorrows: activeBorrows.length
    };
}

// Initialize database on load
initializeDatabase();