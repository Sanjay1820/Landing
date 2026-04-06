const express = require('express');
const cors = require('cors');
const multer = require('multer');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Set up storage for screenshots
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

const EXCEL_FILE = 'registrations.xlsx';

// Helper function to update Excel
function updateExcel(data) {
  let workbook;
  let worksheet;
  let existingData = [];

  if (fs.existsSync(EXCEL_FILE)) {
    // Read existing file
    workbook = xlsx.readFile(EXCEL_FILE);
    worksheet = workbook.Sheets[workbook.SheetNames[0]];
    existingData = xlsx.utils.sheet_to_json(worksheet);
  } else {
    // Create new workbook
    workbook = xlsx.utils.book_new();
  }

  // Append new data
  existingData.push(data);

  // Convert to sheet
  const newWorksheet = xlsx.utils.json_to_sheet(existingData);
  
  // Set column widths for better readability
  newWorksheet['!cols'] = [
    { wch: 20 }, // Date
    { wch: 15 }, // Category
    { wch: 30 }, // Award
    { wch: 30 }, // Company
    { wch: 20 }, // Contact Person
    { wch: 15 }, // Phone
    { wch: 30 }, // Email
    { wch: 20 }, // Transaction ID
    { wch: 40 }  // Screenshot Path
  ];

  // If new, append sheet; otherwise replace content
  if (workbook.SheetNames.length === 0) {
    xlsx.utils.book_append_sheet(workbook, newWorksheet, 'Nominations');
  } else {
    workbook.Sheets[workbook.SheetNames[0]] = newWorksheet;
  }

  // Save the file
  xlsx.writeFile(workbook, EXCEL_FILE);
}

// API Endpoint to handle nomination
app.post('/api/nominate', upload.single('screenshot'), (req, res) => {
  try {
    const nomination = JSON.parse(req.body.nomination);
    
    // Add additional info
    const entry = {
      Date: new Date().toLocaleString(),
      Category: nomination.category,
      Award: nomination.award,
      Company: nomination.company,
      'Contact Person': nomination.name,
      Phone: nomination.phone,
      Email: nomination.email,
      'Transaction ID': nomination.transactionId,
      'Screenshot Path': req.file ? req.file.path : 'No File'
    };

    updateExcel(entry);
    
    console.log(`✅ New nomination added: ${nomination.company}`);
    res.status(200).json({ message: 'Success! Registered in Master Excel.' });
  } catch (error) {
    console.error('❌ Error updating excel:', error);
    res.status(500).json({ error: 'Failed to update Master Excel.' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📁 Master Excel: ${path.resolve(EXCEL_FILE)}`);
});
