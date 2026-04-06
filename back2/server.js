const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

let artworks = [
  { id: 1, title: 'coloured cement work', price: 50, image: 'images/artwork1.jpg', available: true, bookedBy: null },
  { id: 2, title: 'flower vase', price: 50, image: 'images/artwork2.jpg', available: true, bookedBy: null },
  { id: 3, title: 'coffee table', price: 50, image: 'images/artwork3.jpg', available: true, bookedBy: null },
  { id: 4, title: 'beautifully coloured vase', price: 50, image: 'images/artwork4.jpg', available: true, bookedBy: null },
  { id: 5, title: 'cement swan', price: 50, image: 'images/artwork5.jpg', available: true, bookedBy: null },
  { id: 6, title: 'flower vase', price: 50, image: 'images/artwork6.jpg', available: true, bookedBy: null }
];

let bookings = [];
let userWallets = {}; // Simulated user wallets for demo purposes
let transactions = []; // Transaction history

// Initialize demo wallets for testing
userWallets['demo@example.com'] = { balance: 200, transactions: [] };
userWallets['test@example.com'] = { balance: 25, transactions: [] }; // Low balance for testing

app.get('/api/wallet/:email', (req, res) => {
  const email = req.params.email;
  const wallet = userWallets[email];
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found. Please register first.' });
  }
  res.json({ balance: wallet.balance, transactions: wallet.transactions.slice(-5) }); // Last 5 transactions
});

app.post('/api/wallet/register', (req, res) => {
  const { email, initialBalance = 100 } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }
  
  if (userWallets[email]) {
    return res.json({ message: 'Wallet already exists', balance: userWallets[email].balance });
  }
  
  userWallets[email] = { balance: initialBalance, transactions: [] };
  res.json({ message: 'Wallet created successfully', balance: initialBalance });
});

app.post('/api/pay', (req, res) => {
  const { userEmail, artworkId, paymentMethod, confirmDeduction } = req.body;
  
  if (!userEmail || !artworkId) {
    return res.status(400).json({ message: 'User email and artwork ID are required' });
  }
  
  const wallet = userWallets[userEmail];
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found. Please register your account first.' });
  }
  
  const artwork = artworks.find(a => a.id === artworkId);
  if (!artwork) {
    return res.status(404).json({ message: 'Artwork not found' });
  }
  
  if (!artwork.available) {
    return res.status(400).json({ message: 'Artwork is no longer available' });
  }
  
  if (wallet.balance < artwork.price) {
    return res.status(400).json({ 
      message: `Insufficient funds. Your balance: ₵${wallet.balance}, Required: ₵${artwork.price}`,
      currentBalance: wallet.balance,
      requiredAmount: artwork.price
    });
  }
  
  if (!confirmDeduction) {
    return res.status(400).json({ message: 'Payment confirmation required' });
  }
  
  // Process payment
  const transactionId = 'TXN' + Date.now();
  const transaction = {
    id: transactionId,
    type: 'payment',
    amount: artwork.price,
    description: `Payment for ${artwork.title}`,
    recipient: '0553111407',
    timestamp: new Date().toISOString(),
    paymentMethod: paymentMethod
  };
  
  // Deduct from user wallet
  wallet.balance -= artwork.price;
  wallet.transactions.push(transaction);
  
  // Record transaction
  transactions.push({
    ...transaction,
    userEmail,
    artworkId: artwork.id
  });
  
  // Book the artwork
  artwork.available = false;
  artwork.bookedBy = userEmail;
  
  bookings.push({
    id: artwork.id,
    title: artwork.title,
    price: artwork.price,
    customerName: userEmail.split('@')[0], // Simple name extraction
    customerEmail: userEmail,
    paymentStatus: 'paid',
    paymentMethod: paymentMethod,
    transactionId: transactionId,
    bookedAt: new Date().toISOString()
  });
  
  res.json({
    success: true,
    message: 'Payment processed successfully',
    transaction: transaction,
    newBalance: wallet.balance,
    artwork: artwork
  });
});

app.get('/api/transactions/:email', (req, res) => {
  const email = req.params.email;
  const wallet = userWallets[email];
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found' });
  }
  res.json(wallet.transactions);
});

app.get('/api/artworks', (req, res) => {
  res.json(artworks);
});

app.get('/api/bookings', (req, res) => {
  res.json(bookings.sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt)));
});

app.post('/api/book', (req, res) => {
  const { id, user } = req.body;
  const item = artworks.find(x => x.id === id);

  if (!item) {
    return res.status(404).json({ message: 'Artwork not found' });
  }
  if (!item.available) {
    return res.status(400).json({ message: 'Artwork already booked by ' + item.bookedBy });
  }
  if (!user || !user.name || !user.email) {
    return res.status(400).json({ message: 'Customer name and email are required' });
  }

  item.available = false;
  item.bookedBy = user.name;

  // Store booking record
  bookings.push({
    id: item.id,
    title: item.title,
    price: item.price,
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: user.phone || '',
    customerAddress: user.address || '',
    bookedAt: new Date().toISOString()
  });

  res.json({ success: true, item });
});

app.post('/api/unbook', (req, res) => {
  const { id } = req.body;
  const item = artworks.find(x => x.id === id);

  if (!item) {
    return res.status(404).json({ message: 'Artwork not found' });
  }

  item.available = true;
  item.bookedBy = null;

  // Remove booking record so notifications clear
  bookings = bookings.filter(b => b.id !== id);

  res.json({ success: true, item, bookings });
});

app.listen(port, () => {
  console.log(`Artwork booking API listening at http://localhost:${port}`);
});