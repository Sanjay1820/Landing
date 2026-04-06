const { MongoClient } = require('mongodb');
const xlsx = require('xlsx');

// MongoDB Connection String
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://admin:admin@cluster0.abcde.mongodb.net/nominations?retryWrites=true&w=majority";

let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  const client = await MongoClient.connect(MONGODB_URI);
  const db = await client.db('awards_db');
  cachedDb = db;
  return db;
}

module.exports = async (req, res) => {
  const db = await connectToDatabase();
  const collection = db.collection('nominations');

  if (req.method === 'POST') {
    try {
      const nomination = req.body;
      nomination.date = new Date().toLocaleString();
      await collection.insertOne(nomination);
      res.status(200).json({ message: 'Success! Registered in Master System.' });
    } catch (error) {
      res.status(500).json({ error: 'Database Error' });
    }
  } else if (req.method === 'GET') {
    // 📊 MASTER EXCEL GENERATION
    try {
      const nominations = await collection.find({}).toArray();
      
      // Explicitly map data to clean columns
      const formattedData = nominations.map(item => ({
        'Submission Date': item.date || item.submissionDate || 'N/A',
        'Award Name': item.award || 'N/A',
        'Category': item.category || 'N/A',
        'Company Name': item.company || 'N/A',
        'Contact Person': item.name || 'N/A',
        'Mobile Number': item.phone || 'N/A',
        'Email Address': item.email || 'N/A',
        'Transaction ID': item.transactionId || 'N/A'
      }));

      const worksheet = xlsx.utils.json_to_sheet(formattedData);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Nominations');

      const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=Master_Nominations_2026.xlsx');
      res.status(200).send(buffer);
    } catch (error) {
      res.status(500).json({ error: 'Export failed' });
    }
  } else {
    res.status(405).json({ error: 'Method Not Allowed' });
  }
};
