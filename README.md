# MedLife Pharmacy: Pharmacy Management Information System (PMIS)

Working information system for a small pharmacy chain: an online shop for customers, a back office for pharmacists and managers, and a sales dataset for BI analysis. It runs locally with its own SQLite database. Nothing is stored online.

Group project for **Business Fundamentals for Information Systems** (KBTU), team of 4.

## 1. Business problem

- Difficult to track medicine inventory.
- Shortages of popular medicines.
- Medicines may expire before they are sold.
- Manual sales and stock updates take a lot of time.
- Management has little data for decisions.

## 2. What the system does

Three user roles work in one system:

| Role | What they can do |
|---|---|
| **Customer** | Register and log in, search medicines, fill a cart, place an online order (test payment), see own order history, group and discount. |
| **Pharmacist** | Sell in-store, add and edit medicines, record deliveries, see inventory alerts and today's sales. |
| **Manager** | Everything a pharmacist can, plus delete medicines, see sales reports for all days, manage customers and online orders (CRM), change order status. |

### Modules

| Module | Implementation |
|---|---|
| **ERP (operations)** | Medicine catalog and stock, in-store sales, deliveries, low-stock and expiry monitoring. Each sale reduces stock in one all-or-nothing database transaction. Expired medicines cannot be sold. |
| **E-commerce** | Public shop, cart saved per account, online checkout with a test payment. Prescription (Rx) medicines cannot be ordered online. Online orders are saved as sales, so stock and reports stay consistent. |
| **CRM** | Customer accounts and automatic groups based on completed orders: **New** (0%), **Regular** (2+ completed orders, 5% discount), **VIP** (5+ completed orders, 10% discount). The manager sees all customers, their spending, and all online orders. |
| **Order workflow** | Order placed, Packing, Ready for pickup, Out for delivery, Delivered, Completed. Updated by the manager. |
| **BI dashboard** | Manager tab **Dashboard**: 4 numbers from the live database, each with the decision it supports: revenue for 30 days (promo and purchasing), medicines to reorder (supplier orders), value of expiring stock (discount or return), open online orders (staffing for packing and delivery). Also a revenue chart, top 5 products and the daily stock and expiry alerts. It updates when a sale, order or delivery changes the data. `medlife_pharmacy_powerbi.csv` (429 order lines, 240 orders, 64 customers) is the same history for Power BI. |
| **AI: demand forecast** | Tab **AI Forecast** (staff and manager). For each medicine the server forecasts demand for the next 14 days (exponential smoothing of weekly sales over the last 26 weeks), compares it with the stock, and gives advice (Reorder now, Reorder soon, OK) and a suggested order size. The model is tested on weeks it has not seen: error for the whole pharmacy about 6%, per medicine about 84% against 111% for a naive guess (one medicine sells only 0 to 3 units a week). A supplier lead time of 7 days is assumed. The **Receive** button records a delivery and the advice updates. |

## 3. How to run

### Option A: no installation (demo)
Double-click **`MedLife.html`**. It opens in your browser and needs no Node.js, no server and no internet.

- Includes the shop, pickup list and staff pages (Dashboard, Inventory, New sale, Reports).
- Does **not** include customer registration, online orders and the CRM tab. Use Option B for the full system.
- Data is saved in that browser only. To reset, run `localStorage.removeItem('medlife_db_v1')` in the browser console and reload.
- Staff page: add `#staff` to the address, or click "Log in".

### Option B: full system with Node.js and SQLite
Needs Node.js **22.13 or newer** (https://nodejs.org). Data is stored in `data/medlife.db`.

- **Windows:** double-click `start.bat`
- **Mac:** double-click `start.command` (or `sh start.sh`)
- **Linux:** `sh start.sh`
- **Any system:** `npm start` or `node server.js`

Then open http://localhost:3000.

The start files use a bundled Node.js from a `runtime/` folder if it exists, otherwise the Node.js installed on your computer. The `runtime/` folder is not in this repository, so install Node.js first.

Troubleshooting:
- "Node.js is not installed" or "needs Node.js 22.13 or newer": install or update Node.js (`node -v` shows your version).
- "Port 3000 is already in use": `PORT=3001 node server.js`.

## 4. Demo accounts

| Email | Role |
|---|---|
| manager@kbtu.kz | Manager |
| staff1@kbtu.kz to staff4@kbtu.kz | Pharmacist |
| any new email (register on the site) | Customer |

Password for the five staff accounts: `medlife12345`. Customer passwords are chosen at registration (8+ characters).

## 5. Quick demo scenario

1. Register as a customer, add 2 medicines to the cart, and checkout.
2. Log in as `manager@kbtu.kz`, open the **CRM** tab, and see the new customer and the order.
3. Change the order status up to **Completed**. After 2 completed orders the customer becomes **Regular** (5% discount).
4. Log in as a pharmacist, make an in-store sale on **New sale**, and watch stock decrease on **Inventory**.
5. Open **Dashboard**: revenue, open online orders and the alerts have changed. Open **AI Forecast**: the medicine that was ordered now has less stock and a shorter "Stock lasts". Press **Receive** on a reorder suggestion and the advice returns to OK.
6. Open **Reports** to see daily, weekly and monthly sales.

## 6. Database (`data/medlife.db`, SQLite)

| Table | Content |
|---|---|
| `accounts` | email, name, role (Manager, Pharmacist, Customer), salted password hash |
| `meds` | medicines, price, stock, minimum stock, expiry date, prescription flag |
| `carts` | each user's cart |
| `sales`, `sale_lines` | completed sales (in-store and online), used for reports, the dashboard and the forecast |
| `customer_profiles` | CRM group and discount per customer |
| `orders` | online orders: status, payment status, subtotal, total, linked sale |
| `meta` | flag that the sales history was already loaded |

**Sales history.** On the first start the server loads `medlife_pharmacy_powerbi.csv` into these tables: 240 sales, 37 online customers (accounts `customerNN@example.kz`, nobody can log in with them) and their orders. Dates are shifted so that the history ends yesterday, so the dashboard and forecast work on any day. The old random daily totals are removed. To load it again, delete `data/medlife.db`.

Tables missing from an older database file are created automatically on start. To reset to the starting data, stop the server and delete `data/medlife.db`; a fresh one is created on the next start.

## 7. Security notes

- Passwords are stored as salted scrypt hashes; login is limited to 5 attempts per minute per email.
- Sessions last 8 hours; staff and manager actions are checked on the server by role.
- By default the server listens on `127.0.0.1` only. `HOST=0.0.0.0` shares it on the network over plain HTTP, so use it on trusted networks only.
- Payment is a test payment: no real money or card data is processed.

## 8. Useful commands

- Change a password: `node server.js setpw manager@kbtu.kz NewPassword123`
- Other port: `PORT=3001`

## 9. Project structure

```
MedLife.html                      standalone demo (Option A)
server.js                         server, API and database logic (Option B)
public/index.html                 website used by the server (shop, staff pages, CRM)
data/medlife.db                   SQLite database
medlife_pharmacy_powerbi.csv      sales dataset for the BI dashboard
docs/part2/system-design.md       process and system design (AS-IS, TO-BE, ERD, architecture, plan, budget, risks)
diagrams/part2/                   BPMN AS-IS, BPMN TO-BE, ERD, architecture
start.bat, start.sh, start.command  launch scripts
```

Note: `docs/part2/system-design.md` is the design-stage document (it describes a PostgreSQL and Streamlit target architecture). The working prototype uses Node.js and SQLite.

## 10. Team

| Team member | Responsibility |
|---|---|
| Kalygul Amir | Business Analysis and Requirements |
| Gizatulina Ayaulym | System Design and Diagrams |
| Kabizhan Arnur | Application Development and Database |
| Bazarbay Imangali | BI Dashboard and AI Component |

(The Dashboard and AI Forecast tabs in this version were added to the code; Imangali must be able to explain them: see `server.js`, functions `forecast()` and `dashboard()`.)
