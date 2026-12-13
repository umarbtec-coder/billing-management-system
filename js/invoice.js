import { db } from "../firebase.js";

import {
    collection,
    addDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Admin login protection
if (sessionStorage.getItem("adminLoggedIn") !== "true") {
    window.location.href = "index.html";
}

const form = document.getElementById("invoiceForm");
const itemsContainer = document.getElementById("itemsContainer");
const message = document.getElementById("message");

const company = {
    name: "COOL POINT REFRIGERATION",
    address: "OFFICE: OPP. TEK MASJID, USMANPURA, LATUR-413512",
    phone: "9765171713",
    email: "coolpointltr@gmail.com",
    gst: "27GYRPS4918E1ZQ",
    bankAccountName: "COOL POINT REFRIGERATION",
    bankName: "Bank Of Maharashtra",
    branch: "00038 LATUR MAIN",
    accountNo: "60311823287",
    ifsc: "MAHB0000038",
    proprietor: "AWESODDIN SHAIKH (Proprietor)"
};

// Generate invoice number
async function generateInvoiceNumber() {
    try {
        const snapshot = await getDocs(collection(db, "invoices"));
        document.getElementById("invoiceNo").value =
            String(snapshot.size + 1).padStart(3, "0");
    } catch (error) {
        console.error(error);
        message.textContent = "Unable to generate invoice number.";
    }
}

// Add product row
function addItem() {
    const row = document.createElement("div");
    row.className = "invoice-item";

    row.innerHTML = `
        <h3>Product</h3>

        <label>Description</label>
        <input type="text" class="item-description"
            placeholder="Product description" required>

        <label>HSN Code</label>
        <input type="text" class="item-hsn"
            placeholder="HSN Code" required>

        <label>GST Rate (%)</label>
        <select class="item-gst">
            <option value="0">0%</option>
            <option value="5">5%</option>
            <option value="12">12%</option>
            <option value="18" selected>18%</option>
            <option value="28">28%</option>
        </select>

        <label>Unit</label>
        <input type="number" class="item-unit"
            value="1" min="1" required>

        <label>Quantity</label>
        <input type="number" class="item-quantity"
            value="1" min="1" step="1" required>

        <label>Rate (₹)</label>
        <input type="number" class="item-rate"
            placeholder="Enter rate" min="0" step="0.01" required>

        <p>Item Amount: ₹<span class="item-total">0.00</span></p>

        <button type="button" class="remove-item-btn">
            Remove Product
        </button>

        <hr>
    `;

    itemsContainer.appendChild(row);
    calculateInvoice();
}

// Add and remove product rows
document.getElementById("addItemBtn").addEventListener("click", addItem);

itemsContainer.addEventListener("click", function(event) {
    if (event.target.classList.contains("remove-item-btn")) {
        if (itemsContainer.children.length > 1) {
            event.target.closest(".invoice-item").remove();
            calculateInvoice();
        } else {
            alert("At least one product is required.");
        }
    }
});

// Get all product values
function getItems() {
    return [...itemsContainer.querySelectorAll(".invoice-item")].map(row => {
        const quantity = Number(row.querySelector(".item-quantity").value);
        const rate = Number(row.querySelector(".item-rate").value);
        const gstRate = Number(row.querySelector(".item-gst").value);
        const amount = quantity * rate;
        const gstAmount = amount * gstRate / 100;

        return {
            description: row.querySelector(".item-description").value.trim(),
            hsn: row.querySelector(".item-hsn").value.trim(),
            gstRate,
            unit: Number(row.querySelector(".item-unit").value),
            quantity,
            rate,
            amount,
            gstAmount
        };
    });
}

// Calculate invoice totals
function calculateInvoice() {
    let assessable = 0;
    let totalGST = 0;

    const rows = itemsContainer.querySelectorAll(".invoice-item");

    rows.forEach(row => {
        const quantity = Number(row.querySelector(".item-quantity").value) || 0;
        const rate = Number(row.querySelector(".item-rate").value) || 0;
        const gstRate = Number(row.querySelector(".item-gst").value) || 0;

        const amount = quantity * rate;
        const gst = amount * gstRate / 100;

        row.querySelector(".item-total").textContent = amount.toFixed(2);

        assessable += amount;
        totalGST += gst;
    });

    document.getElementById("assessableValue").textContent =
        assessable.toFixed(2);

    document.getElementById("cgstAmount").textContent =
        (totalGST / 2).toFixed(2);

    document.getElementById("sgstAmount").textContent =
        (totalGST / 2).toFixed(2);

    document.getElementById("grandTotal").textContent =
        (assessable + totalGST).toFixed(2);

    return { assessable, totalGST, total: assessable + totalGST };
}

itemsContainer.addEventListener("input", calculateInvoice);
itemsContainer.addEventListener("change", calculateInvoice);

// Amount in words
function amountInWords(number) {
    const ones = [
        "", "One", "Two", "Three", "Four", "Five",
        "Six", "Seven", "Eight", "Nine", "Ten",
        "Eleven", "Twelve", "Thirteen", "Fourteen",
        "Fifteen", "Sixteen", "Seventeen", "Eighteen",
        "Nineteen"
    ];

    const tens = [
        "", "", "Twenty", "Thirty", "Forty",
        "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];

    function belowThousand(n) {
        let result = "";

        if (n >= 100) {
            result += ones[Math.floor(n / 100)] + " Hundred ";
            n %= 100;
        }

        if (n >= 20) {
            result += tens[Math.floor(n / 10)] + " ";
            n %= 10;
        }

        if (n > 0) result += ones[n] + " ";

        return result;
    }

    number = Math.round(number);

    if (number === 0) return "Zero Only";

    let result = "";

    const crore = Math.floor(number / 10000000);
    number %= 10000000;

    const lakh = Math.floor(number / 100000);
    number %= 100000;

    const thousand = Math.floor(number / 1000);
    number %= 1000;

    if (crore) result += belowThousand(crore) + "Crore ";
    if (lakh) result += belowThousand(lakh) + "Lakh ";
    if (thousand) result += belowThousand(thousand) + "Thousand ";
    if (number) result += belowThousand(number);

    return result.trim() + " Only";
}

// Escape text for invoice printing
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Create printable invoice in the reference layout
function printBill(bill) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print the invoice.");
        return;
    }

    const itemRows = bill.items.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.description)}</td>
            <td>${escapeHTML(item.hsn)}</td>
            <td>${item.gstRate}%</td>
            <td>${item.unit}</td>
            <td>${item.quantity}</td>
            <td>${item.rate.toFixed(2)}</td>
            <td>${item.amount.toFixed(2)}</td>
        </tr>
    `).join("");

    const total = bill.total;
    const halfGST = bill.totalGST / 2;

    printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Tax Invoice ${escapeHTML(bill.invoiceNo)}</title>

<style>
    @page {
        size: A4;
        margin: 10mm;
    }

    * {
        box-sizing: border-box;
    }

    body {
        font-family: "Times New Roman", serif;
        color: #222;
        margin: 0;
        font-size: 14px;
    }

    .invoice {
        width: 100%;
        min-height: 270mm;
        border: 1px solid #555;
        padding: 10px;
        position: relative;
    }

    .heading {
        text-align: center;
        font-size: 20px;
        font-weight: bold;
        margin: 5px 0 15px;
    }

    .company h1 {
        font-size: 23px;
        font-weight: normal;
        margin: 5px 0;
    }

    .company p {
        margin: 3px 0;
        line-height: 1.25;
    }

    .gst-number {
        margin: 15px 0;
    }

    .customer-box {
        border: 1px solid #555;
        min-height: 105px;
        display: grid;
        grid-template-columns: 68% 32%;
    }

    .customer-left, .customer-right {
        padding: 10px;
    }

    .customer-right {
        line-height: 2;
    }

    .product-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 0;
    }

    .product-table th,
    .product-table td {
        border-bottom: 1px solid #aaa;
        padding: 8px 4px;
        text-align: center;
    }

    .product-table th {
        font-weight: normal;
        border-top: 1px solid #555;
        border-bottom: 1px solid #555;
    }

    .product-table td:nth-child(2) {
        text-align: left;
    }

    .items-space {
        min-height: 130px;
    }

    .assessable {
        text-align: right;
        margin-top: 12px;
        padding: 8px;
    }

    .tax-table {
        width: 85%;
        margin-left: auto;
        border-collapse: collapse;
        text-align: center;
    }

    .tax-table th, .tax-table td {
        border: 1px solid #bbb;
        padding: 7px;
        font-weight: normal;
    }

    .total-box {
        border: 1px solid #555;
        width: 40%;
        margin: 55px 0 5px auto;
        padding: 6px;
        display: flex;
        justify-content: space-between;
        font-size: 18px;
    }

    .amount-words {
        margin: 10px 0;
    }

    .certified {
        text-align: center;
        margin: 12px 0;
    }

    .footer {
        border-top: 1px solid #555;
        display: grid;
        grid-template-columns: 55% 45%;
        padding-top: 8px;
        min-height: 135px;
    }

    .bank-details p {
        margin: 3px 0;
    }

    .signature {
        text-align: center;
        font-weight: bold;
    }

    .signature-space {
        height: 75px;
    }

    @media print {
        .invoice {
            min-height: 270mm;
        }
    }
</style>
</head>

<body>
<div class="invoice">

    <div class="heading">Tax Invoice</div>

    <div class="company">
        <h1>${company.name}</h1>
        <p>${company.address}</p>
        <p>${company.phone}</p>
        <p>Email Id : ${company.email}</p>
        <p class="gst-number">GST No : ${company.gst}</p>
    </div>

    <div class="customer-box">
        <div class="customer-left">
            Detail Of Receiver (Billed To)<br>
            To <strong>${escapeHTML(bill.customer)}</strong><br>
            &nbsp;&nbsp;&nbsp;&nbsp;${escapeHTML(bill.customerAddress)}
        </div>

        <div class="customer-right">
            Invoice No &nbsp;&nbsp; ${escapeHTML(bill.invoiceNo)}<br>
            Date &nbsp;&nbsp; ${escapeHTML(bill.date)}<br>
            PO No &nbsp;&nbsp; ${escapeHTML(bill.poNo || "")}<br>
            PO Date &nbsp;&nbsp; ${escapeHTML(bill.poDate || "")}
        </div>
    </div>

    <table class="product-table">
        <thead>
            <tr>
                <th>Sr No</th>
                <th>Description</th>
                <th>HSN Code</th>
                <th>GST Rate</th>
                <th>Unit</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Total Amount</th>
            </tr>
        </thead>

        <tbody>
            ${itemRows}
        </tbody>
    </table>

    <div class="items-space"></div>

    <div class="assessable">
        Assessable Value &nbsp;&nbsp;&nbsp;
        ${bill.assessable.toFixed(2)}
    </div>

    <table class="tax-table">
        <tr>
            <th>GST Rate</th>
            <th>CGST Rate</th>
            <th>SGST Rate</th>
            <th>SGST Amount</th>
            <th>CGST Amount</th>
            <th>GST Amount</th>
        </tr>
        <tr>
            <td>${bill.displayGSTRate}</td>
            <td>${bill.displayGSTRate / 2}%</td>
            <td>${bill.displayGSTRate / 2}%</td>
            <td>${halfGST.toFixed(2)}</td>
            <td>${halfGST.toFixed(2)}</td>
            <td>${bill.totalGST.toFixed(2)}</td>
        </tr>
    </table>

    <div class="total-box">
        <span>Total</span>
        <span>${total.toFixed(2)}</span>
    </div>

    <div class="amount-words">
        Amount In Rupees : Rupees ${amountInWords(total)}
    </div>

    <div class="certified">
        Certified That The particular given above are true &amp; Correct
    </div>

    <div class="footer">
        <div class="bank-details">
            Category of Service: ${escapeHTML(bill.serviceCategory)}<br>
            BANK DETAILS
            <p>Ac Name :- ${company.bankAccountName}</p>
            <p>Bank Name :- ${company.bankName}</p>
            <p>Branch :- ${company.branch}</p>
            <p>Ac No :- ${company.accountNo}</p>
            <p>IFSC Code :- <strong>${company.ifsc}</strong></p>
        </div>

        <div class="signature">
            FOR ${company.name}
            <div class="signature-space"></div>
            Proprietor
            <br><br>
            ${company.proprietor}
        </div>
    </div>

</div>

<script>
    window.onload = function() {
        window.print();
    };
<\/script>

</body>
</html>
    `);

    printWindow.document.close();
}

// Share invoice details
function shareWhatsApp(bill) {
    const text = encodeURIComponent(
        `Tax Invoice ${bill.invoiceNo}\nCustomer: ${bill.customer}\nDate: ${bill.date}\nTotal: ₹${bill.total.toFixed(2)}\n${bill.items.map(item => item.description + " - ₹" + item.amount.toFixed(2)).join("\n")}`
    );

    window.open("https://wa.me/?text=" + text, "_blank");
}

function shareEmail(bill) {
    const subject = encodeURIComponent("Tax Invoice " + bill.invoiceNo);

    const body = encodeURIComponent(
        `Invoice No: ${bill.invoiceNo}\nCustomer: ${bill.customer}\nDate: ${bill.date}\nTotal: ₹${bill.total.toFixed(2)}`
    );

    window.location.href =
        "mailto:?subject=" + subject + "&body=" + body;
}

// Show action buttons after saving
function showBillActions(bill) {
    const actions = document.getElementById("billActions");
    actions.innerHTML = "";

    const buttons = [
        ["Print Invoice", () => printBill(bill)],
        ["WhatsApp", () => shareWhatsApp(bill)],
        ["Email", () => shareEmail(bill)]
    ];

    buttons.forEach(([label, action]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", action);
        actions.appendChild(button);
    });
}

// Set today's date
document.getElementById("date").value =
    new Date().toISOString().split("T")[0];

// Add first product row
addItem();

// Save invoice
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const customer = document.getElementById("customer").value.trim();
    const customerAddress = document.getElementById("customerAddress").value.trim();
    const items = getItems();

    if (!customer || !customerAddress) {
        message.textContent = "Enter customer name and address.";
        message.style.color = "red";
        return;
    }

    if (items.some(item =>
        !item.description ||
        !item.hsn ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.rate) ||
        item.rate < 0 ||
        item.unit <= 0
    )) {
        message.textContent = "Please enter valid product details.";
        message.style.color = "red";
        return;
    }

    const totals = calculateInvoice();

    const gstRates = [...new Set(items.map(item => item.gstRate))];
    const displayGSTRate = gstRates.length === 1 ? gstRates[0] : 0;

    const bill = {
        invoiceNo: document.getElementById("invoiceNo").value,
        customer,
        customerAddress,
        date: document.getElementById("date").value,
        poNo: document.getElementById("poNo").value.trim(),
        poDate: document.getElementById("poDate").value,
        serviceCategory: document.getElementById("serviceCategory").value,
        items,
        assessable: totals.assessable,
        totalGST: totals.totalGST,
        total: totals.total,
        amount: totals.total,
        product: items.map(item => item.description).join(", "),
        quantity: items.reduce((sum, item) => sum + item.quantity, 0),
        price: items.length === 1 ? items[0].rate : 0,
        status: document.getElementById("status").value,
        displayGSTRate,
        createdAt: new Date().toISOString()
    };

    try {
        message.textContent = "Saving invoice...";
        message.style.color = "blue";

        await addDoc(collection(db, "invoices"), bill);

        message.textContent = "Invoice saved successfully!";
        message.style.color = "green";

        showBillActions(bill);

        // Keep the saved invoice available for printing/sharing.
        // Reset the form only after the user has used the action buttons.
        form.dataset.saved = "true";

    } catch (error) {
        console.error("Invoice saving error:", error);
        message.textContent = "Failed to save invoice: " + error.message;
        message.style.color = "red";
    }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("adminLoggedIn");
});

generateInvoiceNumber();