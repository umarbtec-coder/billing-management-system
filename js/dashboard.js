import { db } from "../firebase.js";

import {
    collection,
    getDocs,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// Check admin login
if (sessionStorage.getItem("adminLoggedIn") !== "true") {
    window.location.href = "index.html";
}

const invoiceTable = document.getElementById("invoiceTable");
const emptyMessage = document.getElementById("emptyMessage");

// Bill text for sharing
function getBillText(bill) {
    return `INVOICE: ${bill.invoiceNo}
Customer: ${bill.customer}
Date: ${bill.date}
Product: ${bill.product}
Quantity: ${bill.quantity}
Price per item: ₹${Number(bill.price || 0).toFixed(2)}
Total Amount: ₹${Number(bill.amount || 0).toFixed(2)}
Payment Status: ${bill.status}`;
}

// Print Bill
function printBill(bill) {

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print the bill.");
        return;
    }

    const safe = (value) =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${safe(bill.invoiceNo)}</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #222;
                }

                .invoice {
                    max-width: 700px;
                    margin: auto;
                    border: 1px solid #ddd;
                    padding: 30px;
                }

                h1 {
                    color: #243b64;
                    text-align: center;
                }

                .details {
                    margin: 25px 0;
                    line-height: 2;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }

                th, td {
                    border: 1px solid #ddd;
                    padding: 12px;
                    text-align: left;
                }

                th {
                    background: #243b64;
                    color: white;
                }

                .total {
                    text-align: right;
                    font-size: 22px;
                    font-weight: bold;
                    margin-top: 25px;
                }

                .signature {
                    margin-top: 70px;
                    text-align: right;
                }

                @media print {
                    body {
                        padding: 0;
                    }
                }
            </style>
        </head>

        <body>

            <div class="invoice">

                <h1>INVOICE</h1>

                <div class="details">
                    <strong>Invoice No:</strong> ${safe(bill.invoiceNo)}<br>
                    <strong>Customer:</strong> ${safe(bill.customer)}<br>
                    <strong>Date:</strong> ${safe(bill.date)}<br>
                    <strong>Payment Status:</strong> ${safe(bill.status)}
                </div>

                <table>
                    <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Amount</th>
                    </tr>

                    <tr>
                        <td>${safe(bill.product)}</td>
                        <td>${safe(bill.quantity)}</td>
                        <td>₹${Number(bill.price || 0).toFixed(2)}</td>
                        <td>₹${Number(bill.amount || 0).toFixed(2)}</td>
                    </tr>
                </table>

                <div class="total">
                    Total: ₹${Number(bill.amount || 0).toFixed(2)}
                </div>

                <div class="signature">
                    Authorized Signature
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

// WhatsApp
function shareWhatsApp(bill) {

    const text = encodeURIComponent(getBillText(bill));

    window.open(
        "https://wa.me/?text=" + text,
        "_blank"
    );
}

// Email
function shareEmail(bill) {

    const subject = encodeURIComponent(
        "Invoice " + bill.invoiceNo
    );

    const body = encodeURIComponent(
        getBillText(bill)
    );

    window.location.href =
        "mailto:?subject=" + subject + "&body=" + body;
}

// Create Action Button
function createActionButton(text, action, isDelete = false) {

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;

    if (isDelete) {
        button.style.background = "#c0392b";
    }

    button.addEventListener("click", action);

    return button;
}

// Load Dashboard
async function loadDashboard() {

    try {

        const snapshot = await getDocs(
            collection(db, "invoices")
        );

        let totalBills = 0;
        let totalSales = 0;
        let paidAmount = 0;
        let balanceDue = 0;

        invoiceTable.innerHTML = "";

        snapshot.forEach((invoiceDoc) => {

            const bill = invoiceDoc.data();

            const amount = Number(bill.amount) || 0;
            const qty = Number(bill.quantity) || 0;
            const rate = Number(bill.price) || 0;

            totalBills++;
            totalSales += amount;

            if (bill.status === "Paid") {
                paidAmount += amount;
            } else {
                balanceDue += amount;
            }

            // Create Table Row
            const row = document.createElement("tr");

            const values = [
                bill.invoiceNo,
                bill.customer,
                bill.date,
                bill.product,
                qty,
                "₹" + rate.toFixed(2),
                "₹" + amount.toFixed(2),
                bill.status
            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value ?? "";

                row.appendChild(cell);

            });

            // Action Column
            const actionCell = document.createElement("td");

            // Print Button
            actionCell.appendChild(
                createActionButton(
                    "Print",
                    () => printBill(bill)
                )
            );

            // WhatsApp Button
            actionCell.appendChild(
                createActionButton(
                    "WhatsApp",
                    () => shareWhatsApp(bill)
                )
            );

            // Email Button
            actionCell.appendChild(
                createActionButton(
                    "Email",
                    () => shareEmail(bill)
                )
            );

            // Delete Button
            actionCell.appendChild(
                createActionButton(
                    "Delete",
                    async () => {

                        if (confirm("Delete this bill?")) {

                            try {

                                await deleteDoc(
                                    doc(db, "invoices", invoiceDoc.id)
                                );

                                loadDashboard();

                            } catch (error) {

                                alert("Could not delete bill.");

                                console.error(error);

                            }
                        }

                    },
                    true
                )
            );

            row.appendChild(actionCell);

            invoiceTable.appendChild(row);

        });

        // Update Dashboard Statistics
        document.getElementById("totalBills").textContent =
            totalBills;

        document.getElementById("totalSales").textContent =
            "₹" + totalSales.toFixed(2);

        document.getElementById("paidAmount").textContent =
            "₹" + paidAmount.toFixed(2);

        document.getElementById("balanceDue").textContent =
            "₹" + balanceDue.toFixed(2);

        emptyMessage.style.display =
            totalBills === 0 ? "block" : "none";

    } catch (error) {

        console.error("Dashboard error:", error);

        alert(
            "Unable to load bills. Check Firebase configuration and rules."
        );

    }
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {

    sessionStorage.removeItem("adminLoggedIn");

    window.location.href = "index.html";

});

// Start Dashboard
loadDashboard();