const awardData = [
  {
    category: "Manufacturers",
    icon: "🔩",
    awards: [
      "Best Stainless Steel Manufacturer",
      "Excellence in Product Innovation",
      "Sustainable Manufacturing Award",
      "Fastest Growing Manufacturing Company",
      "Quality Excellence Award",
      "Best Technology Adoption in Manufacturing"
    ]
  },
  {
    category: "Distributors",
    icon: "🚚",
    awards: [
      "Best National Distributor",
      "Best Regional Distributor",
      "Supply Chain Excellence Award",
      "Customer Service Excellence",
      "Market Expansion Achievement Award"
    ]
  },
  {
    category: "Traders & Wholesalers",
    icon: "🛒",
    awards: [
      "Best Wholesale Trader",
      "Outstanding Trading Company",
      "High Volume Sales Award",
      "Export Excellence Award",
      "Strong Network Award"
    ]
  },
  {
    category: "Retailers",
    icon: "🏬",
    awards: [
      "Best Retail Store",
      "Customer Experience Excellence",
      "Visual Merchandising Award",
      "Best Omni-Channel Retailer",
      "Emerging Retail Brand"
    ]
  },
  {
    category: "Corporate",
    icon: "🏢",
    awards: [
      "Best Corporate Buyer",
      "Strategic Partnership Award",
      "Procurement Excellence Award",
      "Sustainability Initiative Award",
      "Innovation in Business Operations"
    ]
  },
  {
    category: "HoReCa Suppliers",
    icon: "🍽️",
    awards: [
      "Best HoReCa Supplier",
      "Excellence in Hospitality Supply",
      "Best Commercial Kitchen Equipment Supplier",
      "Quality & Hygiene Excellence",
      "Fastest Growing HoReCa Brand"
    ]
  },
  {
    category: "Special Recognition",
    icon: "🌟",
    awards: [
      "Lifetime Achievement Award",
      "Industry Leadership Award",
      "Innovation of the Year",
      "Startup of the Year",
      "Women Entrepreneur Award",
      "Green Business Award"
    ]
  },
  {
    category: "Individual Awards",
    icon: "🧑‍💼",
    awards: [
      "Business Leader of the Year",
      "Young Entrepreneur of the Year",
      "Rising Star Award"
    ]
  },
  {
    category: "Product-Based Awards",
    icon: "🎯",
    awards: [
      "Best Stainless Steel Product",
      "Best Kitchenware Product",
      "Best Design Product",
      "Most Innovative Product",
      "Eco-Friendly Product Award"
    ]
  }
];

const grid = document.getElementById('category-grid');
const modal = document.getElementById('modal-overlay');

// Global state to track nomination data
let currentNomination = {};
let allNominations = JSON.parse(localStorage.getItem('nominations') || '[]');

// Render categories dynamically
function renderCategories() {
  grid.innerHTML = awardData.map(cat => `
    <div class="category-card">
      <h3><span>${cat.icon}</span> ${cat.category}</h3>
      <div class="award-list">
        ${cat.awards.map(award => `
          <div class="award-item">
            <span>${award}</span>
            <button class="apply-small-btn" onclick="openModal('${award}', '${cat.category}')">Apply</button>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

// Multi-step navigation
function goToStep(step) {
  const step1 = document.getElementById('modal-step-1');
  const step2 = document.getElementById('modal-step-2');
  
  if (step === 2) {
    // Basic validation for step 1
    const form = document.getElementById('nomination-form-details');
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    
    // Store current data
    currentNomination = {
      id: Date.now(),
      award: document.getElementById('modal-award-title').innerText,
      category: document.getElementById('modal-category-name').innerText.replace('Category: ', ''),
      company: document.getElementById('company-name').value,
      name: document.getElementById('contact-person').value,
      phone: document.getElementById('mobile-number').value,
      email: document.getElementById('email-address').value,
      date: new Date().toLocaleString()
    };

    step1.style.display = 'none';
    step2.style.display = 'block';
  } else {
    step1.style.display = 'block';
    step2.style.display = 'none';
  }
}

// Functionality to open modal
function openModal(award, category) {
  document.getElementById('modal-award-title').innerText = award;
  document.getElementById('modal-category-name').innerText = `Category: ${category}`;
  goToStep(1); // Reset to step 1
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

// Functionality to close modal
function closeModal() {
  modal.classList.remove('active');
  document.body.style.overflow = 'auto';
}

// Load SheetJS dynamically for Excel export
function loadScript(url) {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    document.head.appendChild(script);
  });
}

// Function to handle form submission
async function submitForm() {
  const btn = document.getElementById('submit-btn');
  const transactionId = document.getElementById('transaction-id').value;
  const screenshot = document.getElementById('payment-screenshot').files[0];

  if (!transactionId || !screenshot) {
    alert("Please provide Transaction ID and Payment Screenshot.");
    return;
  }

  btn.innerText = 'Submitting to Master System...';
  btn.disabled = true;

  // Add the details to the current nomination
  currentNomination.transactionId = transactionId;
  currentNomination.screenshotName = screenshot.name;
  currentNomination.submissionDate = new Date().toLocaleString();

  // 1. Always Save to Local Storage (Serverless Mode)
  allNominations.push(currentNomination);
  localStorage.setItem('nominations', JSON.stringify(allNominations));

  try {
    // 2. Try to Sync with Server (Intelligent Mode)
    const hostname = window.location.hostname;
    // It's local only if it's 127.0.0.1 or localhost
    const isLive = hostname !== '127.0.0.1' && hostname !== 'localhost' && window.location.protocol !== 'file:';
    
    // In live mode, we use relative /api/nominate. In local mode, we use port 5000.
    const apiURL = isLive ? '/api/nominate' : `http://${hostname || 'localhost'}:5000/api/nominate`;

    console.log(`📡 Current Mode: ${isLive ? 'LIVE' : 'LOCAL'}`);
    console.log(`🔗 Target API: ${apiURL}`);

    const formData = new FormData();
    formData.append('screenshot', screenshot);
    formData.append('nomination', JSON.stringify(currentNomination));

    const response = await fetch(apiURL, {
      method: 'POST',
      body: formData
    }).catch(e => {
        console.error('⚠️ Connection failure details:', e);
        return { ok: false }; 
    });

    if (response.ok) {
      alert('✅ Nomination Successfully Submitted to Master System!');
    } else {
      // If server fails, we still consider it "Success" since we saved to LocalStorage
      alert('✅ Nomination Saved Locally! (Server is offline, but your data is safe in this browser)');
    }

    closeModal();
    document.getElementById('nomination-form-details').reset();
    document.getElementById('nomination-form-payment').reset();

  } catch (error) {
    // Ultimate fallback
    console.error('Submission processing error:', error);
    alert('✅ Nomination Saved in Browser!');
    closeModal();
  } finally {
    btn.innerText = 'Verify & Complete';
    btn.disabled = false;
  }
}

// Export data to Excel
async function exportToExcel() {
  if (typeof XLSX === 'undefined') {
    await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  }

  // Explicitly map data to clean columns
  const formattedData = allNominations.map(item => ({
    'Submission Date': item.submissionDate || item.date || 'N/A',
    'Award Name': item.award || 'N/A',
    'Category': item.category || 'N/A',
    'Company Name': item.company || 'N/A',
    'Contact Person': item.name || 'N/A',
    'Mobile Number': item.phone || 'N/A',
    'Email Address': item.email || 'N/A',
    'Transaction ID': item.transactionId || 'N/A'
  }));

  // Create worksheet from data
  const ws = XLSX.utils.json_to_sheet(formattedData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Nominations");

  // Generate and download file
  XLSX.writeFile(wb, `Industry_Awards_Draft_${Date.now()}.xlsx`);
}

// Helper to scroll smoothly to categories
function scrollToCategories() {
  document.getElementById('award-categories').scrollIntoView({ behavior: 'smooth' });
}

// Close modal when clicking outside
window.onclick = function(event) {
  if (event.target == modal) {
    closeModal();
  }
}

// Initialize
renderCategories();
