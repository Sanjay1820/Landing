const express = require('express');
const cors = require('cors');
const multer = require('multer');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve Static Frontend Files (HTML, JS, CSS)
app.use(express.static(__dirname));

// Set up storage for screenshots
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = '/tmp/uploads'; // Use /tmp for Vercel filesystem
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

const EXCEL_FILE = path.join('/tmp', 'registrations.xlsx'); // Use /tmp for temporary file storage during function execution

function updateExcel(data) {
  let workbook;
  let worksheet;
  let existingData = [];

  if (fs.existsSync(EXCEL_FILE)) {
    try {
      workbook = xlsx.readFile(EXCEL_FILE);
      worksheet = workbook.Sheets[workbook.SheetNames[0]];
      existingData = xlsx.utils.sheet_to_json(worksheet);
    } catch(e) {
      console.warn("Read file failed, creating new");
    }
  } 
  
  if (!workbook) {
    workbook = xlsx.utils.book_new();
  }

  existingData.push(data);
  const newWorksheet = xlsx.utils.json_to_sheet(existingData);
  
  if (workbook.SheetNames.length === 0) {
    xlsx.utils.book_append_sheet(workbook, newWorksheet, 'Nominations');
  } else {
    workbook.Sheets[workbook.SheetNames[0]] = newWorksheet;
  }

  xlsx.writeFile(workbook, EXCEL_FILE);
}

app.post('/api/nominate', upload.single('screenshot'), (req, res) => {
  console.log(`📥 [${new Date().toLocaleTimeString()}] Nomination request received!`);
  try {
    const nomination = JSON.parse(req.body.nomination);
    const entry = {
      'Submission Date': new Date().toLocaleString(),
      'Award Name': nomination.award || 'N/A',
      'Category': nomination.category || 'N/A',
      'Company Name': nomination.company || 'N/A',
      'Contact Person': nomination.name || 'N/A',
      'Mobile Number': nomination.phone || 'N/A',
      'Email Address': nomination.email || 'N/A',
      'Transaction ID': nomination.transactionId || 'N/A',
      'Screenshot Path': req.file ? req.file.path : 'N/A'
    };
    
    updateExcel(entry);
    console.log(`✅ Success: Saved to Excel: ${nomination.award} (${nomination.company})`);
    res.status(200).json({ message: 'Success!' });
  } catch (error) {
    console.error('❌ Server Error:', error);
    res.status(500).json({ error: 'Server Error' });
  }
});

// IMPORTANT: Catch-all route to serve index.html for any other URL
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('\n=============================================');
  console.log(`🚀 MASTER SYSTEM IS ONLINE (Port ${PORT})`);
  console.log('=============================================\n');
});
