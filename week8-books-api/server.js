const express = require('express');
const app = express();
const PORT = 3000;

// Middleware to parse incoming JSON request bodies
app.use(express.json());

// In-memory book collection (Initial sample data)
let books = [
    { id: 1, title: "Clean Code", author: "Robert C. Martin", year: 2008 },
    { id: 2, title: "The Pragmatic Programmer", author: "Andrew Hunt & David Thomas", year: 1999 },
    { id: 3, title: "Design Patterns", author: "Erich Gamma et al.", year: 1994 }
];

// Root Welcome Route
app.get('/', (req, res) => {
    res.json({
        message: "Welcome to Prakhar's Book Collection RESTful API",
        endpoints: {
            getAllBooks: "GET /api/books",
            getBookById: "GET /api/books/:id",
            addBook: "POST /api/books",
            updateBook: "PUT /api/books/:id",
            deleteBook: "DELETE /api/books/:id"
        }
    });
});

// 1. READ ALL: Get all books
app.get('/api/books', (req, res) => {
    res.status(200).json({
        count: books.length,
        data: books
    });
});

// 2. READ ONE: Get a single book by ID
app.get('/api/books/:id', (req, res) => {
    const bookId = parseInt(req.params.id);
    const book = books.find(b => b.id === bookId);

    if (!book) {
        return res.status(404).json({ error: `Book with ID ${bookId} not found.` });
    }

    res.status(200).json(book);
});

// 3. CREATE: Add a new book
app.post('/api/books', (req, res) => {
    const { title, author, year } = req.body;

    if (!title || !author) {
        return res.status(400).json({ error: "Both 'title' and 'author' are required fields." });
    }

    const newBook = {
        id: books.length > 0 ? books[books.length - 1].id + 1 : 1,
        title,
        author,
        year: year || new Date().getFullYear()
    };

    books.push(newBook);
    res.status(201).json({
        message: "Book added successfully",
        book: newBook
    });
});

// 4. UPDATE: Modify an existing book by ID
app.put('/api/books/:id', (req, res) => {
    const bookId = parseInt(req.params.id);
    const book = books.find(b => b.id === bookId);

    if (!book) {
        return res.status(404).json({ error: `Book with ID ${bookId} not found.` });
    }

    const { title, author, year } = req.body;
    if (title) book.title = title;
    if (author) book.author = author;
    if (year) book.year = year;

    res.status(200).json({
        message: "Book updated successfully",
        book
    });
});

// 5. DELETE: Remove a book by ID
app.delete('/api/books/:id', (req, res) => {
    const bookId = parseInt(req.params.id);
    const bookIndex = books.findIndex(b => b.id === bookId);

    if (bookIndex === -1) {
        return res.status(404).json({ error: `Book with ID ${bookId} not found.` });
    }

    const deletedBook = books.splice(bookIndex, 1);
    res.status(200).json({
        message: "Book deleted successfully",
        deleted: deletedBook[0]
    });
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});